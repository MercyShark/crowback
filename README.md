# Crowback

> **The Payment & Identity Layer for the Agentic Web**
> Bringing humans and AI agents onto equal footing in the new internet economy.

## Overview

Crowback enables website providers to monetize their content for AI agents using the x402 payment protocol on Avalanche C-Chain. Agents discover verified providers via The Graph, pay per-request via micropayments, and get unlocked content back.

## Architecture

```
User
 └── AI Agent (Claude)
       ├── Queries → The Graph subgraph (Avalanche C-Chain)
       │              └── Returns: verified provider list + metadata
       ├── Selects provider → fires HTTP request with x402 payment header
       │              └── Signed micropayment via ERC-4337 wallet
       └── Receives unlocked content → synthesizes answer for user

Website Provider
 └── Crowback Middleware SDK (Express/Next.js)
       ├── Verifies x402 payment header
       ├── Returns content if valid
       └── On-chain identity: site.crowback.avax (Avvy Domain)
```

## Packages

| Package | Description |
|---|---|
| `@crowback/middleware` | Express/Next.js SDK for providers |
| `@crowback/contracts` | Solidity contracts (Hardhat) on Avalanche Fuji |
| `@crowback/subgraph` | The Graph subgraph for provider discovery |
| `@crowback/agent` | Claude-powered AI agent |
| `@crowback/wallet` | ERC-4337 passkey wallet via ZeroDev |
| `@crowback/identity` | Avvy Domains subname issuance |

## Apps

| App | Description |
|---|---|
| `@crowback/web` | Next.js dashboard + discovery UI |
| `@crowback/demo` | Hackathon demo script |

## Quick Start

```bash
# Install dependencies
yarn install

# Copy env file
cp .env.example .env

# Deploy contracts to Fuji testnet
yarn deploy:contracts

# Deploy The Graph subgraph
yarn deploy:subgraph

# Start frontend
yarn dev

# Run demo
yarn demo
```

## Environment Variables

See `.env.example` for required environment variables.

## Tech Stack

- **Blockchain**: Avalanche C-Chain (Fuji testnet)
- **Smart Contracts**: Solidity + Hardhat
- **Payments**: x402 protocol + USDC (Circle)
- **Identity**: Avvy Domains SDK
- **Discovery**: The Graph (Avalanche subgraph)
- **Agent Wallet**: ERC-4337 via ZeroDev
- **AI Agent**: OpenAI ChatGPT API (gpt-4o)
- **Middleware SDK**: Node.js / Express
- **Frontend**: Next.js + Tailwind CSS

---

*Built for the Avalanche Hackathon · Crowback © 2025*
