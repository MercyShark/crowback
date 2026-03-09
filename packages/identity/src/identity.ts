import { ethers } from 'ethers';

export interface SubnameRecord {
  name: string;         // e.g. "techblog.crowback.avax"
  owner: string;        // wallet address
  domain: string;       // e.g. "techblog.com"
  resolvedAt?: number;  // timestamp
  txHash?: string;      // registration tx
}

/**
 * CrowbackIdentity — manages Avvy Domain subnames for verified providers.
 *
 * Production: Uses Avvy Domains SDK to register {domain}.crowback.avax subnames.
 *
 * Dev/Demo: Uses a simulated registry with deterministic subname generation.
 *
 * Avvy Domains docs: https://avvy.domains/developers
 * To enable production Avvy:
 *   1. Install @avvy/client
 *   2. Set AVVY_NETWORK=mainnet or testnet in .env
 *   3. Replace the stub methods below
 */
export class CrowbackIdentity {
  private provider: ethers.JsonRpcProvider | null = null;
  private wallet: ethers.Wallet | null = null;
  private mockMode: boolean;
  private mockRegistry: Map<string, SubnameRecord> = new Map();

  // Avvy Domains registry contract ABI (simplified)
  // The real Avvy SDK wraps this more cleanly
  private static AVVY_REGISTRY_ABI = [
    'function setSubnode(bytes32 node, bytes32 label, address owner) external',
    'function owner(bytes32 node) external view returns (address)',
    'function resolver(bytes32 node) external view returns (address)',
  ];

  constructor(options: { privateKey?: string; rpcUrl?: string; mockMode?: boolean } = {}) {
    this.mockMode =
      options.mockMode ??
      (process.env.CROWBACK_MOCK === 'true' ||
      !options.privateKey && !process.env.PRIVATE_KEY);

    if (!this.mockMode) {
      const rpcUrl = options.rpcUrl ?? process.env.AVALANCHE_RPC ?? 'https://api.avax-test.network/ext/bc/C/rpc';
      this.provider = new ethers.JsonRpcProvider(rpcUrl);
      const pk = options.privateKey ?? process.env.PRIVATE_KEY!;
      this.wallet = new ethers.Wallet(pk, this.provider);
    }
  }

  /**
   * Sanitize a domain to a valid Avvy subname label.
   * e.g. "techblog.com" → "techblog"
   */
  private sanitizeLabel(domain: string): string {
    return domain
      .toLowerCase()
      .replace(/\.[^.]+$/, '')   // remove TLD
      .replace(/[^a-z0-9-]/g, '-') // replace invalid chars
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
  }

  /**
   * Issue a .crowback.avax subname for a provider.
   *
   * @param domain - The provider's domain (e.g., "techblog.com")
   * @param ownerAddress - The provider's wallet address
   * @returns The issued subname record
   */
  async issueSubname(domain: string, ownerAddress: string): Promise<SubnameRecord> {
    const label = this.sanitizeLabel(domain);
    const subname = `${label}.crowback.avax`;

    if (this.mockMode) {
      const mockTx = '0x' + Buffer.from(`${domain}${ownerAddress}`).toString('hex').slice(0, 64);
      const record: SubnameRecord = {
        name: subname,
        owner: ownerAddress,
        domain,
        resolvedAt: Math.floor(Date.now() / 1000),
        txHash: mockTx,
      };
      this.mockRegistry.set(subname, record);
      console.log(`[Identity] ✅ Mock subname issued: ${subname} → ${ownerAddress}`);
      return record;
    }

    // ── Production Avvy Domains registration ─────────────────────────────────
    // This is a stub — replace with actual @avvy/client SDK calls when available.
    //
    // Typical Avvy SDK usage:
    //   const avvy = new Avvy(provider, { network: 'testnet' });
    //   const hash = await avvy.hash('crowback.avax');
    //   const labelHash = await avvy.hash(label);
    //   await avvy.registry.setSubnode(hash, labelHash, ownerAddress);

    console.warn('[Identity] Avvy SDK not configured — using simulated registration');

    const record: SubnameRecord = {
      name: subname,
      owner: ownerAddress,
      domain,
      resolvedAt: Math.floor(Date.now() / 1000),
      txHash: undefined,
    };

    this.mockRegistry.set(subname, record);
    return record;
  }

  /**
   * Resolve a .crowback.avax subname to a wallet address.
   */
  async resolve(subname: string): Promise<string | null> {
    if (this.mockMode || this.mockRegistry.has(subname)) {
      return this.mockRegistry.get(subname)?.owner ?? null;
    }

    // In production: use Avvy SDK to resolve forward lookup
    // const avvy = new Avvy(provider, { network: 'testnet' });
    // return avvy.name(subname).getAddress();

    return null;
  }

  /**
   * Reverse lookup — find the subname for a wallet address.
   */
  async reverseLookup(address: string): Promise<string | null> {
    for (const [subname, record] of this.mockRegistry.entries()) {
      if (record.owner.toLowerCase() === address.toLowerCase()) {
        return subname;
      }
    }

    // In production: use Avvy SDK reverse records
    // const avvy = new Avvy(provider, { network: 'testnet' });
    // return avvy.address(address).getName();

    return null;
  }

  /**
   * Check if a subname is already taken.
   */
  async isAvailable(domain: string): Promise<boolean> {
    const label = this.sanitizeLabel(domain);
    const subname = `${label}.crowback.avax`;
    return !this.mockRegistry.has(subname);
  }
}

export default CrowbackIdentity;
