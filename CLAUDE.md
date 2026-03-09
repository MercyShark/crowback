# Crowback — Hackathon Prototype Blueprint

> **The Payment & Identity Layer for the Agentic Web**
> Bringing humans and AI agents onto equal footing in the new internet economy.

---

## 🎯 Project Goal

Build a **fully functional prototype** demonstrating Crowback's end-to-end flow:
1. A website provider onboards via middleware SDK
2. Gets an on-chain identity (Avvy Domain subname on Avalanche)
3. Gets listed in a Graph-powered discovery directory
4. An AI agent (Claude) queries the directory and pays per HTTP request via x402
5. Content is unlocked and returned to the agent → user gets a rich answer

---

## 🏗️ Architecture Overview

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

---

## 🧩 Core Components to Build

### 1. `crowback-middleware` — Website SDK
**Stack:** Node.js / Express (or Next.js API route)

**Responsibilities:**
- Intercept incoming HTTP requests
- Check for `x402` payment header
- Verify payment receipt against Avalanche C-Chain facilitator contract
- Return `402 Payment Required` with payment instructions if missing
- Return content if payment is valid
- Expose a `/.crowback/verify` endpoint for header handshake (domain ownership proof)

**Key file: `middleware.js`**
```js
// Pseudocode
app.use(async (req, res, next) => {
  const paymentHeader = req.headers['x-402-payment'];
  if (!paymentHeader) {
    return res.status(402).json({
      error: "Payment Required",
      payTo: PROVIDER_WALLET,
      amount: "0.001", // USDC
      chain: "avalanche-fuji",
      contract: FACILITATOR_CONTRACT
    });
  }
  const valid = await verifyPayment(paymentHeader);
  if (!valid) return res.status(402).json({ error: "Invalid payment" });
  next();
});
```

---

### 2. `crowback-facilitator` — Smart Contract (Avalanche C-Chain)
**Stack:** Solidity + Hardhat, deployed on Fuji testnet

**Responsibilities:**
- Receive and verify x402 micropayments (USDC or AVAX)
- Emit `PaymentSettled(agent, provider, amount, requestId)` events
- Allow providers to withdraw earnings

**Key contract: `CrowbackFacilitator.sol`**
```solidity
// Pseudocode
contract CrowbackFacilitator {
    event PaymentSettled(address agent, address provider, uint256 amount, bytes32 requestId);

    function pay(address provider, bytes32 requestId) external payable {
        require(msg.value > 0, "No payment");
        payable(provider).transfer(msg.value);
        emit PaymentSettled(msg.sender, provider, msg.value, requestId);
    }
}
```

---

### 3. `crowback-registry` — The Graph Subgraph (Avalanche C-Chain)
**Stack:** The Graph (hosted or decentralized), GraphQL

**Responsibilities:**
- Index all `ProviderRegistered` events from the registry contract
- Store provider metadata: name, domain, avvy subname, category, tags, price-per-request
- Expose GraphQL API for agents to query verified providers

**Schema (`schema.graphql`):**
```graphql
type Provider @entity {
  id: ID!
  domain: String!
  avvySubname: String!
  wallet: String!
  category: String!
  tags: [String!]!
  pricePerRequest: BigInt!
  registeredAt: BigInt!
  totalEarned: BigInt!
}
```

**Example Agent Query:**
```graphql
{
  providers(where: { category: "news" }) {
    domain
    avvySubname
    wallet
    pricePerRequest
  }
}
```

---

### 4. `crowback-agent` — AI Agent Interface
**Stack:** Claude API (claude-sonnet) + Node.js

**Responsibilities:**
- Accept user query
- Query The Graph to find relevant verified providers
- Construct HTTP request with x402 payment header (signed via ERC-4337 wallet)
- Parse returned content
- Return synthesized answer to user

**Flow:**
```
User: "What's the latest on AI regulation?"
  → Agent queries subgraph for category: "news" OR tags: ["AI", "regulation"]
  → Gets provider list: [techblog.crowback.avax, ...]
  → Fires HTTP GET with x402 payment header to each provider
  → Collects responses
  → Claude synthesizes → returns rich answer
```

---

### 5. `crowback-identity` — Avvy Domain Subname Issuance
**Stack:** Avvy Domains SDK on Avalanche

**Responsibilities:**
- On provider registration, issue a `.avax` subname: `{domain}.crowback.avax`
- Link subname → provider wallet address on-chain
- Used by agents to verify provider authenticity

---

### 6. `crowback-wallet` — ERC-4337 Agent Wallet
**Stack:** ZeroDev or Biconomy SDK

**Responsibilities:**
- Passkey-based (Face ID / fingerprint) ephemeral wallet for users
- No seed phrases, no browser extensions
- Signs x402 payment headers automatically per request
- Funds wallet with USDC via Avalanche C-Chain

---

### 7. `crowback-dashboard` — Provider Analytics UI
**Stack:** React / Next.js + Tailwind CSS

**Pages:**
- `/onboard` — Provider registration flow (domain → verify → get subname)
- `/dashboard` — Earnings, request count, agent source breakdown
- `/discover` — Public directory of all verified Crowback providers

---

## 🔄 End-to-End Flow (Hackathon Demo Script)

```
Step 1: Provider Onboarding
  → Go to /onboard
  → Enter domain: "techblog.com"
  → Install middleware (npm install crowback-sdk)
  → Middleware returns header: X-Crowback-Verify: <wallet_address>
  → Crowback confirms → issues: techblog.crowback.avax
  → Writes to registry contract → indexed by The Graph

Step 2: Agent Discovery
  → User opens agent chat UI
  → Types: "Find me verified tech news sources"
  → Agent queries subgraph → returns list with avvy subnames

Step 3: Agent Payment & Content Access
  → User asks: "What's happening in AI regulation this week?"
  → Agent selects techblog.crowback.avax
  → Fires HTTP GET with x402 header (0.001 USDC signed payment)
  → Middleware verifies on Fuji testnet → returns article content
  → Claude synthesizes → user gets rich answer

Step 4: Provider Dashboard
  → Provider logs into /dashboard
  → Sees: 47 requests, 0.047 USDC earned, top agent: "claude-agent-0x1234"
```

---

## 🛠️ Tech Stack Summary

| Layer | Technology |
|---|---|
| Blockchain | Avalanche C-Chain (Fuji testnet) |
| Smart Contracts | Solidity + Hardhat |
| Payments | x402 protocol + USDC (Circle) |
| Identity | Avvy Domains SDK |
| Discovery | The Graph (Avalanche subgraph) |
| Agent Wallet | ERC-4337 via ZeroDev |
| AI Agent | Claude API (claude-sonnet-4-20250514) |
| Middleware SDK | Node.js / Express |
| Frontend | Next.js + Tailwind CSS |
| API Layer | GraphQL + REST |

---

## 📁 Monorepo Structure

```
crowback/
├── packages/
│   ├── middleware/          # crowback-middleware SDK (npm package)
│   ├── contracts/           # Solidity contracts + Hardhat config
│   ├── subgraph/            # The Graph schema + mappings
│   ├── agent/               # Claude-powered AI agent
│   ├── wallet/              # ERC-4337 wallet integration
│   └── identity/            # Avvy Domains integration
├── apps/
│   ├── web/                 # Next.js frontend (dashboard + discovery)
│   └── demo/                # Hackathon demo script + mock data
├── claude.md                # This file
└── README.md
```

---

## ✅ Hackathon MVP Checklist

### Must Have (Demo Day)
- [ ] `CrowbackFacilitator.sol` deployed on Fuji testnet
- [ ] Provider registry contract deployed + verified
- [ ] The Graph subgraph deployed on Avalanche C-Chain
- [ ] Middleware SDK: 402 check + payment verify (mock or real)
- [ ] AI agent: query subgraph → fire x402 request → synthesize answer
- [ ] `/onboard` page with header handshake demo
- [ ] `/dashboard` showing mock earnings + request stats
- [ ] At least 1 real provider registered end-to-end

### Nice to Have
- [ ] Avvy Domain subname issuance (live on testnet)
- [ ] ERC-4337 passkey wallet (ZeroDev)
- [ ] Real USDC payments via Circle on Fuji
- [ ] Provider analytics with real on-chain data

### Demo Wow Factor
- [ ] Live end-to-end: user query → agent pays → content returned → answer shown
- [ ] Show 402 rejection vs. paid access side-by-side
- [ ] On-chain explorer link showing real payment tx

---

## 🔑 Key Environment Variables

```env
# Avalanche
AVALANCHE_RPC=https://api.avax-test.network/ext/bc/C/rpc
FACILITATOR_CONTRACT=0x...
REGISTRY_CONTRACT=0x...
PRIVATE_KEY=0x...

# The Graph
SUBGRAPH_URL=https://api.thegraph.com/subgraphs/name/crowback/providers

# Avvy Domains
AVVY_NETWORK=testnet

# chatgpt
CHATGPT_KEYS=

# Circle (USDC)
CIRCLE_API_KEY=...
```

---

## 📌 Notes for Build

- **Start with mock payments** for the demo — get the UX flow right first, then wire real chain calls
- **The Graph can be mocked** with a local JSON file during early dev
- **Middleware SDK** is the most important deliverable — it's what providers install
- **Agent demo** is the most important UX moment — make it visually clear when payment happens
- Avalanche Fuji faucet: https://faucet.avax.network/
- x402 spec reference: https://x402.org

---

*Built for the Avalanche Hackathon · Crowback © 2025*