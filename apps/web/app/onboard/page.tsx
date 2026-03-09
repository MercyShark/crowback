'use client';

import { useState } from 'react';

const STEPS = ['Enter Domain', 'Install SDK', 'Verify', 'Get Identity'];

interface ProviderForm {
  domain: string;
  category: string;
  tags: string;
  pricePerRequest: string;
  wallet: string;
}

export default function OnboardPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ProviderForm>({
    domain: '',
    category: 'tech',
    tags: '',
    pricePerRequest: '1000000000000000',
    wallet: '',
  });
  const [verifyToken, setVerifyToken] = useState('');
  const [avvySubname, setAvvySubname] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');

  const sanitizeLabel = (domain: string) =>
    domain
      .toLowerCase()
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9-]/g, '-')
      .slice(0, 32);

  const handleStep0 = () => {
    if (!form.domain || !form.wallet) {
      setError('Please enter your domain and wallet address.');
      return;
    }
    setError('');
    const token = '0x' + Buffer.from(form.wallet + ':' + form.domain).toString('hex').slice(0, 40);
    setVerifyToken(token);
    setStep(1);
  };

  const handleVerify = async () => {
    setIsLoading(true);
    setError('');
    try {
      // In production, hit the provider's /.crowback/verify endpoint
      // For demo, simulate success after 1.5s
      await new Promise((r) => setTimeout(r, 1500));

      const label = sanitizeLabel(form.domain);
      const subname = `${label}.crowback.avax`;
      setAvvySubname(subname);
      setStep(2);
    } catch {
      setError('Verification failed. Make sure the middleware is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
          avvySubname,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Registration failed');
      setTxHash(data.txHash ?? 'mock-tx-' + Date.now());
      setStep(3);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-black mb-2">Register Your Site</h1>
        <p className="text-gray-400">
          Become a verified Crowback provider and start earning from AI agent traffic.
        </p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                ${i <= step ? 'bg-red-500 text-white' : 'bg-gray-800 text-gray-500'}`}
            >
              {i < step ? '✓' : i + 1}
            </div>
            <span className={`text-sm ${i === step ? 'text-white' : 'text-gray-500'}`}>{s}</span>
            {i < STEPS.length - 1 && <div className="w-8 h-px bg-gray-700 mx-1" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="bg-red-950 border border-red-800 text-red-400 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Step 0: Domain + wallet */}
      {step === 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 space-y-6">
          <h2 className="text-xl font-bold">Tell us about your site</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 block mb-1">Domain *</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500"
                placeholder="techblog.com"
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Your Wallet Address *</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500 font-mono text-sm"
                placeholder="0x..."
                value={form.wallet}
                onChange={(e) => setForm({ ...form, wallet: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-400 block mb-1">Category</label>
                <select
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {['tech', 'news', 'finance', 'science', 'health', 'education', 'other'].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Price/Request (wei)</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500 font-mono text-sm"
                  value={form.pricePerRequest}
                  onChange={(e) => setForm({ ...form, pricePerRequest: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Tags (comma-separated)</label>
              <input
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500"
                placeholder="AI, blockchain, regulation"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </div>
          </div>
          <button
            onClick={handleStep0}
            className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            Continue →
          </button>
        </div>
      )}

      {/* Step 1: Install SDK */}
      {step === 1 && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 space-y-6">
          <h2 className="text-xl font-bold">Install the Middleware SDK</h2>
          <p className="text-gray-400 text-sm">
            Add Crowback to your Express or Next.js server in minutes.
          </p>

          <div className="space-y-4">
            <div>
              <p className="text-xs text-gray-500 mb-2">1. Install the SDK</p>
              <pre className="bg-gray-950 text-green-400 text-sm p-4 rounded-xl overflow-x-auto">
                npm install crowback-sdk
              </pre>
            </div>

            <div>
              <p className="text-xs text-gray-500 mb-2">2. Add middleware to your server</p>
              <pre className="bg-gray-950 text-green-400 text-sm p-4 rounded-xl overflow-x-auto whitespace-pre-wrap">
{`import { crowbackMiddleware, crowbackVerifyHandler } from 'crowback-sdk';

app.get('/.crowback/verify', crowbackVerifyHandler({ 
  providerWallet: '${form.wallet}',
  pricePerRequest: '${form.pricePerRequest}',
  facilitatorContract: '${process.env.NEXT_PUBLIC_FACILITATOR_CONTRACT ?? '0x...'}',
}));

app.use(crowbackMiddleware({ 
  providerWallet: '${form.wallet}',
  pricePerRequest: '${form.pricePerRequest}',
  facilitatorContract: '${process.env.NEXT_PUBLIC_FACILITATOR_CONTRACT ?? '0x...'}',
}));`}
              </pre>
            </div>

            <div>
              <p className="text-xs text-gray-500 mb-2">
                3. The SDK will add this header to your server — we'll verify it:
              </p>
              <pre className="bg-gray-950 text-yellow-400 text-sm p-4 rounded-xl overflow-x-auto">
                {`X-Crowback-Verify: ${verifyToken}`}
              </pre>
            </div>
          </div>

          <button
            onClick={handleVerify}
            disabled={isLoading}
            className="w-full bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            {isLoading ? 'Verifying...' : 'Verify Domain Ownership →'}
          </button>
        </div>
      )}

      {/* Step 2: Identity */}
      {step === 2 && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 space-y-6">
          <h2 className="text-xl font-bold">Claim Your On-Chain Identity</h2>
          <p className="text-gray-400 text-sm">
            Your verified Avvy Domain subname will be issued on Avalanche C-Chain.
          </p>

          <div className="bg-gray-950 border border-green-800 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-green-400">
              <span>✅</span>
              <span className="font-semibold">Domain verified!</span>
            </div>
            <div className="text-2xl font-black text-white">{avvySubname}</div>
            <div className="text-sm text-gray-500">
              Will resolve to: <span className="font-mono text-gray-300">{form.wallet.slice(0, 10)}...</span>
            </div>
          </div>

          <button
            onClick={handleRegister}
            disabled={isLoading}
            className="w-full bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            {isLoading ? 'Registering on-chain...' : 'Register & Get Identity →'}
          </button>
        </div>
      )}

      {/* Step 3: Done */}
      {step === 3 && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 space-y-6 text-center">
          <div className="text-6xl">🎉</div>
          <h2 className="text-2xl font-black">You're live on Crowback!</h2>
          <div className="bg-gray-950 rounded-xl p-6 text-left space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Avvy Subname</span>
              <span className="text-white font-mono">{avvySubname}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Wallet</span>
              <span className="text-white font-mono">{form.wallet.slice(0, 12)}...</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Price/Request</span>
              <span className="text-white">{Number(form.pricePerRequest) / 1e18} AVAX</span>
            </div>
            {txHash && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">TX Hash</span>
                <a
                  href={`https://testnet.snowtrace.io/tx/${txHash}`}
                  target="_blank"
                  className="text-red-400 hover:underline font-mono"
                >
                  {txHash.slice(0, 16)}...
                </a>
              </div>
            )}
          </div>
          <p className="text-gray-400 text-sm">
            AI agents can now discover and pay for your content automatically.
          </p>
          <div className="flex gap-4">
            <a
              href="/dashboard"
              className="flex-1 text-center bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              View Dashboard
            </a>
            <a
              href="/discover"
              className="flex-1 text-center bg-gray-800 hover:bg-gray-700 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              Browse Providers
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
