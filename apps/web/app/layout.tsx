import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Crowback — The Payment Layer for the Agentic Web',
  description:
    'Monetize your content for AI agents using x402 micropayments on Avalanche C-Chain.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-gray-100 min-h-screen">
        <nav className="border-b border-gray-800 bg-gray-900 px-6 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <a href="/" className="flex items-center gap-2">
              <span className="text-2xl font-bold text-red-500">Crowback</span>
              <span className="text-gray-500 text-sm">by Avalanche</span>
            </a>
            <div className="flex gap-6 text-sm text-gray-400">
              <a href="/discover" className="hover:text-white transition-colors">
                Discover
              </a>
              <a href="/onboard" className="hover:text-white transition-colors">
                Get Started
              </a>
              <a href="/dashboard" className="hover:text-white transition-colors">
                Dashboard
              </a>
              <a href="/agent" className="hover:text-white transition-colors">
                Agent Demo
              </a>
            </div>
          </div>
        </nav>
        <main className="max-w-6xl mx-auto px-6 py-8">{children}</main>
        <footer className="border-t border-gray-800 text-center py-6 mt-16 text-gray-600 text-sm">
          Crowback © 2025 · Built on Avalanche · Powered by x402
        </footer>
      </body>
    </html>
  );
}
