'use client';

import { useState } from 'react';

interface Source {
  provider: string;
  domain: string;
  avvySubname: string;
  paymentAmount: string;
  txHash?: string | null;
  onChain?: boolean;
  explorerUrl?: string | null;
  contentPreview?: string;
}

interface AgentResult {
  answer: string;
  sources: Source[];
  totalSpent: string;
  error?: string;
  meta?: {
    onChainProviders: number;
    paymentsOnChain: number;
    network: string;
    facilitator: string;
    registry: string;
  };
}

interface LogEntry {
  type: 'info' | 'success' | 'warning' | 'payment';
  message: string;
}

const EXAMPLE_QUERIES = [
  "What's the latest news on AI regulation?",
  'Give me a DeFi market analysis',
  'What is happening with Avalanche blockchain?',
  'Latest developments in machine learning?',
];

function formatAvax(wei: string): string {
  try {
    return (Number(wei) / 1e18).toFixed(6) + ' AVAX';
  } catch {
    return wei;
  }
}

export default function AgentPage() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<AgentResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = (type: LogEntry['type'], message: string) => {
    setLogs((prev) => [...prev, { type, message }]);
  };

  const runQuery = async (q: string) => {
    if (!q.trim() || isLoading) return;

    setIsLoading(true);
    setResult(null);
    setLogs([]);

    addLog('info', `Processing query: "${q}"`);
    addLog('info', 'Querying Crowback on-chain provider registry (Avalanche Fuji)...');

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error ?? 'Agent error');

      // Show real logs based on API response
      if (data.meta?.onChainProviders > 0) {
        addLog('success', `Found ${data.meta.onChainProviders} provider(s) from on-chain registry`);
      } else {
        addLog('warning', 'No on-chain providers found — using fallback provider list');
      }

      addLog('info', 'Initiating x402 payment protocol...');

      for (const s of data.sources ?? []) {
        if (s.onChain && s.txHash) {
          addLog('payment', `💳 On-chain payment to ${s.avvySubname} — ${formatAvax(s.paymentAmount)}`);
          addLog('success', `✅ Tx confirmed: ${s.txHash.slice(0, 14)}...`);
        } else {
          addLog('payment', `💳 Signed x402 header for ${s.avvySubname} — ${formatAvax(s.paymentAmount)}`);
          addLog('success', `✅ Content unlocked from ${s.domain}`);
        }
      }

      if (data.meta?.paymentsOnChain > 0) {
        addLog('success', `${data.meta.paymentsOnChain} payment(s) settled on-chain via CrowbackFacilitator`);
      }

      addLog('info', 'Synthesizing answer with GPT-4o...');
      addLog('success', `Answer synthesized from ${data.sources?.length ?? 0} sources`);
      setResult(data);
    } catch (err: any) {
      addLog('warning', 'Error: ' + err.message);
      setResult({ answer: '', sources: [], totalSpent: '0', error: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-black mb-2">AI Agent Demo</h1>
        <p className="text-gray-400">
          Watch ChatGPT discover providers, pay via x402, and synthesize an answer — live.
        </p>
      </div>

      {/* Query input */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
        <div className="flex gap-4">
          <input
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
            placeholder="Ask anything — the agent will find and pay for the answer..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runQuery(query)}
            disabled={isLoading}
          />
          <button
            onClick={() => runQuery(query)}
            disabled={isLoading || !query.trim()}
            className="bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl transition-colors whitespace-nowrap"
          >
            {isLoading ? 'Thinking...' : '→ Ask'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUERIES.map((eq) => (
            <button
              key={eq}
              onClick={() => {
                setQuery(eq);
                runQuery(eq);
              }}
              disabled={isLoading}
              className="text-sm bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white px-3 py-1.5 rounded-lg transition-colors"
            >
              {eq}
            </button>
          ))}
        </div>
      </div>

      {/* Live logs */}
      {logs.length > 0 && (
        <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 font-mono text-sm space-y-2">
          <h3 className="text-gray-400 text-xs mb-3 font-sans">Agent Log</h3>
          {logs.map((log, i) => (
            <div
              key={i}
              className={`
                ${log.type === 'success' ? 'text-green-400' : ''}
                ${log.type === 'warning' ? 'text-yellow-400' : ''}
                ${log.type === 'payment' ? 'text-blue-400' : ''}
                ${log.type === 'info' ? 'text-gray-400' : ''}
              `}
            >
              <span className="text-gray-600 mr-2">{'>'}</span>
              {log.message}
            </div>
          ))}
          {isLoading && (
            <div className="text-gray-600 animate-pulse">
              <span className="mr-2">{'>'}</span>
              Processing...
            </div>
          )}
        </div>
      )}

      {/* Result */}
      {result && !result.error && (
        <div className="space-y-6">
          {/* Answer */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <span className="text-red-500">✦</span> Agent Answer
            </h2>
            <div className="text-gray-300 leading-relaxed whitespace-pre-wrap">
              {result.answer}
            </div>
          </div>

          {/* Sources + payments */}
          {result.sources.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold">Sources & Payments</h2>
                <div className="flex items-center gap-3">
                  {result.meta?.paymentsOnChain ? (
                    <span className="text-xs bg-green-900 text-green-300 px-2 py-1 rounded-full">
                      {result.meta.paymentsOnChain} on-chain
                    </span>
                  ) : null}
                  <div className="text-green-400 font-mono text-sm">
                    Total: {formatAvax(result.totalSpent)}
                  </div>
                </div>
              </div>
              <div className="divide-y divide-gray-800">
                {result.sources.map((s, i) => (
                  <div key={i} className="py-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-semibold">{s.domain}</span>
                        <span className="mx-2 text-gray-600">·</span>
                        <span className="text-red-400 font-mono text-sm">{s.avvySubname}</span>
                        {s.onChain && (
                          <span className="ml-2 text-xs bg-green-900 text-green-300 px-1.5 py-0.5 rounded">
                            on-chain ✓
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-green-400 text-sm font-mono">
                          -{formatAvax(s.paymentAmount)}
                        </span>
                        {s.txHash && s.explorerUrl && (
                          <a
                            href={s.explorerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-400 hover:text-blue-300 font-mono underline"
                          >
                            {s.txHash.slice(0, 10)}...
                          </a>
                        )}
                        {s.txHash && !s.explorerUrl && (
                          <a
                            href={`https://testnet.snowtrace.io/tx/${s.txHash}`}
                            target="_blank"
                            className="text-xs text-gray-500 hover:text-gray-300 font-mono"
                          >
                            {s.txHash.slice(0, 10)}...
                          </a>
                        )}
                      </div>
                    </div>
                    {s.contentPreview && (
                      <p className="text-gray-500 text-xs line-clamp-2">{s.contentPreview}</p>
                    )}
                  </div>
                ))}
              </div>

              {/* Network info */}
              {result.meta && (
                <div className="border-t border-gray-800 pt-3 text-xs text-gray-500 font-mono flex flex-wrap gap-4">
                  <span>Network: {result.meta.network}</span>
                  <span>Facilitator: {result.meta.facilitator?.slice(0, 10)}...</span>
                  <span>Registry: {result.meta.registry?.slice(0, 10)}...</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {result?.error && (
        <div className="bg-red-950 border border-red-800 text-red-400 p-4 rounded-xl">
          {result.error}
        </div>
      )}

      {/* How it works sidebar */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-bold">What just happened?</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm text-gray-400">
          {[
            { icon: '🔍', text: 'Agent queried the on-chain CrowbackRegistry on Avalanche Fuji to discover verified providers' },
            { icon: '💳', text: 'Signed x402 payment headers and paid providers via CrowbackFacilitator smart contract' },
            { icon: '🔓', text: 'Provider middleware verified on-chain payments on Avalanche Fuji and unlocked content' },
            { icon: '✦', text: 'GPT-4o synthesized all paid sources into a single, accurate answer' },
          ].map((step, i) => (
            <div key={i} className="flex gap-3">
              <span className="text-xl">{step.icon}</span>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
