import OpenAI from 'openai';
import axios from 'axios';
import { SubgraphClient, ProviderResult } from './subgraph';
import { PaymentSigner } from './payment';

export interface AgentConfig {
  openaiApiKey?: string;
  subgraphUrl?: string;
  privateKey?: string;
  facilitatorContract?: string;
  rpcUrl?: string;
  mockMode?: boolean;
}

export interface AgentResponse {
  answer: string;
  sources: {
    provider: string;
    domain: string;
    avvySubname: string;
    paymentAmount: string;
    txHash?: string;
    contentPreview?: string;
  }[];
  totalSpent: string;
}

interface ProviderContent {
  provider: ProviderResult;
  content: string;
  paymentAmount: string;
  txHash?: string;
}

/**
 * Crowback AI Agent — discovers providers, pays via x402, synthesizes answers.
 */
export class CrowbackAgent {
  private openai: OpenAI;
  private subgraph: SubgraphClient;
  private signer: PaymentSigner;
  private facilitatorContract: string;
  private rpcUrl: string;

  constructor(config: AgentConfig = {}) {
    this.openai = new OpenAI({
      apiKey: config.openaiApiKey ?? process.env.OPENAI_API_KEY,
    });

    this.subgraph = new SubgraphClient(config.subgraphUrl);

    this.signer = new PaymentSigner(
      config.mockMode || process.env.CROWBACK_MOCK === 'true'
        ? undefined
        : config.privateKey ?? process.env.PRIVATE_KEY
    );

    this.facilitatorContract =
      config.facilitatorContract ??
      process.env.FACILITATOR_CONTRACT ??
      '0x0000000000000000000000000000000000000000';

    this.rpcUrl =
      config.rpcUrl ??
      process.env.AVALANCHE_RPC ??
      'https://api.avax-test.network/ext/bc/C/rpc';
  }

  /**
   * Determine what category and tags to search for given a user query.
   */
  private async classifyQuery(query: string): Promise<{ category: string; tags: string[] }> {
    const msg = await this.openai.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 200,
      messages: [
        {
          role: 'user',
          content: `Given this user query: "${query}"
          
Classify it into a content category and relevant tags.
Respond with ONLY a JSON object like: {"category": "tech", "tags": ["AI", "regulation"]}
Categories: tech, news, finance, science, entertainment, sports, health, education, other
Tags: 2-5 relevant keywords.`,
        },
      ],
    });

    try {
      const text = msg.choices[0]?.message?.content ?? '{}';
      return JSON.parse(text);
    } catch {
      return { category: 'news', tags: [] };
    }
  }

  /**
   * Fetch content from a provider using an x402 payment header.
   */
  private async fetchFromProvider(provider: ProviderResult): Promise<string | null> {
    const url = `https://${provider.domain}/api/articles`;

    // Sign the payment
    const paymentHeader = await this.signer.signPayment(
      provider.wallet,
      provider.pricePerRequest
    );

    try {
      // First, probe without payment (should get 402)
      let response;
      try {
        response = await axios.get(url, {
          timeout: 8000,
          headers: { 'x-402-payment': paymentHeader },
          validateStatus: () => true,
        });
      } catch {
        // Network error — use mock content
        response = null;
      }

      if (!response || response.status === 402) {
        if (!response) {
          // Provider not reachable — return mock content for demo
          return this.getMockContent(provider);
        }
        console.warn(`[Agent] Provider ${provider.domain} rejected payment`);
        return null;
      }

      if (response.status === 200) {
        const data = response.data;
        if (data.articles) {
          return data.articles
            .map((a: any) => `## ${a.title}\n${a.content}`)
            .join('\n\n');
        }
        return JSON.stringify(data, null, 2);
      }

      return this.getMockContent(provider);
    } catch (err: any) {
      console.warn(`[Agent] Error fetching from ${provider.domain}:`, err.message);
      return this.getMockContent(provider);
    }
  }

  /**
   * Returns mock content for demo purposes when provider is not reachable.
   */
  private getMockContent(provider: ProviderResult): string {
    const tagStr = provider.tags.join(', ');
    return `[MOCK CONTENT FROM ${provider.domain}]

## Latest on ${tagStr}

This is simulated content from ${provider.avvySubname}, a verified Crowback provider 
specializing in ${provider.category} content with tags: ${tagStr}.

Article 1: Recent Developments in ${provider.tags[0] ?? 'Technology'}
The landscape continues to evolve rapidly. Experts note significant progress in 
regulatory frameworks with 15 new proposals submitted globally this quarter. 
Industry leaders are split on implementation timelines.

Article 2: ${provider.tags[1] ?? 'Industry'} Market Analysis Q1 2025
Markets showed resilience despite volatility. The sector recorded $2.1B in 
investment, up 34% YoY. Key players are expanding infrastructure ahead of 
anticipated regulatory clarity.

[Source: ${provider.domain} via Crowback x402 verified access]`;
  }

  /**
   * Main agent entrypoint — process a user query end-to-end.
   */
  async query(userQuery: string, options: { maxProviders?: number } = {}): Promise<AgentResponse> {
    const { maxProviders = 3 } = options;
    console.log(`\n[Agent] Processing query: "${userQuery}"`);

    // Step 1: Classify the query
    console.log('[Agent] Classifying query...');
    const { category, tags } = await this.classifyQuery(userQuery);
    console.log(`[Agent] Category: ${category}, Tags: ${tags.join(', ')}`);

    // Step 2: Query The Graph for matching providers
    console.log('[Agent] Querying provider registry...');
    const providers = await this.subgraph.queryProviders({
      category,
      tags,
      limit: maxProviders,
    });

    if (providers.length === 0) {
      return {
        answer: 'No verified providers found for this query. Try a different topic.',
        sources: [],
        totalSpent: '0',
      };
    }

    console.log(`[Agent] Found ${providers.length} provider(s): ${providers.map((p) => p.domain).join(', ')}`);

    // Step 3: Pay and fetch content from each provider
    const contentResults: ProviderContent[] = [];

    for (const provider of providers) {
      console.log(`[Agent] Paying ${provider.domain} (${provider.avvySubname})...`);

      // Sign payment header
      const paymentHeaderEncoded = await this.signer.signPayment(
        provider.wallet,
        provider.pricePerRequest
      );

      // Optionally submit on-chain
      let txHash: string | undefined;
      if (process.env.CROWBACK_ONCHAIN === 'true') {
        try {
          txHash = await this.signer.payOnChain(
            provider.wallet,
            provider.pricePerRequest,
            JSON.parse(Buffer.from(paymentHeaderEncoded, 'base64').toString()).requestId,
            this.facilitatorContract,
            this.rpcUrl
          );
          console.log(`[Agent] On-chain payment tx: ${txHash}`);
        } catch (err: any) {
          console.warn('[Agent] On-chain payment failed:', err.message);
        }
      }

      const content = await this.fetchFromProvider(provider);
      if (content) {
        contentResults.push({
          provider,
          content,
          paymentAmount: provider.pricePerRequest,
          txHash,
        });
        console.log(`[Agent] ✅ Content received from ${provider.domain}`);
      } else {
        console.log(`[Agent] ❌ No content from ${provider.domain}`);
      }
    }

    if (contentResults.length === 0) {
      return {
        answer: 'Could not retrieve content from any providers.',
        sources: [],
        totalSpent: '0',
      };
    }

    // Step 4: Synthesize answer with Claude
    console.log('[Agent] Synthesizing answer...');
    const contextParts = contentResults.map(
      (r, i) =>
        `--- Source ${i + 1}: ${r.provider.domain} (${r.provider.avvySubname}) ---\n${r.content}`
    );

    const synthesisPrompt = `You are a helpful AI assistant. The user asked: "${userQuery}"

You have retrieved content from the following verified Crowback providers (paid access via x402 micropayments on Avalanche):

${contextParts.join('\n\n')}

Please provide a comprehensive, accurate answer to the user's question based on the above sources. 
Mention the sources you used. Be concise but informative.`;

    const synthesis = await this.openai.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 1024,
      messages: [{ role: 'user', content: synthesisPrompt }],
    });

    const answer = synthesis.choices[0]?.message?.content ?? '';

    // Calculate total spent
    const totalSpent = contentResults
      .reduce((sum, r) => sum + BigInt(r.paymentAmount), 0n)
      .toString();

    return {
      answer,
      sources: contentResults.map((r) => ({
        provider: r.provider.wallet,
        domain: r.provider.domain,
        avvySubname: r.provider.avvySubname,
        paymentAmount: r.paymentAmount,
        txHash: r.txHash,
        contentPreview: r.content.slice(0, 200) + '...',
      })),
      totalSpent,
    };
  }
}

export default CrowbackAgent;
