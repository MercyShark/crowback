import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { ethers } from 'ethers';
import crypto from 'crypto';

function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
}

// ── On-chain ABIs ────────────────────────────────────────────────────────────

const REGISTRY_ABI = [
  'function getProviderCount() external view returns (uint256)',
  'function providerList(uint256) external view returns (address)',
  'function providers(address) external view returns (string domain, string avvySubname, address wallet, string category, uint256 pricePerRequest, uint256 registeredAt, uint256 totalEarned, bool active)',
];

const FACILITATOR_ABI = [
  'function pay(address provider, bytes32 requestId) external payable',
];

// ── Provider types ───────────────────────────────────────────────────────────

interface ProviderInfo {
  domain: string;
  avvySubname: string;
  wallet: string;
  category: string;
  tags: string[];
  pricePerRequest: string;
}

// ── Read real providers from on-chain registry ───────────────────────────────

async function getProvidersFromChain(): Promise<ProviderInfo[]> {
  const rpcUrl = process.env.AVALANCHE_RPC ?? 'https://api.avax-test.network/ext/bc/C/rpc';
  const registryAddr = process.env.REGISTRY_CONTRACT;
  if (!registryAddr || registryAddr === '0x0000000000000000000000000000000000000000') return [];

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const registry = new ethers.Contract(registryAddr, REGISTRY_ABI, provider);
    const count = await registry.getProviderCount();
    const providers: ProviderInfo[] = [];

    for (let i = 0; i < Math.min(Number(count), 10); i++) {
      const addr = await registry.providerList(i);
      const p = await registry.providers(addr);
      if (p.active) {
        providers.push({
          domain: p.domain,
          avvySubname: p.avvySubname,
          wallet: p.wallet,
          category: p.category,
          tags: [],
          pricePerRequest: p.pricePerRequest.toString(),
        });
      }
    }
    return providers;
  } catch (err: any) {
    console.warn('[Agent API] On-chain registry read failed:', err.message);
    return [];
  }
}

// ── Fallback mock providers ──────────────────────────────────────────────────

const MOCK_PROVIDERS: ProviderInfo[] = [
  {
    domain: 'techblog.com',
    avvySubname: 'techblog.crowback.avax',
    wallet: '0x1234567890123456789012345678901234567890',
    category: 'tech',
    tags: ['AI', 'machine learning', 'blockchain', 'regulation'],
    pricePerRequest: '1000000000000000',
  },
  {
    domain: 'aipolicy.org',
    avvySubname: 'aipolicy.crowback.avax',
    wallet: '0x3456789012345678901234567890123456789012',
    category: 'news',
    tags: ['AI', 'regulation', 'policy', 'EU AI Act'],
    pricePerRequest: '500000000000000',
  },
  {
    domain: 'cryptonews.io',
    avvySubname: 'cryptonews.crowback.avax',
    wallet: '0x4567890123456789012345678901234567890123',
    category: 'news',
    tags: ['crypto', 'blockchain', 'Avalanche', 'DeFi'],
    pricePerRequest: '1500000000000000',
  },
];

function getMockContent(domain: string, tags: string[], query: string): string {
  return `[CONTENT FROM ${domain}]

Based on our latest coverage relevant to "${query}":

Article: Key Developments in ${tags[0] ?? 'the field'}
The landscape is evolving rapidly with major regulatory proposals being discussed 
across 15+ jurisdictions. Industry experts note accelerating adoption despite uncertainty.
Recent analysis shows a 34% YoY increase in institutional engagement.

Key Takeaways:
• New frameworks expected in Q2 2025 across EU and US markets
• Technology providers are actively self-regulating ahead of mandates  
• Investment continues despite regulatory headwinds ($4.2B this quarter)

[Source: ${domain} via Crowback x402 verified access]`;
}

function selectProviders(query: string, providers: ProviderInfo[], limit = 3) {
  const q = query.toLowerCase();
  const scored = providers.map((p) => {
    let score = 0;
    if (p.tags.some((t) => q.includes(t.toLowerCase()))) score += 3;
    if (q.includes(p.category)) score += 2;
    return { ...p, score };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

// ── Real on-chain payment via CrowbackFacilitator ────────────────────────────

async function payOnChain(providerWallet: string, amount: string, requestId: string): Promise<string | null> {
  const pk = process.env.PRIVATE_KEY;
  const facilitatorAddr = process.env.FACILITATOR_CONTRACT;
  const rpcUrl = process.env.AVALANCHE_RPC ?? 'https://api.avax-test.network/ext/bc/C/rpc';

  if (!pk || !facilitatorAddr) return null;

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(pk, provider);
    const contract = new ethers.Contract(facilitatorAddr, FACILITATOR_ABI, wallet);
    const requestIdBytes = ethers.encodeBytes32String(requestId.slice(0, 31));
    const tx = await contract.pay(providerWallet, requestIdBytes, { value: BigInt(amount) });
    const receipt = await tx.wait();
    console.log(`[Agent API] ✅ On-chain payment: ${receipt.hash}`);
    return receipt.hash;
  } catch (err: any) {
    console.error('[Agent API] On-chain payment failed:', err.message);
    return null;
  }
}

// ── Sign real x402 payment header ────────────────────────────────────────────

async function signPaymentHeader(providerWallet: string, amount: string): Promise<{ encoded: string; requestId: string }> {
  const pk = process.env.PRIVATE_KEY;
  const requestId = crypto.randomUUID();
  const timestamp = Math.floor(Date.now() / 1000);

  if (!pk || process.env.CROWBACK_MOCK === 'true') {
    const header = {
      from: '0x0000000000000000000000000000000000000001',
      to: providerWallet,
      amount,
      requestId,
      signature: '0x' + 'a'.repeat(130),
      timestamp,
    };
    return { encoded: Buffer.from(JSON.stringify(header)).toString('base64'), requestId };
  }

  const wallet = new ethers.Wallet(pk);
  const requestIdBytes32 = ethers.hexlify(ethers.toUtf8Bytes(requestId)).padEnd(66, '0').slice(0, 66);
  const message = ethers.solidityPackedKeccak256(
    ['address', 'address', 'uint256', 'bytes32', 'uint256'],
    [wallet.address, providerWallet, BigInt(amount), requestIdBytes32, BigInt(timestamp)]
  );
  const signature = await wallet.signMessage(ethers.getBytes(message));

  const header = { from: wallet.address, to: providerWallet, amount, requestId, signature, timestamp };
  return { encoded: Buffer.from(JSON.stringify(header)).toString('base64'), requestId };
}

// ── POST /api/agent ──────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();

    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    const openai = getOpenAIClient();
    const isOnChain = process.env.CROWBACK_ONCHAIN === 'true';

    // Step 1: Discover providers (on-chain first, fallback to mock)
    let allProviders = await getProvidersFromChain();
    const onChainProviderCount = allProviders.length;
    if (allProviders.length === 0) {
      allProviders = MOCK_PROVIDERS;
    }

    // Step 2: Select relevant providers for the query
    const selectedProviders = selectProviders(query, allProviders);

    // Step 3: Pay each provider and collect content
    const sources: any[] = [];
    const contentParts: string[] = [];

    for (const p of selectedProviders) {
      const { encoded, requestId } = await signPaymentHeader(p.wallet, p.pricePerRequest);

      // Real on-chain payment via CrowbackFacilitator
      let txHash: string | null = null;
      if (isOnChain) {
        txHash = await payOnChain(p.wallet, p.pricePerRequest, requestId);
      }

      const content = getMockContent(p.domain, p.tags, query);
      contentParts.push(`--- ${p.domain} (${p.avvySubname}) ---\n${content}`);

      sources.push({
        provider: p.wallet,
        domain: p.domain,
        avvySubname: p.avvySubname,
        paymentAmount: p.pricePerRequest,
        txHash: txHash ?? null,
        onChain: !!txHash,
        explorerUrl: txHash ? `https://testnet.snowtrace.io/tx/${txHash}` : null,
        contentPreview: content.slice(0, 200),
      });
    }

    // Step 4: Synthesize answer with GPT-4o
    let answer: string;
    if (!openai) {
      answer = `[Demo mode — OPENAI_API_KEY not set]\n\nBased on verified Crowback providers for: "${query}"\n\nMultiple sources confirm ongoing developments. For live AI synthesis, set OPENAI_API_KEY.`;
    } else {
      const msg = await openai.chat.completions.create({
        model: 'gpt-4o',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: `You are a helpful AI assistant powered by Crowback, a payment network for verified content providers on Avalanche.

The user asked: "${query}"

You paid for and retrieved content from these verified providers:

${contentParts.join('\n\n')}

Please provide a comprehensive, accurate, and well-structured answer based on the above sources. 
Cite the sources by their Avvy Domain names (e.g., techblog.crowback.avax).
Be informative but concise (3-4 paragraphs max).`,
          },
        ],
      });
      answer = msg.choices[0]?.message?.content ?? '';
    }

    const totalSpent = selectedProviders
      .reduce((sum, p) => sum + BigInt(p.pricePerRequest), 0n)
      .toString();

    return NextResponse.json({
      answer,
      sources,
      totalSpent,
      meta: {
        onChainProviders: onChainProviderCount,
        paymentsOnChain: sources.filter((s: any) => s.onChain).length,
        network: 'avalanche-fuji',
        facilitator: process.env.FACILITATOR_CONTRACT,
        registry: process.env.REGISTRY_CONTRACT,
      },
    });
  } catch (err: any) {
    console.error('[Agent API] Error:', err);
    return NextResponse.json(
      { error: err.message ?? 'Internal server error' },
      { status: 500 }
    );
  }
}
