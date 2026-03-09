'use client';

import { useState, useEffect } from 'react';

interface Provider {
  id: string;
  domain: string;
  avvySubname: string;
  wallet: string;
  category: string;
  tags: string[];
  pricePerRequest: string;
  totalEarned: string;
  requestCount: string;
  active: boolean;
}

const MOCK_PROVIDERS: Provider[] = [
  {
    id: '0x1234',
    domain: 'techblog.com',
    avvySubname: 'techblog.crowback.avax',
    wallet: '0x1234567890123456789012345678901234567890',
    category: 'tech',
    tags: ['AI', 'machine learning', 'blockchain'],
    pricePerRequest: '1000000000000000',
    totalEarned: '47000000000000000',
    requestCount: '47',
    active: true,
  },
  {
    id: '0x2345',
    domain: 'financeinsider.com',
    avvySubname: 'financeinsider.crowback.avax',
    wallet: '0x2345678901234567890123456789012345678901',
    category: 'finance',
    tags: ['DeFi', 'crypto', 'markets', 'AVAX'],
    pricePerRequest: '2000000000000000',
    totalEarned: '120000000000000000',
    requestCount: '60',
    active: true,
  },
  {
    id: '0x3456',
    domain: 'aipolicy.org',
    avvySubname: 'aipolicy.crowback.avax',
    wallet: '0x3456789012345678901234567890123456789012',
    category: 'news',
    tags: ['AI', 'regulation', 'policy', 'EU AI Act'],
    pricePerRequest: '500000000000000',
    totalEarned: '25000000000000000',
    requestCount: '50',
    active: true,
  },
  {
    id: '0x4567',
    domain: 'cryptonews.io',
    avvySubname: 'cryptonews.crowback.avax',
    wallet: '0x4567890123456789012345678901234567890123',
    category: 'news',
    tags: ['crypto', 'blockchain', 'Avalanche', 'DeFi'],
    pricePerRequest: '1500000000000000',
    totalEarned: '90000000000000000',
    requestCount: '60',
    active: true,
  },
];

const CATEGORIES = ['all', 'tech', 'news', 'finance', 'science', 'health'];

function formatAvax(wei: string): string {
  const val = Number(wei) / 1e18;
  return val.toFixed(4) + ' AVAX';
}

export default function DiscoverPage() {
  const [providers, setProviders] = useState<Provider[]>(MOCK_PROVIDERS);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = providers.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSearch =
      !search ||
      p.domain.toLowerCase().includes(search.toLowerCase()) ||
      p.avvySubname.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-black mb-2">Discover Providers</h1>
        <p className="text-gray-400">Browse verified Crowback providers on Avalanche C-Chain.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <input
          className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
          placeholder="Search by domain, tag, or subname..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors capitalize
                ${selectedCategory === cat
                  ? 'bg-red-500 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="bg-gray-900 border border-gray-800 rounded-xl py-4">
          <div className="text-2xl font-black text-red-500">{filtered.length}</div>
          <div className="text-gray-400 text-xs mt-1">Providers</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl py-4">
          <div className="text-2xl font-black text-red-500">
            {filtered.reduce((sum, p) => sum + Number(p.requestCount), 0).toString()}
          </div>
          <div className="text-gray-400 text-xs mt-1">Total Requests</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl py-4">
          <div className="text-2xl font-black text-red-500">
            {formatAvax(
              filtered
                .reduce((sum, p) => sum + BigInt(p.totalEarned), 0n)
                .toString()
            )}
          </div>
          <div className="text-gray-400 text-xs mt-1">Volume</div>
        </div>
      </div>

      {/* Provider grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((provider) => (
          <div
            key={provider.id}
            className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4 hover:border-gray-600 transition-colors"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-lg">{provider.domain}</h3>
                  {provider.active && (
                    <span className="bg-green-900/50 text-green-400 text-xs px-2 py-0.5 rounded-full">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-red-400 text-sm font-mono mt-0.5">{provider.avvySubname}</p>
              </div>
              <span className="bg-gray-800 text-gray-300 text-xs px-3 py-1 rounded-lg capitalize">
                {provider.category}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {provider.tags.map((tag) => (
                <span
                  key={tag}
                  className="bg-gray-800 text-gray-400 text-xs px-2 py-1 rounded-md"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-gray-800">
              <div>
                <div className="text-white font-semibold text-sm">
                  {formatAvax(provider.pricePerRequest)}
                </div>
                <div className="text-gray-500 text-xs">per request</div>
              </div>
              <div>
                <div className="text-white font-semibold text-sm">{provider.requestCount}</div>
                <div className="text-gray-500 text-xs">requests</div>
              </div>
              <div>
                <div className="text-white font-semibold text-sm">
                  {formatAvax(provider.totalEarned)}
                </div>
                <div className="text-gray-500 text-xs">earned</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <p className="text-lg">No providers found.</p>
          <p className="text-sm mt-2">Try a different category or search term.</p>
        </div>
      )}
    </div>
  );
}
