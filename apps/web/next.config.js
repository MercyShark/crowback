/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [],
  env: {
    NEXT_PUBLIC_SUBGRAPH_URL: process.env.NEXT_PUBLIC_SUBGRAPH_URL,
    NEXT_PUBLIC_REGISTRY_CONTRACT: process.env.NEXT_PUBLIC_REGISTRY_CONTRACT,
    NEXT_PUBLIC_FACILITATOR_CONTRACT: process.env.NEXT_PUBLIC_FACILITATOR_CONTRACT,
    NEXT_PUBLIC_AVALANCHE_RPC: process.env.NEXT_PUBLIC_AVALANCHE_RPC,
    NEXT_PUBLIC_CHAIN_ID: process.env.NEXT_PUBLIC_CHAIN_ID,
  },
};

module.exports = nextConfig;
