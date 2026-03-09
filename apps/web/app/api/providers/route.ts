import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';

// ── On-chain ABIs ────────────────────────────────────────────────────────────

const REGISTRY_ABI = [
  'function getProviderCount() external view returns (uint256)',
  'function providerList(uint256) external view returns (address)',
  'function providers(address) external view returns (string domain, string avvySubname, address wallet, string category, uint256 pricePerRequest, uint256 registeredAt, uint256 totalEarned, bool active)',
];

const FACILITATOR_ABI = [
  'function getEarnings(address) external view returns (uint256)',
];

// ── Read providers from on-chain registry ────────────────────────────────────

async function getProvidersFromChain() {
  const rpcUrl = process.env.AVALANCHE_RPC ?? 'https://api.avax-test.network/ext/bc/C/rpc';
  const registryAddr = process.env.REGISTRY_CONTRACT;
  const facilitatorAddr = process.env.FACILITATOR_CONTRACT;

  if (!registryAddr) return [];

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const registry = new ethers.Contract(registryAddr, REGISTRY_ABI, provider);
    const facilitator = facilitatorAddr
      ? new ethers.Contract(facilitatorAddr, FACILITATOR_ABI, provider)
      : null;

    const count = await registry.getProviderCount();
    const providers: any[] = [];

    for (let i = 0; i < Math.min(Number(count), 50); i++) {
      const addr = await registry.providerList(i);
      const p = await registry.providers(addr);

      let totalEarned = p.totalEarned.toString();
      if (facilitator) {
        try {
          const earnings = await facilitator.getEarnings(addr);
          totalEarned = (BigInt(totalEarned) + earnings).toString();
        } catch {}
      }

      providers.push({
        id: addr,
        domain: p.domain,
        avvySubname: p.avvySubname,
        wallet: p.wallet,
        category: p.category,
        tags: [],
        pricePerRequest: p.pricePerRequest.toString(),
        totalEarned,
        registeredAt: p.registeredAt.toString(),
        active: p.active,
        source: 'on-chain',
      });
    }

    return providers;
  } catch (err: any) {
    console.warn('[Providers API] On-chain registry read failed:', err.message);
    return [];
  }
}

// ── Fallback mock providers ──────────────────────────────────────────────────

const MOCK_PROVIDERS = [
  {
    id: '0x1234',
    domain: 'techblog.com',
    avvySubname: 'techblog.crowback.avax',
    wallet: '0x1234567890123456789012345678901234567890',
    category: 'tech',
    tags: ['AI', 'machine learning', 'blockchain', 'regulation'],
    pricePerRequest: '1000000000000000',
    totalEarned: '47000000000000000',
    active: true,
    source: 'mock',
  },
];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const tags = searchParams.get('tags')?.split(',');
  const limit = Number(searchParams.get('limit') ?? '10');

  // Try on-chain registry first
  let providers = await getProvidersFromChain();
  const onChain = providers.length > 0;

  // Fallback to mock if on-chain is empty
  if (!onChain) {
    providers = MOCK_PROVIDERS;
  }

  // Apply filters
  if (category) providers = providers.filter((p: any) => p.category === category);
  if (tags && tags.length > 0) {
    providers = providers.filter((p: any) =>
      tags.some((tag) =>
        p.tags?.some((t: string) => t.toLowerCase().includes(tag.toLowerCase()))
      )
    );
  }

  return NextResponse.json({
    providers: providers.filter((p: any) => p.active).slice(0, limit),
    meta: {
      source: onChain ? 'on-chain' : 'mock',
      registry: process.env.REGISTRY_CONTRACT,
      network: 'avalanche-fuji',
      total: providers.length,
    },
  });
}
