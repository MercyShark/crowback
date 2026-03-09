# Crowback — Quick Start Guide

## What is Crowback?

Crowback lets **AI agents pay websites** for content automatically.

Think of it like this:
- You ask ChatGPT a question
- ChatGPT finds websites that have the answer
- ChatGPT pays them a tiny amount (0.001 AVAX) to access the content
- You get a accurate answer with real sources

All payments happen on **Avalanche blockchain** using the **x402 protocol**.

---

## How It Works (Simple Version)

```
You ask a question
    ↓
ChatGPT searches a registry of verified websites
    ↓
ChatGPT pays each website 0.001 AVAX (automatic micropayment)
    ↓
Websites unlock their content for the agent
    ↓
ChatGPT reads everything and gives you one clean answer
```

**Key parts:**
- `Smart Contracts` — Handle payments and track registered websites (on Avalanche)
- `Middleware SDK` — Websites install this to accept agent payments
- `AI Agent` — ChatGPT finds websites, pays them, and answers you
- `Dashboard` — Websites see how much they earned

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/your-repo/crowback.git
cd crowback
yarn install
```

### 2. Set up environment

```bash
cp .env.example .env
```

Open `.env` and add your **OpenAI API key**:

```
OPENAI_API_KEY=sk-proj-your-key-here
```

### 3. Compile smart contracts

```bash
cd packages/contracts
npx hardhat compile
cd ../..
```

### 4. Run the web app

```bash
yarn dev
```

Open **http://localhost:3000** in your browser.

### 5. Try the AI agent

- Go to **http://localhost:3000/agent**
- Type any question like "What's happening in AI regulation?"
- Watch the agent find providers, pay them, and give you an answer

### 6. Run the demo script (optional)

```bash
CROWBACK_MOCK=true yarn demo
```

This shows the full end-to-end flow in your terminal.

---

## Project Structure (What's Where)

```
crowback/
├── packages/
│   ├── contracts/     → Solidity smart contracts (Facilitator + Registry)
│   ├── middleware/     → SDK that websites install to accept payments
│   ├── agent/         → ChatGPT-powered agent that pays for content
│   ├── subgraph/      → The Graph indexer for provider discovery
│   ├── wallet/        → ERC-4337 wallet abstraction
│   └── identity/      → Avvy Domains (.crowback.avax names)
├── apps/
│   ├── web/           → Next.js dashboard (localhost:3000)
│   └── demo/          → Terminal demo script
└── .env               → Your API keys and config
```

---

## Pages You Can Visit

| Page | URL | What it does |
|------|-----|-------------|
| Home | `/` | Landing page explaining Crowback |
| Agent Demo | `/agent` | Ask questions, watch the agent pay and answer |
| Discover | `/discover` | Browse all registered content providers |
| Dashboard | `/dashboard` | Provider earnings and analytics |
| Onboard | `/onboard` | Register your website as a provider |

---

## Tech Stack

- **Blockchain:** Avalanche C-Chain (Fuji testnet)
- **Smart Contracts:** Solidity + Hardhat
- **Payments:** x402 micropayment protocol
- **AI:** OpenAI ChatGPT (gpt-4o)
- **Frontend:** Next.js + Tailwind CSS
- **Discovery:** The Graph (GraphQL)
- **Identity:** Avvy Domains (.crowback.avax)

---

*Built for the Avalanche Hackathon · Crowback © 2025*
