'use client';

import { useState } from 'react';

const MOCK_STATS = {
  totalRequests: 47,
  totalEarned: '47000000000000000',
  avgResponseTime: '1.1s',
  uptime: '99.8%',
  domain: 'techblog.com',
  avvySubname: 'techblog.crowback.avax',
  wallet: '0x1234567890123456789012345678901234567890',
  pricePerRequest: '1000000000000000',
  category: 'tech',
  registeredAt: '2025-01-01',
};

const MOCK_RECENT_PAYMENTS = [
  {
    agent: '0xChatGPTAgent...0001',
    amount: '1000000000000000',
    requestId: 'req-001',
    time: '2 min ago',
    txHash: '0xabc123',
  },
  {
    agent: '0xChatGPTAgent...0001',
    amount: '1000000000000000',
    requestId: 'req-002',
    time: '15 min ago',
    txHash: '0xdef456',
  },
  {
    agent: '0xGPT4Agent...0042',
    amount: '1000000000000000',
    requestId: 'req-003',
    time: '1 hour ago',
    txHash: '0xghi789',
  },
  {
    agent: '0xChatGPTAgent...0001',
    amount: '1000000000000000',
    requestId: 'req-004',
    time: '2 hours ago',
    txHash: '0xjkl012',
  },
];

function formatAvax(wei: string): string {
  return (Number(wei) / 1e18).toFixed(4) + ' AVAX';
}

export default function DashboardPage() {
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | 'all'>('7d');

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-black mb-2">Provider Dashboard</h1>
          <p className="text-gray-400">
            <span className="text-red-400 font-mono">{MOCK_STATS.avvySubname}</span>
            {' · '}
            <span>{MOCK_STATS.domain}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {(['24h', '7d', '30d', 'all'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTimeRange(t)}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                timeRange === t
                  ? 'bg-red-500 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Requests', value: MOCK_STATS.totalRequests.toString(), change: '+12%' },
          { label: 'Total Earned', value: formatAvax(MOCK_STATS.totalEarned), change: '+12%' },
          { label: 'Avg Response', value: MOCK_STATS.avgResponseTime, change: '-5%' },
          { label: 'Uptime', value: MOCK_STATS.uptime, change: '0%' },
        ].map((metric) => (
          <div key={metric.label} className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <div className="text-gray-400 text-sm">{metric.label}</div>
            <div className="text-2xl font-black text-white mt-1">{metric.value}</div>
            <div
              className={`text-xs mt-1 ${
                metric.change.startsWith('+')
                  ? 'text-green-400'
                  : metric.change.startsWith('-') && metric.label !== 'Avg Response'
                  ? 'text-red-400'
                  : 'text-green-400'
              }`}
            >
              {metric.change} vs last period
            </div>
          </div>
        ))}
      </div>

      {/* Revenue chart (mock sparkline) */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
        <h2 className="font-bold mb-4">Revenue Over Time</h2>
        <div className="flex items-end gap-1 h-24">
          {[3, 5, 4, 7, 6, 9, 8, 12, 10, 11, 14, 13, 16, 15].map((v, i) => (
            <div
              key={i}
              className="flex-1 bg-red-500 rounded-t opacity-80 hover:opacity-100 transition-opacity"
              style={{ height: `${(v / 16) * 100}%` }}
              title={`${(v * 0.001).toFixed(3)} AVAX`}
            />
          ))}
        </div>
        <div className="flex justify-between text-xs text-gray-600 mt-2">
          <span>14 days ago</span>
          <span>Today</span>
        </div>
      </div>

      {/* Provider info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold">Provider Info</h2>
          {[
            { label: 'Domain', value: MOCK_STATS.domain },
            { label: 'Avvy Subname', value: MOCK_STATS.avvySubname },
            { label: 'Wallet', value: MOCK_STATS.wallet.slice(0, 16) + '...' },
            { label: 'Category', value: MOCK_STATS.category },
            { label: 'Price/Request', value: formatAvax(MOCK_STATS.pricePerRequest) },
            { label: 'Registered', value: MOCK_STATS.registeredAt },
          ].map((item) => (
            <div key={item.label} className="flex justify-between text-sm">
              <span className="text-gray-400">{item.label}</span>
              <span className="text-white font-mono">{item.value}</span>
            </div>
          ))}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold">Top Agents</h2>
          {[
            { agent: 'chatgpt-agent-0x1234', requests: 31, spent: '0.031 AVAX', pct: 66 },
            { agent: 'gpt4-agent-0x5678', requests: 12, spent: '0.012 AVAX', pct: 26 },
            { agent: 'unknown-0x9abc', requests: 4, spent: '0.004 AVAX', pct: 8 },
          ].map((agent) => (
            <div key={agent.agent} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300 font-mono">{agent.agent}</span>
                <span className="text-gray-400">{agent.requests} reqs</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5">
                <div
                  className="bg-red-500 h-1.5 rounded-full"
                  style={{ width: `${agent.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent payments */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
        <h2 className="font-bold mb-4">Recent Payments</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-left border-b border-gray-800">
                <th className="pb-3 font-normal">Agent</th>
                <th className="pb-3 font-normal">Amount</th>
                <th className="pb-3 font-normal">Request ID</th>
                <th className="pb-3 font-normal">Time</th>
                <th className="pb-3 font-normal">TX</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {MOCK_RECENT_PAYMENTS.map((payment) => (
                <tr key={payment.txHash} className="text-gray-300">
                  <td className="py-3 font-mono">{payment.agent}</td>
                  <td className="py-3 text-green-400">{formatAvax(payment.amount)}</td>
                  <td className="py-3 font-mono text-gray-500">{payment.requestId}</td>
                  <td className="py-3 text-gray-500">{payment.time}</td>
                  <td className="py-3">
                    <a
                      href={`https://testnet.snowtrace.io/tx/${payment.txHash}`}
                      target="_blank"
                      className="text-red-400 hover:underline font-mono"
                    >
                      {payment.txHash.slice(0, 10)}...
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
