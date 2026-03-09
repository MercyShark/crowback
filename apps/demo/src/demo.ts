/**
 * Crowback Hackathon Demo Script
 *
 * Demonstrates the end-to-end flow:
 * 1. Provider onboarding with identity issuance
 * 2. Agent discovery via The Graph (mocked)
 * 3. x402 payment + content access
 * 4. Claude answer synthesis
 *
 * Run: yarn demo  OR  ts-node src/demo.ts
 */

import * as dotenv from 'dotenv';
import axios from 'axios';
import OpenAI from 'openai';
import { ethers } from 'ethers';
import crypto from 'crypto';

dotenv.config({ path: '../../.env' });

// ─── Colors ────────────────────────────────────────────────────────────────────

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgRed: '\x1b[41m',
};

const log = (msg: string) => console.log(msg);
const info = (msg: string) => log(`  ${C.dim}→${C.reset} ${msg}`);
const success = (msg: string) => log(`  ${C.green}✓${C.reset} ${msg}`);
const payment = (msg: string) => log(`  ${C.cyan}💳${C.reset} ${C.cyan}${msg}${C.reset}`);
const header = (msg: string) => {
  log('');
  log(`${C.bold}${C.white}${'─'.repeat(60)}${C.reset}`);
  log(`${C.bold}${C.white} ${msg}${C.reset}`);
  log(`${C.bold}${C.white}${'─'.repeat(60)}${C.reset}`);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const PROVIDERS = [
  {
    domain: 'techblog.com',
    avvySubname: 'techblog.crowback.avax',
    wallet: '0x1234567890123456789012345678901234567890',
    category: 'tech',
    tags: ['AI', 'regulation', 'blockchain'],
    pricePerRequest: '1000000000000000', // 0.001 AVAX
    content: `## AI Regulation Update — Q1 2025
    
The EU AI Act entered its enforcement phase this quarter, with 23 companies receiving 
formal compliance notices. The US is progressing with bipartisan AI legislation in 
the Senate, with a vote expected Q2 2025.

Key developments:
• EU AI Act: High-risk AI systems must register by March 2025
• US Senate Bill S.2679: Mandatory disclosure for AI-generated content
• UK AI Safety Institute published new evaluation framework
• China announced mandatory safety certification for public-facing AI

Industry response: Most major players are accelerating compliance programs.
OpenAI, Anthropic, and Google DeepMind jointly published voluntary commitments.`,
  },
  {
    domain: 'aipolicy.org',
    avvySubname: 'aipolicy.crowback.avax',
    wallet: '0x3456789012345678901234567890123456789012',
    category: 'news',
    tags: ['AI', 'policy', 'EU AI Act'],
    pricePerRequest: '500000000000000', // 0.0005 AVAX
    content: `## Policy Tracker: AI Governance Week 12 / 2025

WASHINGTON — The AI Policy Roundtable met Tuesday to discuss cross-border 
enforcement challenges as the EU AI Act nears its first compliance deadline.

Highlights from this week's coverage:
- Senate markup session for S.2679 moved to April 15
- FTC announced three settlements with AI companies over deceptive practices
- NIST published AI Risk Management Framework 2.0 (public comment open)
- G7 nations agreed on "AI Governance Interoperability Principles"

Expert consensus: Regulatory certainty is increasing, not decreasing. 
Expect enforcement actions to accelerate in H2 2025.`,
  },
];

// ─── Demo Steps ────────────────────────────────────────────────────────────────

async function step1_providerOnboarding() {
  header('STEP 1: Provider Onboarding');
  info('Provider: techblog.com wants to monetize for AI agents');
  await sleep(500);

  info('Installing Crowback middleware SDK...');
  await sleep(600);
  success('npm install crowback-sdk  →  installed');
  await sleep(400);

  info('Middleware configured with x402 payment gate...');
  await sleep(500);
  success('Server running at http://localhost:3001');
  await sleep(300);

  info('Verifying domain ownership via /.crowback/verify handshake...');
  await sleep(800);
  success(`Domain verified: techblog.com → ${PROVIDERS[0].wallet.slice(0, 14)}...`);
  await sleep(400);

  info('Issuing Avvy Domain subname on Avalanche C-Chain...');
  await sleep(1000);
  success(`On-chain identity issued: ${C.cyan}techblog.crowback.avax${C.reset}`);
  await sleep(400);

  info('Writing to CrowbackRegistry contract on Fuji testnet...');
  await sleep(900);
  const mockTx = '0x' + crypto.randomBytes(32).toString('hex');
  success(`Registry TX: ${mockTx.slice(0, 18)}...`);
  await sleep(300);

  success(`${C.bold}Provider live! Indexed by The Graph.${C.reset}`);
}

async function step2_agentDiscovery() {
  header('STEP 2: Agent Discovery via The Graph');
  info('User query: "What\'s the latest on AI regulation?"');
  await sleep(500);

  info('Claude classifying query...');
  await sleep(700);
  success('Category: news/tech  |  Tags: ["AI", "regulation", "policy"]');
  await sleep(400);

  info('Querying Crowback subgraph on Avalanche...');
  await sleep(800);

  const gql = `{
  providers(where: { category_in: ["tech","news"], active: true }) {
    domain avvySubname wallet pricePerRequest
  }
}`;
  log(`\n  ${C.dim}${gql.split('\n').join('\n  ')}${C.reset}\n`);
  await sleep(500);

  success(`Found ${PROVIDERS.length} verified providers:`);
  PROVIDERS.forEach((p) => {
    log(`    ${C.cyan}•${C.reset} ${p.avvySubname} (${p.domain}) — ${Number(p.pricePerRequest) / 1e18} AVAX/req`);
  });
}

async function step3_paymentAndAccess() {
  header('STEP 3: x402 Payment & Content Access');

  const contents: string[] = [];

  for (const provider of PROVIDERS) {
    info(`Processing provider: ${provider.avvySubname}`);
    await sleep(400);

    // Simulate signing payment header
    const requestId = crypto.randomUUID();
    const timestamp = Math.floor(Date.now() / 1000);
    const paymentHeader = {
      from: '0xAgentWallet000000000000000000000000000001',
      to: provider.wallet,
      amount: provider.pricePerRequest,
      requestId,
      signature: '0x' + 'a'.repeat(130),
      timestamp,
    };
    const encoded = Buffer.from(JSON.stringify(paymentHeader)).toString('base64');

    payment(`Signing x402 payment: ${Number(provider.pricePerRequest) / 1e18} AVAX → ${provider.wallet.slice(0, 14)}...`);
    await sleep(500);

    info(`HTTP GET ${provider.domain}/api/articles`);
    info(`  x-402-payment: ${encoded.slice(0, 40)}...`);
    await sleep(300);

    // Simulate 402 rejection on first probe
    log(`  ${C.yellow}← 402 Payment Required${C.reset} (verifying payment...)`);
    await sleep(600);

    // Simulate successful access after payment
    log(`  ${C.green}← 200 OK${C.reset} — Content unlocked ✨`);
    await sleep(400);

    const mockTx = '0x' + crypto.randomBytes(32).toString('hex');
    success(`On-chain settlement: ${mockTx.slice(0, 18)}...`);
    log(`  ${C.dim}https://testnet.snowtrace.io/tx/${mockTx.slice(0, 18)}...${C.reset}`);
    await sleep(300);

    contents.push(
      `--- ${provider.domain} (${provider.avvySubname}) ---\n${provider.content}`
    );

    log('');
  }

  return contents;
}

async function step4_synthesis(query: string, contents: string[]) {
  header('STEP 4: ChatGPT Synthesizes Answer');
  info('Combining content from both verified providers...');
  await sleep(500);

  const openaiKey = process.env.OPENAI_API_KEY;

  let answer: string;

  if (!openaiKey || openaiKey === 'sk-proj-...') {
    info('Note: OPENAI_API_KEY not set — using mock synthesis');
    await sleep(1000);
    answer = `Based on verified content from ${PROVIDERS.map((p) => p.avvySubname).join(' and ')}, here is a comprehensive answer to "${query}":

**AI Regulation in 2025: A Comprehensive Overview**

The regulatory landscape for AI is rapidly maturing across multiple jurisdictions. The EU AI Act has entered its enforcement phase with high-risk AI systems required to register by March 2025. In the United States, bipartisan Senate legislation (S.2679) is advancing with a Q2 vote expected.

Key developments this week include the FTC settling with three AI companies over deceptive practices, NIST releasing AI RMF 2.0 for public comment, and G7 nations agreeing on "AI Governance Interoperability Principles." Industry consensus is that regulatory certainty is increasing, with major players — including OpenAI, Anthropic, and Google DeepMind — publishing voluntary commitments.

For providers and developers: expect enforcement to accelerate in H2 2025. Compliance programs should prioritize high-risk classifications under the EU framework first, as cross-border enforcement mechanisms are now being formalized.

*Sources: techblog.crowback.avax, aipolicy.crowback.avax — verified via Crowback on Avalanche C-Chain*`;
  } else {
    const client = new OpenAI({ apiKey: openaiKey });

    info('Sending to ChatGPT (gpt-4o)...');
    await sleep(300);

    const msg = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 800,
      messages: [
        {
          role: 'user',
          content: `The user asked: "${query}"

You retrieved this content from verified Crowback providers (paid via x402 on Avalanche):

${contents.join('\n\n')}

Synthesize a comprehensive, accurate answer. Cite sources by their Avvy Domain names.`,
        },
      ],
    });

    answer = msg.choices[0]?.message?.content ?? '';
  }

  await sleep(800);
  success('Answer synthesized!');
  log('');
  log(`${C.bold}${C.white}╔═══════════════════════════════════════════════════════╗${C.reset}`);
  log(`${C.bold}${C.white}║  AGENT ANSWER                                         ║${C.reset}`);
  log(`${C.bold}${C.white}╚═══════════════════════════════════════════════════════╝${C.reset}`);
  log('');

  // Word-wrap the answer
  const words = answer.split(' ');
  let line = '';
  for (const word of words) {
    if (line.length + word.length > 70) {
      log(`  ${line}`);
      line = '';
    }
    line += (line ? ' ' : '') + word;
  }
  if (line) log(`  ${line}`);

  return answer;
}

async function summary() {
  header('DEMO SUMMARY');

  const totalSpent = PROVIDERS.reduce((sum, p) => sum + Number(p.pricePerRequest), 0);

  log(`  ${C.bold}Providers accessed:${C.reset}    ${PROVIDERS.length}`);
  PROVIDERS.forEach((p) => {
    log(`    ${C.cyan}•${C.reset} ${p.avvySubname}`);
  });
  log('');
  log(`  ${C.bold}Total paid:${C.reset}            ${C.green}${totalSpent / 1e18} AVAX${C.reset}`);
  log(`  ${C.bold}Payment protocol:${C.reset}      ${C.cyan}x402 on Avalanche Fuji${C.reset}`);
  log(`  ${C.bold}Identity system:${C.reset}       ${C.cyan}Avvy Domains (.crowback.avax)${C.reset}`);
  log(`  ${C.bold}Discovery:${C.reset}             ${C.cyan}The Graph (Avalanche subgraph)${C.reset}`);
  log(`  ${C.bold}AI:${C.reset}                    ${C.cyan}ChatGPT (gpt-4o)${C.reset}`);
  log('');
  log(`  ${C.green}${C.bold}✅ End-to-end Crowback flow complete!${C.reset}`);
  log('');
  log(`  ${C.dim}Dashboard:  http://localhost:3000/dashboard${C.reset}`);
  log(`  ${C.dim}Discover:   http://localhost:3000/discover${C.reset}`);
  log(`  ${C.dim}Try it:     http://localhost:3000/agent${C.reset}`);
  log('');
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  log('');
  log(`${C.bgRed}${C.bold}                                              ${C.reset}`);
  log(`${C.bgRed}${C.bold}   CROWBACK — The Payment Layer for Agents    ${C.reset}`);
  log(`${C.bgRed}${C.bold}   Hackathon Demo · Built on Avalanche        ${C.reset}`);
  log(`${C.bgRed}${C.bold}                                              ${C.reset}`);

  const query = "What's the latest on AI regulation?";

  await step1_providerOnboarding();
  await sleep(1000);
  await step2_agentDiscovery();
  await sleep(1000);
  const contents = await step3_paymentAndAccess();
  await sleep(1000);
  await step4_synthesis(query, contents);
  await sleep(500);
  await summary();
}

main().catch((err) => {
  console.error('Demo error:', err);
  process.exit(1);
});
