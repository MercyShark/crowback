import axios from 'axios';

export interface ProviderResult {
  id: string;
  domain: string;
  avvySubname: string;
  wallet: string;
  category: string;
  tags: string[];
  pricePerRequest: string;
  registeredAt: string;
  totalEarned: string;
  requestCount: string;
  active: boolean;
}

interface SubgraphResponse {
  data: {
    providers: ProviderResult[];
  };
  errors?: { message: string }[];
}

/**
 * Client for querying the Crowback provider registry via The Graph.
 * Falls back to mock data if the subgraph is not available.
 */
export class SubgraphClient {
  private url: string;

  constructor(url?: string) {
    this.url = url ?? process.env.SUBGRAPH_URL ?? 'https://api.thegraph.com/subgraphs/name/crowback/providers';
  }

  async queryProviders(params: {
    category?: string;
    tags?: string[];
    maxPrice?: string;
    limit?: number;
  }): Promise<ProviderResult[]> {
    const { category, tags, maxPrice, limit = 10 } = params;

    const conditions: string[] = ['active: true'];
    if (category) conditions.push(`category: "${category}"`);
    if (maxPrice) conditions.push(`pricePerRequest_lte: "${maxPrice}"`);

    const whereClause = conditions.length > 0 ? `where: { ${conditions.join(', ')} }` : '';

    const query = `{
      providers(
        first: ${limit}
        orderBy: totalEarned
        orderDirection: desc
        ${whereClause}
      ) {
        id
        domain
        avvySubname
        wallet
        category
        tags
        pricePerRequest
        registeredAt
        totalEarned
        requestCount
        active
      }
    }`;

    try {
      const response = await axios.post<SubgraphResponse>(
        this.url,
        { query },
        { timeout: 5000 }
      );

      if (response.data.errors) {
        console.error('[SubgraphClient] GraphQL errors:', response.data.errors);
        return this.getMockProviders(params);
      }

      let providers = response.data.data?.providers ?? [];

      // Filter by tags client-side (The Graph doesn't support array contains well)
      if (tags && tags.length > 0) {
        providers = providers.filter((p) =>
          tags.some((tag) =>
            p.tags.some((t) => t.toLowerCase().includes(tag.toLowerCase()))
          )
        );
      }

      return providers;
    } catch (err: any) {
      console.warn('[SubgraphClient] Subgraph unavailable, using mock data. Error:', err.message);
      return this.getMockProviders(params);
    }
  }

  /**
   * Mock provider data for demo / development when subgraph is not deployed.
   */
  private getMockProviders(params: {
    category?: string;
    tags?: string[];
    limit?: number;
  }): ProviderResult[] {
    const allMockProviders: ProviderResult[] = [
      {
        id: '0x1234567890123456789012345678901234567890',
        domain: 'techblog.com',
        avvySubname: 'techblog.crowback.avax',
        wallet: '0x1234567890123456789012345678901234567890',
        category: 'tech',
        tags: ['AI', 'machine learning', 'blockchain', 'regulation'],
        pricePerRequest: '1000000000000000',
        registeredAt: '1704067200',
        totalEarned: '47000000000000000',
        requestCount: '47',
        active: true,
      },
      {
        id: '0x2345678901234567890123456789012345678901',
        domain: 'financeinsider.com',
        avvySubname: 'financeinsider.crowback.avax',
        wallet: '0x2345678901234567890123456789012345678901',
        category: 'finance',
        tags: ['DeFi', 'crypto', 'markets', 'AVAX', 'regulation'],
        pricePerRequest: '2000000000000000',
        registeredAt: '1704153600',
        totalEarned: '120000000000000000',
        requestCount: '60',
        active: true,
      },
      {
        id: '0x3456789012345678901234567890123456789012',
        domain: 'aipolicy.org',
        avvySubname: 'aipolicy.crowback.avax',
        wallet: '0x3456789012345678901234567890123456789012',
        category: 'news',
        tags: ['AI', 'regulation', 'policy', 'government', 'EU AI Act'],
        pricePerRequest: '500000000000000',
        registeredAt: '1704240000',
        totalEarned: '25000000000000000',
        requestCount: '50',
        active: true,
      },
      {
        id: '0x4567890123456789012345678901234567890123',
        domain: 'cryptonews.io',
        avvySubname: 'cryptonews.crowback.avax',
        wallet: '0x4567890123456789012345678901234567890123',
        category: 'news',
        tags: ['crypto', 'blockchain', 'Avalanche', 'DeFi', 'NFT'],
        pricePerRequest: '1500000000000000',
        registeredAt: '1704326400',
        totalEarned: '90000000000000000',
        requestCount: '60',
        active: true,
      },
    ];

    let filtered = allMockProviders;

    if (params.category) {
      filtered = filtered.filter(
        (p) => p.category.toLowerCase() === params.category!.toLowerCase()
      );
    }

    if (params.tags && params.tags.length > 0) {
      filtered = filtered.filter((p) =>
        params.tags!.some((tag) =>
          p.tags.some((t) => t.toLowerCase().includes(tag.toLowerCase()))
        )
      );
    }

    return filtered.slice(0, params.limit ?? 10);
  }
}
