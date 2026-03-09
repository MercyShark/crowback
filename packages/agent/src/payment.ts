import { ethers } from 'ethers';
import crypto from 'crypto';

export interface PaymentHeader {
  from: string;
  to: string;
  amount: string;
  requestId: string;
  signature: string;
  timestamp: number;
}

/**
 * Signs an x402 payment header for a given provider.
 * In production this would use an ERC-4337 smart account wallet (ZeroDev).
 * For demo purposes, uses a local EOA private key or mock mode.
 */
export class PaymentSigner {
  private wallet: ethers.Wallet | null = null;
  private mockMode: boolean;

  constructor(privateKeyOrMock?: string) {
    this.mockMode = !privateKeyOrMock || process.env.CROWBACK_MOCK === 'true';

    if (!this.mockMode && privateKeyOrMock) {
      this.wallet = new ethers.Wallet(privateKeyOrMock);
    }
  }

  get address(): string {
    if (this.mockMode) return '0x0000000000000000000000000000000000000001';
    return this.wallet?.address ?? '0x0000000000000000000000000000000000000000';
  }

  /**
   * Build and sign an x402 payment header.
   */
  async signPayment(providerWallet: string, amount: string): Promise<string> {
    const requestId = crypto.randomUUID();
    const timestamp = Math.floor(Date.now() / 1000);

    if (this.mockMode) {
      // Return a mock header for demo — no real signing
      const header: PaymentHeader = {
        from: '0x0000000000000000000000000000000000000001',
        to: providerWallet,
        amount,
        requestId,
        signature: '0x' + 'a'.repeat(130),
        timestamp,
      };
      return Buffer.from(JSON.stringify(header)).toString('base64');
    }

    // Real signing — use bytes32-padded requestId to match middleware verification
    const requestIdBytes32 = ethers.hexlify(ethers.toUtf8Bytes(requestId)).padEnd(66, '0').slice(0, 66);
    const message = ethers.solidityPackedKeccak256(
      ['address', 'address', 'uint256', 'bytes32', 'uint256'],
      [
        this.wallet!.address,
        providerWallet,
        BigInt(amount),
        requestIdBytes32,
        BigInt(timestamp),
      ]
    );

    const messageBytes = ethers.getBytes(message);
    const signature = await this.wallet!.signMessage(messageBytes);

    const header: PaymentHeader = {
      from: this.wallet!.address,
      to: providerWallet,
      amount,
      requestId,
      signature,
      timestamp,
    };

    return Buffer.from(JSON.stringify(header)).toString('base64');
  }

  /**
   * Submit a payment to the facilitator contract on-chain.
   * Returns the transaction hash.
   */
  async payOnChain(
    providerWallet: string,
    amount: string,
    requestId: string,
    facilitatorAddress: string,
    rpcUrl: string
  ): Promise<string> {
    if (this.mockMode) {
      return '0x' + crypto.randomBytes(32).toString('hex');
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = this.wallet!.connect(provider);

    const facilitatorAbi = [
      'function pay(address provider, bytes32 requestId) external payable',
    ];
    const contract = new ethers.Contract(facilitatorAddress, facilitatorAbi, wallet);

    const requestIdBytes = ethers.encodeBytes32String(requestId.slice(0, 31));
    const tx = await contract.pay(providerWallet, requestIdBytes, { value: BigInt(amount) });
    const receipt = await tx.wait();

    return receipt.hash;
  }
}
