# Crypto Intelligence — Long-Tail Solana & AI Risk Sentinel

> **One-line Pitch:** Don't just track coin prices—understand every long-tail SPL token in your Solana wallet, detect hidden pool liquidity and concentration risks, and generate data-grounded AI briefings and shareable insight cards.

**Track:** Analytics, Data & Media with CoinGecko Data (`Long Tail: a CoinGecko API Hackathon on Solana`)

- **Live Demo:** `<ADD_YOUR_VERCEL_URL_HERE>`
- **Demo Video (<= 3 min):** `<ADD_YOUR_YOUTUBE_OR_LOOM_URL_HERE>`

---

## Key Features

1. **Long-Tail Solana On-chain Discovery**
   - Scans native `SOL` plus all `SPL Token` and `Token-2022` accounts in any Solana wallet.
   - Prices niche/long-tail tokens that lack CEX listings using CoinGecko Onchain DEX Pools & Multi-Token endpoints, displaying pool liquidity, 24h volume, and pool count.
2. **Insight & Risk Sentinel Engine**
   - **Liquidity Risk:** Compares your position value against actual DEX pool liquidity (`Position / Pool %`) to flag thin liquidity and potential price impact.
   - **Concentration Risk:** Quantifies portfolio drawdown impact if a dominant asset drops 20%.
   - **Sector Deviation:** Categorizes holdings (`Layer 1`, `Stablecoin`, `DeFi`, `Meme Coin`, `AI Token`, `DePIN / RWA`, `Long-Tail`) and alerts on high-volatility bias.
   - **Data-Grounded AI Briefing & Q&A:** Backend computes all metrics into a strict JSON payload before calling the LLM (`gemini` or `omniroute`), preventing hallucinated numbers.
3. **Media & Shareable Outputs**
   - **Shareable Insight Card (.PNG):** 1-click PNG export via `html-to-image` with Risk Score and CoinGecko attribution.
   - **X Thread Generator:** Auto-drafts a 4-tweet analysis thread grounded in real portfolio data.
   - **Embeddable Chart (`/embed/solana/[id]`):** Minimalist iframe-ready widget for newsletters, blogs, and research notes.

---

## How CoinGecko API is Used

All CoinGecko requests are proxied and cached (with TTL) on the NestJS backend (`apps/api/src/coingecko/coingecko.service.ts`) so API keys are never exposed to the browser:

- `GET /ping` — Health check verifying CoinGecko Analyst/Pro API connectivity.
- `GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` — Batch pricing, 24h volume, and top DEX pool liquidity for all SPL tokens in a wallet (including long-tail tokens).
- `GET /onchain/networks/solana/tokens/{address}/pools` — Detailed pool list (Raydium, Orca, Meteora, etc.) for the Token & Pool Inspector drawer.
- `GET /onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` — 30-day OHLCV candlestick history for long-tail Solana pools.
- `GET /onchain/networks/solana/trending_pools` — Live trending Solana DEX pools in the **Long-Tail Explorer** tab.
- `GET /coins/{id}/market_chart` — Normalized return, max drawdown, and benchmark comparison across major & Solana ecosystem assets.

---

## How Solana is Used

- **Wallet Integration:** `@solana/wallet-adapter-react` (Phantom, Solflare) + instant address paste & 1-click **Demo Wallet** mode.
- **On-chain Account Scanning:** `@solana/web3.js` (`getBalance` and `getParsedTokenAccountsByOwner` across both `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA` and `TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) to discover every non-zero token balance in real time.

---

## Tech Stack

- **Frontend (`apps/web`):** Next.js 15, React 18, TypeScript, Tailwind CSS, TradingView Lightweight Charts v5, `html-to-image`, `@solana/wallet-adapter-react`
- **Backend (`apps/api`):** NestJS 11, TypeScript, `@solana/web3.js`, `@nestjs/throttler`
- **AI Providers:** Multi-provider adapter supporting `AI_PROVIDER=gemini` or `AI_PROVIDER=omniroute` (with deterministic rule-based fallback)

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js `>= 20` and `npm >= 10`
- A CoinGecko API key (Analyst/Pro or Demo)

### 2. Clone & Install
```bash
git clone <YOUR_PUBLIC_REPO_URL>
cd superteam
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` at the repository root and fill in your keys:
```bash
cp .env.example .env
```
Required/Supported variables in `.env`:
- `COINGECKO_API_KEY` — Your CoinGecko Analyst/Pro API key (`COINGECKO_API_TIER=pro`)
- `SOLANA_RPC_URL` — Solana Mainnet RPC URL (default `https://api.mainnet-beta.solana.com`)
- `AI_PROVIDER` — `gemini` or `omniroute`
- `GEMINI_API_KEY` / `GEMINI_MODEL` (when `AI_PROVIDER=gemini`)
- `OMNIROUTE_URL` / `OMNIROUTE_API_KEY` / `OMNIROUTE_MODEL` (when `AI_PROVIDER=omniroute`)

### 4. Run Development Servers
```bash
npm run dev
```
- **Web Dashboard:** `http://localhost:3000`
- **NestJS API & Health Check:** `http://localhost:4000/api/health`

### 5. Production Build
```bash
npm run build
```

---

## Screenshots

> Add 2–4 screenshots or GIFs of the live Dashboard, Token Pool Drawer, AI Briefing, and Shareable Insight Card here before submission.

---

## Attribution

Data powered by [CoinGecko API](https://www.coingecko.com/en/api).
