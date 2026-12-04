# BB84 (BB84) — due-diligence memo

- **Solana mint:** `BB843oCDKgqZyQXiGfF5RAHF1ZYsEBQx8oxGq5dPZqHq`
- **CoinGecko:** `bb84`
- **Generated:** 2026-12-04T12:30:38.406Z by the Long Tail Due-Diligence Agent
- **Resolution:** Address resolved directly; CoinGecko coin id "bb84" from GeckoTerminal token info.

## Risk verdict: Elevated risk (62/100)

Elevated risk (62/100). Main drivers: holder concentration (95/100), liquidity depth (80/100), market size (70/100). This score summarizes onchain and market structure only; it is not financial advice and says nothing about the project team or product.

> **CoinGecko public notice:** According to Rugcheck.xyz, the contract creator can make changes to the token contract such as contract metadata, disabling sells, changing fees, unrestrictive minting of more tokens, transferring tokens etc. Exercise caution.

## 1 · Identity & market

| Figure | Value | Source |
|---|---|---|
| Price | **$0.0002138** | CoinGecko API v3 · `market_data.current_price.usd` |
| Market cap | **$181.75K** | CoinGecko API v3 · `market_data.market_cap.usd` |
| 24h volume | **$65.70K** | CoinGecko API v3 · `market_data.total_volume.usd` |
| Fully diluted valuation | **$181.75K** | CoinGecko API v3 · `market_data.fully_diluted_valuation.usd` |
| CoinGecko market-cap rank | **#4,605** | CoinGecko API v3 · `market_data.market_cap_rank` |
| Circulating supply | **849,996,102** | CoinGecko API v3 · `market_data.circulating_supply` |
| Onchain supply (RPC) | **849,996,102** | Solana JSON-RPC (mainnet-beta) · `getAccountInfo mint account, supply field / 10^6 (slot 477374514)` |

Categories: Solana Ecosystem · Wallets

### Price history (30 days)

| Figure | Value | Source |
|---|---|---|
| 7-day price change | **+84.0%** | CoinGecko API v3 · `prices[] (computed from series endpoints)` |
| 30-day price change | **-59.7%** | CoinGecko API v3 · `prices[] (computed from series endpoints)` |
| 30-day range | **$0.00006199 – $0.0005305** | CoinGecko API v3 · `min/max of prices[]` |

## 2 · Liquidity

| Figure | Value | Source |
|---|---|---|
| Total pool reserves | **$39.60K** | GeckoTerminal API v2 (CoinGecko onchain) · `sum of data[].attributes.reserve_in_usd` |
| Largest pool share | **99.2%** | GeckoTerminal API v2 (CoinGecko onchain) · `max reserve_in_usd / total reserve_in_usd` |
| Oldest pool age | **27d** | GeckoTerminal API v2 (CoinGecko onchain) · `now − min(data[].attributes.pool_created_at)` |
| Pools found | **3** | GeckoTerminal API v2 (CoinGecko onchain) · `data[] length (page 1)` |

| Pool | DEX | Reserves | 24h volume | 24h change | Age |
|---|---|---|---|---|---|
| BB84 / SOL (`JDr2…HEry`) | raydium | $39.28K | $61.93K | +16.9% | 27d |
| BB84 / SOL (`Fga7…5BxA`) | meteora | $325.67 | $0.00 | 0.0% | 27d |
| BB84 / SOL (`GXPc…4qJR`) | meteora-damm-v2 | $0.339 | $0.00 | 0.0% | 27d |

## 3 · Holders & authorities

| Figure | Value | Source |
|---|---|---|
| Top-10 holder concentration | **72.3%** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.holders.distribution_percentage.top_10` |
| Holder count | **977** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.holders.count` |
| Holder distribution (top10 / 11–20 / 21–40 / rest) | **72.3% / 11.0% / 10.1% / 6.5%** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.holders.distribution_percentage` |
| Mint authority (Solana RPC) | **Renounced** | Solana JSON-RPC (mainnet-beta) · `getAccountInfo mint account bytes (0..36), slot 477374514` |
| Mint authority (GeckoTerminal) | **Renounced** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.mint_authority` |
| Freeze authority (Solana RPC) | **Renounced** | Solana JSON-RPC (mainnet-beta) · `getAccountInfo mint account bytes (46..82), slot 477374514` |
| Freeze authority (GeckoTerminal) | **Renounced** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.freeze_authority` |
| CoinGecko public notice | **Present — see memo** | CoinGecko API v3 · `public_notice` |
| GeckoTerminal GT score | **36.4/100** | GeckoTerminal API v2 (CoinGecko onchain) · `data.attributes.gt_score` |

## 4 · Risk factors

| Factor | Weight | Score | Reason |
|---|---|---|---|
| Holder concentration | 25% | 95/100 | Top-10 wallets hold 72.3% of supply across 977 holders. A handful of wallets can move or exit the market at will. |
| Mint authority | 15% | 5/100 | Mint authority is renounced on-chain — supply cannot be inflated by the creator. |
| Freeze authority | 10% | 5/100 | Freeze authority is renounced on-chain — holders cannot be frozen out. |
| Liquidity depth | 20% | 80/100 | Combined pool reserves are $39,602. Very thin: modest sells can crash the price and exits may be impossible at quoted prices. |
| Pool concentration | 5% | 70/100 | The largest pool holds 99.2% of total reserves — one pool removal would strand the market. |
| Pool age | 10% | 65/100 | The oldest pool is 27 days old. Brand-new pools carry the highest rug and abandonment risk. |
| Market size | 10% | 70/100 | Market cap is $181,752. Micro-cap: prices are easy to manipulate and coverage is minimal. |
| Security flags | 5% | 75/100 | Flags raised: CoinGecko carries a public security notice for this token; GeckoTerminal GT score is low (36.4/100). |

## 5 · Same-category comparables

Category: **Wallets** (`wallets`). BB84's market cap is **0.23% of** the peer median ($77.53M).

| Rank | Token | Price | Market cap | 24h |
|---|---|---|---|---|
| 81 | Kaspa (KAS) | $0.02447 | $681.30M | +2.5% |
| 89 | Beldex (BDX) | $0.07430 | $584.89M | +12.2% |
| 166 | Backpack (BP) | $0.6917 | $172.91M | -0.2% |
| 215 | Trust Wallet (TWT) | $0.2728 | $113.64M | -0.9% |
| 275 | SafePal (SFP) | $0.1551 | $77.53M | +3.2% |
| 320 | NUMA-X (CRX) | $0.06519 | $65.19M | -4.9% |
| 336 | Safe (SAFE) | $0.07611 | $60.76M | +3.1% |
| 415 | UnityWallet Token (UNT) | $0.06618 | $43.57M | +3.5% |
| 475 | EXOD (EXOD) | $3.48 | $36.37M | +0.1% |
| 486 | NOXO (NOXO) | $0.2128 | $35.47M | -11.5% |
| 4605 | BB84 (BB84) ← this token | $0.0002138 | $181.75K | +14.4% |

Source: CoinGecko API v3 · `coins/markets?category=wallets`

## Sources

| API | Endpoint | Used for | Fetched |
|---|---|---|---|
| GeckoTerminal API v2 (CoinGecko onchain) | `https://api.geckoterminal.com/api/v2/networks/solana/tokens/BB843oCDKgqZyQXiGfF5RAHF1ZYsEBQx8oxGq5dPZqHq/info` | Holder distribution, authorities, GT score, token identity | 2026-12-04T12:30:35.849Z |
| GeckoTerminal API v2 (CoinGecko onchain) | `https://api.geckoterminal.com/api/v2/networks/solana/tokens/BB843oCDKgqZyQXiGfF5RAHF1ZYsEBQx8oxGq5dPZqHq/pools?page=1` | Pools, reserves, pool ages, volumes | 2026-12-04T12:30:36.309Z |
| Solana JSON-RPC (mainnet-beta) | `https://api.mainnet-beta.solana.com (getAccountInfo BB843oCDKgqZyQXiGfF5RAHF1ZYsEBQx8oxGq5dPZqHq)` | Mint/freeze authority verified directly from Solana chain state | 2026-12-04T12:30:36.841Z |
| CoinGecko API v3 | `https://api.coingecko.com/api/v3/coins/bb84?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false` | Identity, categories, market data, public notices | 2026-12-04T12:30:37.476Z |
| CoinGecko API v3 | `https://api.coingecko.com/api/v3/coins/bb84/market_chart?vs_currency=usd&days=30` | 30-day price history | 2026-12-04T12:30:37.718Z |
| CoinGecko API v3 | `https://api.coingecko.com/api/v3/coins/categories/list` | Category name → id mapping for comparables | 2026-12-04T12:30:37.968Z |
| CoinGecko API v3 | `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=wallets&order=market_cap_desc&per_page=10&page=1&price_change_percentage=24h,7d` | Top "Wallets" peers by market cap | 2026-12-04T12:30:38.406Z |

---

Market and onchain data provided by [CoinGecko](https://www.coingecko.com) (CoinGecko API v3 and GeckoTerminal). Authority checks verified directly against Solana mainnet via JSON-RPC `getAccountInfo` (read-only). This memo is an automated summary of public market and onchain structure — not financial advice.
