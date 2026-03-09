export default function HomePage() {
  return (
    <div className="space-y-20">
      {/* Hero */}
      <section className="text-center py-24 space-y-6">
        <div className="inline-block bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-1 rounded-full mb-4">
          Built on Avalanche · Powered by x402
        </div>
        <h1 className="text-5xl md:text-7xl font-black leading-tight">
          The Payment Layer
          <br />
          <span className="gradient-text">for the Agentic Web</span>
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
          Crowback lets AI agents discover, pay for, and access premium content from
          verified providers — automatically, on-chain, at internet scale.
        </p>
        <div className="flex gap-4 justify-center">
          <a
            href="/onboard"
            className="bg-red-500 hover:bg-red-600 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
          >
            Add Your Site
          </a>
          <a
            href="/agent"
            className="bg-gray-800 hover:bg-gray-700 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
          >
            Try the Agent
          </a>
        </div>
      </section>

      {/* How it works */}
      <section>
        <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Provider Onboards',
              desc: 'Install the Crowback middleware SDK. Get a verified .crowback.avax identity.',
              icon: '🏗️',
            },
            {
              step: '02',
              title: 'Listed in Registry',
              desc: 'Provider metadata is indexed by The Graph on Avalanche C-Chain.',
              icon: '📋',
            },
            {
              step: '03',
              title: 'Agent Discovers',
              desc: 'ChatGPT queries the subgraph to find verified providers matching a user query.',
              icon: '🔍',
            },
            {
              step: '04',
              title: 'Pay → Access',
              desc: 'Agent pays 0.001 AVAX via x402 header. Middleware unlocks content. User gets rich answer.',
              icon: '⚡',
            },
          ].map((item) => (
            <div key={item.step} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-4xl">{item.icon}</span>
                <span className="text-red-500 font-mono text-sm">{item.step}</span>
              </div>
              <h3 className="font-bold text-lg">{item.title}</h3>
              <p className="text-gray-400 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gray-900 border border-gray-800 rounded-2xl p-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { label: 'Verified Providers', value: '4' },
            { label: 'Requests Served', value: '217' },
            { label: 'AVAX Distributed', value: '0.217' },
            { label: 'Avg Response Time', value: '1.2s' },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-4xl font-black text-red-500">{stat.value}</div>
              <div className="text-gray-400 text-sm mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Tech stack */}
      <section>
        <h2 className="text-3xl font-bold text-center mb-12">Built With</h2>
        <div className="flex flex-wrap justify-center gap-4">
          {[
            'Avalanche C-Chain',
            'x402 Protocol',
            'The Graph',
            'Avvy Domains',
            'ChatGPT',
            'ERC-4337',
            'Solidity',
            'Next.js',
          ].map((tech) => (
            <span
              key={tech}
              className="bg-gray-800 text-gray-300 px-4 py-2 rounded-lg text-sm border border-gray-700"
            >
              {tech}
            </span>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="text-center py-12 space-y-4">
        <h2 className="text-3xl font-bold">Ready to monetize for agents?</h2>
        <p className="text-gray-400">Your content. Agent-accessible. On-chain verified.</p>
        <a
          href="/onboard"
          className="inline-block bg-red-500 hover:bg-red-600 text-white font-semibold px-10 py-4 rounded-xl text-lg transition-colors"
        >
          Start Earning →
        </a>
      </section>
    </div>
  );
}
