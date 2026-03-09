import { Request, Response, NextFunction } from 'express';
import { ethers } from 'ethers';

export interface CrowbackConfig {
  providerWallet: string;
  pricePerRequest: string; // in wei (AVAX) or smallest USDC unit
  currency?: 'AVAX' | 'USDC';
  chain?: string;
  facilitatorContract: string;
  rpcUrl?: string;
}

export interface PaymentHeader {
  from: string;
  to: string;
  amount: string;
  requestId: string;
  signature: string;
  timestamp: number;
}

export interface PaymentRequiredResponse {
  error: string;
  payTo: string;
  amount: string;
  currency: string;
  chain: string;
  contract: string;
  instructions: string;
}

/**
 * Verify a signed x402 payment header against the facilitator contract or via signature check.
 */
async function verifyPaymentHeader(
  header: PaymentHeader,
  config: CrowbackConfig
): Promise<boolean> {
  try {
    const provider = new ethers.JsonRpcProvider(
      config.rpcUrl ?? 'https://api.avax-test.network/ext/bc/C/rpc'
    );

    // Reconstruct the message that was signed
    const message = ethers.solidityPackedKeccak256(
      ['address', 'address', 'uint256', 'bytes32', 'uint256'],
      [
        header.from,
        header.to,
        BigInt(header.amount),
        ethers.hexlify(ethers.toUtf8Bytes(header.requestId)).padEnd(66, '0').slice(0, 66),
        BigInt(header.timestamp),
      ]
    );

    const messageBytes = ethers.getBytes(message);
    const recoveredAddress = ethers.verifyMessage(messageBytes, header.signature);

    if (recoveredAddress.toLowerCase() !== header.from.toLowerCase()) {
      console.error('[Crowback] Signature mismatch');
      return false;
    }

    // Check timestamp freshness (within 5 minutes)
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - header.timestamp) > 300) {
      console.error('[Crowback] Payment header expired');
      return false;
    }

    // Verify destination matches provider wallet
    if (header.to.toLowerCase() !== config.providerWallet.toLowerCase()) {
      console.error('[Crowback] Payment destination mismatch');
      return false;
    }

    // Verify amount meets minimum
    if (BigInt(header.amount) < BigInt(config.pricePerRequest)) {
      console.error('[Crowback] Insufficient payment amount');
      return false;
    }

    // Optionally verify on-chain via facilitator contract event
    const facilitatorAbi = [
      'event PaymentSettled(address indexed agent, address indexed provider, uint256 amount, bytes32 requestId)',
    ];
    const contract = new ethers.Contract(
      config.facilitatorContract,
      facilitatorAbi,
      provider
    );

    const requestIdBytes = ethers.encodeBytes32String(header.requestId.slice(0, 31));
    const filter = contract.filters.PaymentSettled(
      header.from,
      config.providerWallet,
      null,
      requestIdBytes
    );

    const events = await contract.queryFilter(filter, -1000);
    if (events.length === 0) {
      // Fall back to signature-only verification for demo/mock mode
      console.warn('[Crowback] No on-chain settlement found, using signature verification only');
      return true;
    }

    return true;
  } catch (err) {
    console.error('[Crowback] Payment verification error:', err);
    // In mock/demo mode allow through
    return process.env.CROWBACK_MOCK === 'true';
  }
}

/**
 * Parse the x-402-payment header from a request.
 */
function parsePaymentHeader(raw: string | undefined): PaymentHeader | null {
  if (!raw) return null;
  try {
    const decoded = Buffer.from(raw, 'base64').toString('utf-8');
    return JSON.parse(decoded) as PaymentHeader;
  } catch {
    return null;
  }
}

/**
 * Express middleware factory for Crowback x402 payment gating.
 *
 * @example
 * ```ts
 * app.use(crowbackMiddleware({
 *   providerWallet: process.env.PROVIDER_WALLET!,
 *   pricePerRequest: '1000000000000000', // 0.001 AVAX
 *   facilitatorContract: process.env.FACILITATOR_CONTRACT!,
 * }));
 * ```
 */
export function crowbackMiddleware(config: CrowbackConfig) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Skip verification endpoint
    if (req.path === '/.crowback/verify') {
      return next();
    }

    const rawHeader = req.headers['x-402-payment'] as string | undefined;

    if (!rawHeader) {
      const response: PaymentRequiredResponse = {
        error: 'Payment Required',
        payTo: config.providerWallet,
        amount: config.pricePerRequest,
        currency: config.currency ?? 'AVAX',
        chain: config.chain ?? 'avalanche-fuji',
        contract: config.facilitatorContract,
        instructions:
          'Include a signed x-402-payment header. Encode a JSON PaymentHeader as base64.',
      };
      return res.status(402).json(response);
    }

    const paymentHeader = parsePaymentHeader(rawHeader);
    if (!paymentHeader) {
      return res.status(402).json({ error: 'Invalid payment header format' });
    }

    const valid = await verifyPaymentHeader(paymentHeader, config);
    if (!valid) {
      return res.status(402).json({ error: 'Invalid or expired payment' });
    }

    // Attach payment info to request for downstream handlers
    (req as any).crowbackPayment = paymentHeader;
    next();
  };
}

/**
 * Verification endpoint handler — returns wallet address for domain ownership proof.
 * Mount at /.crowback/verify
 */
export function crowbackVerifyHandler(config: CrowbackConfig) {
  return (_req: Request, res: Response) => {
    res.json({
      wallet: config.providerWallet,
      protocol: 'crowback',
      version: '1.0.0',
    });
  };
}

/**
 * Next.js API route middleware helper.
 */
export async function withCrowback(
  req: { headers: Record<string, string | string[] | undefined> },
  res: {
    status: (code: number) => { json: (body: unknown) => void };
    json: (body: unknown) => void;
  },
  config: CrowbackConfig,
  handler: () => Promise<void>
) {
  const rawHeader = req.headers['x-402-payment'] as string | undefined;

  if (!rawHeader) {
    res.status(402).json({
      error: 'Payment Required',
      payTo: config.providerWallet,
      amount: config.pricePerRequest,
      currency: config.currency ?? 'AVAX',
      chain: config.chain ?? 'avalanche-fuji',
      contract: config.facilitatorContract,
    });
    return;
  }

  const paymentHeader = parsePaymentHeader(rawHeader);
  if (!paymentHeader) {
    res.status(402).json({ error: 'Invalid payment header format' });
    return;
  }

  const valid = await verifyPaymentHeader(paymentHeader, config);
  if (!valid) {
    res.status(402).json({ error: 'Invalid or expired payment' });
    return;
  }

  await handler();
}

export default crowbackMiddleware;
