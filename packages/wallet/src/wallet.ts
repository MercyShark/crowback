import { ethers } from 'ethers';
import crypto from 'crypto';

export interface WalletInfo {
  address: string;
  type: 'eoa' | 'smart-account';
  balance?: string;
}

/**
 * CrowbackWallet — abstraction over ERC-4337 smart account (ZeroDev) or EOA.
 *
 * Production: Uses ZeroDev + passkey (Face ID / fingerprint) for a seedphrase-free
 * smart account on Avalanche C-Chain.
 *
 * Development/Demo: Falls back to EOA from PRIVATE_KEY env var, or mock mode.
 *
 * To enable ZeroDev:
 *   1. Install: npm install @zerodev/sdk @zerodev/passkey-validator viem
 *   2. Set ZERODEV_PROJECT_ID in .env
 *   3. Uncomment the ZeroDev implementation below
 */
export class CrowbackWallet {
  private provider: ethers.JsonRpcProvider | null = null;
  private eoaWallet: ethers.Wallet | null = null;
  private mockAddress: string;
  private isMock: boolean;
  private rpcUrl: string;

  constructor(options: {
    privateKey?: string;
    rpcUrl?: string;
    mockMode?: boolean;
  } = {}) {
    this.rpcUrl =
      options.rpcUrl ??
      process.env.AVALANCHE_RPC ??
      'https://api.avax-test.network/ext/bc/C/rpc';

    this.isMock =
      options.mockMode ??
      (process.env.CROWBACK_MOCK === 'true' ||
      !options.privateKey && !process.env.PRIVATE_KEY);

    this.mockAddress = '0x' + crypto.randomBytes(20).toString('hex');

    if (!this.isMock) {
      const pk = options.privateKey ?? process.env.PRIVATE_KEY!;
      this.provider = new ethers.JsonRpcProvider(this.rpcUrl);
      this.eoaWallet = new ethers.Wallet(pk, this.provider);
    }
  }

  get address(): string {
    if (this.isMock) return this.mockAddress;
    return this.eoaWallet?.address ?? this.mockAddress;
  }

  /**
   * Get wallet info including on-chain balance.
   */
  async getInfo(): Promise<WalletInfo> {
    const address = this.address;
    let balance: string | undefined;

    if (!this.isMock && this.provider) {
      try {
        const raw = await this.provider.getBalance(address);
        balance = ethers.formatEther(raw) + ' AVAX';
      } catch {
        balance = 'unknown';
      }
    } else {
      balance = '10.0 AVAX (mock)';
    }

    return {
      address,
      type: 'eoa',
      balance,
    };
  }

  /**
   * Sign a message — used to create x402 payment headers.
   */
  async signMessage(message: string | Uint8Array): Promise<string> {
    if (this.isMock) {
      return '0x' + 'a'.repeat(130);
    }
    return this.eoaWallet!.signMessage(message);
  }

  /**
   * Send an on-chain payment to the facilitator contract.
   */
  async payFacilitator(
    facilitatorAddress: string,
    providerWallet: string,
    requestId: string,
    amountWei: string
  ): Promise<{ txHash: string; explorerUrl: string }> {
    if (this.isMock) {
      const mockTx = '0x' + crypto.randomBytes(32).toString('hex');
      return {
        txHash: mockTx,
        explorerUrl: `https://testnet.snowtrace.io/tx/${mockTx}`,
      };
    }

    const facilitatorAbi = [
      'function pay(address provider, bytes32 requestId) external payable',
    ];

    const contract = new ethers.Contract(
      facilitatorAddress,
      facilitatorAbi,
      this.eoaWallet!
    );

    const reqIdBytes = ethers.encodeBytes32String(requestId.slice(0, 31));
    const tx = await contract.pay(providerWallet, reqIdBytes, {
      value: BigInt(amountWei),
    });

    const receipt = await tx.wait();

    return {
      txHash: receipt.hash,
      explorerUrl: `https://testnet.snowtrace.io/tx/${receipt.hash}`,
    };
  }

  /**
   * Stub for future ZeroDev passkey wallet initialization.
   * Replace this method body when ZeroDev SDK is installed.
   */
  static async createPasskeyWallet(_projectId: string): Promise<CrowbackWallet> {
    console.warn(
      '[CrowbackWallet] ZeroDev passkey wallet not yet configured. ' +
        'Install @zerodev/sdk and set ZERODEV_PROJECT_ID to enable.'
    );
    return new CrowbackWallet({ mockMode: true });
  }
}

export default CrowbackWallet;
