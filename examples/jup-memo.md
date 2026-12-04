# Jupiter (JUP) — due-diligence memo

- **Solana mint:** `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`
- **CoinGecko:** `jupiter-exchange-solana`
- **Generated:** 2026-12-04T12:28:02.813Z by the Long Tail Due-Diligence Agent
- **Resolution:** Ticker "JUP" matched CoinGecko coin "jupiter-exchange-solana" (rank 76); Solana mint taken from its platforms.solana field.

## Risk verdict: Moderate risk (30/100)

Moderate risk (30/100). Main drivers: holder concentration (80/100), liquidity depth (25/100), market size (12/100). This score summarizes onchain and market structure only; it is not financial advice and says nothing about the project team or product.

## 1 · Identity & market

| Figure | Value | Source |
|---|---|---|
| Price | **$0.2304** | CoinGecko API v3 · `market_data.current_price.usd` |
| Market cap | **$764.89M** | CoinGecko API v3 · `market_data.market_cap.usd` |
| 24h volume | **$65.04M** | CoinGecko API v3 · `market_data.total_volume.usd` |
| Fully diluted valuation | **$1.58B** | CoinGecko API v3 · `market_data.fully_diluted_valuation.usd` |
| CoinGecko market-cap rank | **#76** | CoinGecko API v3 · `market_data.market_cap_rank` |
| Circulating supply | **3,319,369,204** | CoinGecko API v3 · `market_data.circulating_supply` |
| Onchain supply (RPC) | **6,861,485,400** | Solana JSON-RPC (mainnet-beta) · `getAccountInfo mint account, supply field / 10^6 (slot 477373791)` |

Categories: Decentralized Exchange (DEX) · Exchange-based Tokens · Decentralized Finance (DeFi) · Perpetuals · Solana Ecosystem · Launchpad · GMCI DeFi Index · Dex Aggregator · GMCI Index · Made in USA · Unichain Ecosystem

### Price history (30 days)

| Figure | Value | Source |
|---|---|---|
| 7-day price change | **-9.1%** | CoinGecko API v3 · `prices[] (computed from series endpoints)` |
| 30-day price change | **-8.0%** | CoinGecko API v3 · `prices[] (computed from series endpoints)` |
| 30-day range | **$0.2084 – $0.2701** | CoinGecko API v3 · `min/max of prices[]` |

## 2 · Liquidity

| Figure | Value | Source |
|---|---|---|
| Total pool reserves | **$3.48M** | GeckoTerminal API v2 (CoinGecko onchain) · `sum of data[].attributes.reserve_in_usd` |
| Largest pool share | **45.3%** | GeckoTerminal API v2 (CoinGecko onchain) · `max reserve_in_usd / total reserve_in_usd` |
| Oldest pool age | **2.8y** | GeckoTerminal API v2 (CoinGecko onchain) · `now − min(data[].attributes.pool_created_at)` |
| Pools found | **20** | GeckoTerminal API v2 (CoinGecko onchain) · `data[] length (page 1)` |

| Pool | DEX | Reserves | 24h volume | 24h change | Age |
|---|---|---|---|---|---|
| JUP / SOL (`C8Gr…NNwg`) | meteora | $1.57M | $2.46M | +8.8% | 2.7y |
| JUP / SOL (`C1Mg…W8Wz`) | orca | $458.28K | $2.07M | +9.2% | 7.1mo |
| JUP / JitoSOL (`2QrW…SxBL`) | meteora | $335.96K | $131.36K | +7.1% | 2.7y |
| JUP / USDC (`Hfgj…RHhL`) | meteora | $196.01K | $499.33K | +8.9% | 2.5y |
| JUP / SOL (`HdsF…NprU`) | meteora | $184.13K | $129.53K | +8.6% | 2.6y |
| JUP / bSOL (`6cDt…zJ7U`) | meteora | $178.12K | $52.23K | +2.3% | 2.7y |
| MET / JUP (`3xNG…ZnEe`) | meteora | $106.11K | $16.95K | +7.8% | 1.1y |
| JUP / USDC (`AUgb…uDbL`) | meteora | $86.53K | $4.66K | +8.0% | 2.7y |
| JUP / USDC (`Et6H…5iZW`) | zerofi | $68.06K | $1.52M | +9.5% | 5.6mo |
| SHACK / JUP (`BEsA…dKcA`) | meteora-damm-v2 | $52.24K | $2.14K | +9.4% | 1.4y |
| JUP / USDC (`4Ui9…3szP`) | orca | $50.61K | $365.03K | +9.0% | 7.1mo |
| JUP / SOL 0.05% (`EZVk…1qYw`) | raydium-clmm | $38.73K | $86.07K | +9.0% | 2.8y |
| JUPCAT / JUP (`BdFK…ZEdt`) | raydium | $30.71K | $6.21K | +7.8% | 2.9mo |
| MET / JUP (`EoFt…TJ6b`) | meteora | $26.27K | $29.35K | +8.8% | 1.1y |
| JUP / USDC (`HHMc…PGe1`) | meteora | $22.73K | $2.52K | +8.3% | 2.7y |
| JUP / SOL (`Eio6…SFjf`) | meteora | $17.53K | $123.29K | +8.8% | 7.1mo |
| JUP / USDC (`BhQE…EF61`) | meteora | $15.66K | $31.75K | +9.2% | 2.5y |
| JUP / RAY 0.25% (`9ZpF…n1KN`) | raydium-clmm | $14.78K | $14.03K | +8.0% | 2.8y |
| JUP / SOL (`7qt1…5kga`) | meteora | $10.75K | $30.69K | +9.4% | 7.1mo |
| USDC / JUP (`6sT1…Fu73`) | meteora | $8.47K | $21.79K | +9.8% | 2.4y |

## 3 · Holders & authorities

| Figure | Value | Source |
|---|---|---|
| Top-10 holder concentration | **64.6%** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.holders.distribution_percentage.top_10` |
| Holder count | **825,204** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.holders.count` |
| Holder distribution (top10 / 11–20 / 21–40 / rest) | **64.6% / 6.4% / 5.7% / 23.3%** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.holders.distribution_percentage` |
| Mint authority (Solana RPC) | **Renounced** | Solana JSON-RPC (mainnet-beta) · `getAccountInfo mint account bytes (0..36), slot 477373791` |
| Mint authority (GeckoTerminal) | **Renounced** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.mint_authority` |
| Freeze authority (Solana RPC) | **Renounced** | Solana JSON-RPC (mainnet-beta) · `getAccountInfo mint account bytes (46..82), slot 477373791` |
| Freeze authority (GeckoTerminal) | **Renounced** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.freeze_authority` |
| GeckoTerminal GT score | **89.6/100** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.gt_score` |
| Developer holding | **0.00%** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.developer_holding_percentage` |

## 4 · Risk factors

| Factor | Weight | Score | Reason |
|---|---|---|---|
| Holder concentration | 25% | 80/100 | Top-10 wallets hold 64.6% of supply across 825,204 holders. A handful of wallets can move or exit the market at will. |
| Mint authority | 15% | 5/100 | Mint authority is renounced on-chain — supply cannot be inflated by the creator. |
| Freeze authority | 10% | 5/100 | Freeze authority is renounced on-chain — holders cannot be frozen out. |
| Liquidity depth | 20% | 25/100 | Combined pool reserves are $3,475,686. Deep enough that ordinary trading should not distort the price. |
| Pool concentration | 5% | 20/100 | The largest pool holds 45.3% of total reserves. |
| Pool age | 10% | 10/100 | The oldest pool is 1030 days old. The market has survived long enough to be more than a launch-day artifact. |
| Market size | 10% | 12/100 | Market cap is $764,889,598. Sizeable enough to attract ongoing market attention. |
| Security flags | 5% | 15/100 | No security flags raised by CoinGecko or GeckoTerminal. |

## 5 · Same-category comparables

Category: **Decentralized Exchange (DEX)** (`decentralized-exchange`). JUP's market cap is **1.24×** the peer median ($615.20M).

| Rank | Token | Price | Market cap | 24h |
|---|---|---|---|---|
| 11 | Hyperliquid (HYPE) | $64.07 | $15.22B | +10.5% |
| 30 | Uniswap (UNI) | $4.3 | $2.61B | -0.5% |
| 64 | Aster (ASTER) | $0.4037 | $1.04B | +4.5% |
| 70 | Pump.fun (PUMP) | $0.002609 | $916.04M | +2.2% |
| 77 | Jupiter (JUP) ← this token | $0.2293 | $761.24M | +9.1% |
| 85 | Lighter (LIT) | $2.46 | $615.20M | +5.0% |
| 97 | PancakeSwap (CAKE) | $1.42 | $450.05M | +0.8% |
| 110 | Falcon Finance (FF) | $0.09280 | $347.93M | +6.9% |
| 112 | Raydium (RAY) | $1.27 | $341.94M | +4.5% |
| 120 | Aero (AERO) | $0.3582 | $284.47M | +2.4% |

Source: CoinGecko API v3 · `coins/markets?category=decentralized-exchange`

## Sources

| API | Endpoint | Used for | Fetched |
|---|---|---|---|
| GeckoTerminal API v2 (CoinGecko onchain) | `https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info` | Holder distribution, authorities, GT score, token identity | 2026-12-04T12:28:00.074Z |
| GeckoTerminal API v2 (CoinGecko onchain) | `https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?page=1` | Pools, reserves, pool ages, volumes | 2026-12-04T12:28:00.449Z |
| Solana JSON-RPC (mainnet-beta) | `https://api.mainnet-beta.solana.com (getAccountInfo JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)` | Mint/freeze authority verified directly from Solana chain state | 2026-12-04T12:28:01.335Z |
| CoinGecko API v3 | `https://api.coingecko.com/api/v3/coins/jupiter-exchange-solana?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false` | Identity, categories, market data, public notices | 2026-12-04T12:28:01.417Z |
| CoinGecko API v3 | `https://api.coingecko.com/api/v3/coins/jupiter-exchange-solana/market_chart?vs_currency=usd&days=30` | 30-day price history | 2026-12-04T12:28:02.007Z |
| CoinGecko API v3 | `https://api.coingecko.com/api/v3/coins/categories/list` | Category name → id mapping for comparables | 2026-12-04T12:28:02.167Z |
| CoinGecko API v3 | `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=decentralized-exchange&order=market_cap_desc&per_page=10&page=1&price_change_percentage=24h,7d` | Top "Decentralized Exchange (DEX)" peers by market cap | 2026-12-04T12:28:02.812Z |

---

Market and onchain data provided by [CoinGecko](https://www.coingecko.com) (CoinGecko API v3 and GeckoTerminal). Authority checks verified directly against Solana mainnet via JSON-RPC `getAccountInfo` (read-only). This memo is an automated summary of public market and onchain structure — not financial advice.
