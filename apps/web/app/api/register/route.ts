import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { domain, wallet, category, tags, pricePerRequest, avvySubname } = body;

    if (!domain || !wallet || !avvySubname) {
      return NextResponse.json(
        { error: 'Missing required fields: domain, wallet, avvySubname' },
        { status: 400 }
      );
    }

    // In production: call CrowbackRegistry.register() via ethers
    // For demo: return mock success

    const mockTxHash =
      '0x' +
      Buffer.from(`${domain}${wallet}${Date.now()}`)
        .toString('hex')
        .slice(0, 64)
        .padEnd(64, '0');

    console.log('[Register API] New provider registration:', {
      domain,
      wallet,
      category,
      avvySubname,
      pricePerRequest,
      tags,
    });

    return NextResponse.json({
      success: true,
      domain,
      avvySubname,
      wallet,
      txHash: mockTxHash,
      explorerUrl: `https://testnet.snowtrace.io/tx/${mockTxHash}`,
      message: `Successfully registered ${avvySubname} on Crowback`,
    });
  } catch (err: any) {
    console.error('[Register API] Error:', err);
    return NextResponse.json({ error: err.message ?? 'Registration failed' }, { status: 500 });
  }
}
