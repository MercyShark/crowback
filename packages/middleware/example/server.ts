import express from 'express';
import { crowbackMiddleware, crowbackVerifyHandler } from '../src';

const app = express();
app.use(express.json());

const config = {
  providerWallet: process.env.PROVIDER_WALLET ?? '0xYourWalletAddress',
  pricePerRequest: process.env.PROVIDER_PRICE_PER_REQUEST ?? '1000000000000000',
  facilitatorContract: process.env.FACILITATOR_CONTRACT ?? '0xFacilitatorContract',
  rpcUrl: process.env.AVALANCHE_RPC ?? 'https://api.avax-test.network/ext/bc/C/rpc',
};

// Domain ownership verification endpoint
app.get('/.crowback/verify', crowbackVerifyHandler(config));

// Apply x402 payment gate to all routes below
app.use(crowbackMiddleware(config));

// Protected content endpoints
app.get('/api/articles', (_req, res) => {
  res.json({
    articles: [
      {
        id: '1',
        title: 'AI Regulation Update Q1 2025',
        content: 'Full article content here...',
        publishedAt: new Date().toISOString(),
        tags: ['AI', 'regulation', 'policy'],
      },
      {
        id: '2',
        title: 'Avalanche Network Reaches New Milestone',
        content: 'Full article content here...',
        publishedAt: new Date().toISOString(),
        tags: ['avalanche', 'blockchain', 'defi'],
      },
    ],
  });
});

app.get('/api/articles/:id', (req, res) => {
  res.json({
    id: req.params.id,
    title: 'Sample Article',
    content: 'This is the full, unlocked article content delivered via Crowback x402 payment.',
    author: 'Tech Writer',
    publishedAt: new Date().toISOString(),
    tags: ['technology', 'web3'],
  });
});

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => {
  console.log(`[Crowback Provider] Server running on port ${PORT}`);
  console.log(`[Crowback Provider] Verify endpoint: http://localhost:${PORT}/.crowback/verify`);
});
