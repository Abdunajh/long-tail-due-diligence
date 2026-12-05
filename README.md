# Long Tail Due-Diligence Agent

**A token due-diligence agent for Solana's long tail.** Give it a ticker or a
mint address; it writes a short due-diligence memo in which **every figure
links to the exact CoinGecko / GeckoTerminal / Solana RPC field it came
from** — no invented numbers, and missing data is labeled as missing instead
of papered over.

Built for the CoinGecko **Long Tail: AI Agents** hackathon (Superteam Earn).

![BB84 memo — verdict and cited figures](docs/screenshots/bb84-verdict.png)

## What it does

Three modes, one data pipeline:

- **`analyze <ticker|address>`** — a full due-diligence memo (HTML + Markdown):
  identity & market, 30-day price history, pool liquidity, holder
  concentration, mint/freeze authority verified **directly from Solana chain
  state**, security flags (including CoinGecko public notices), a structured
  0–100 risk score with a cited reason per factor, and same-category
  comparables.
- **`watch add/list/scan`** — monitoring. Each scan snapshots a token's
  metrics; material changes (liquidity drop ≥20%, top-10 concentration up
  ≥5pp, price move ≥30%, authority change, risk-band change) produce an
  update memo with before/after figures.
- **`scout`** — autonomous discovery. Scans GeckoTerminal's trending Solana
  pools and risk-ranks the tokens, so the agent surfaces what needs a closer
  look without being asked.

It also analyzes tokens **CoinGecko has not listed yet** — the actual long
tail. Unlisted tokens get a full onchain memo (holders, authorities,
liquidity, risk score) with CoinGecko-only sections explicitly marked
unavailable.

## Quickstart (under 5 minutes)

Requirements: Node.js ≥ 20. There are **no dependencies to install** and no
API key is required (public endpoints are used by default).

```bash
git clone https://github.com/abdunajh/long-tail-due-diligence
cd long-tail-due-diligence

# Full memo for a token by mint address (BB84 — our risk-flag example)
node src/cli.js analyze BB843oCDKgqZyQXiGfF5RAHF1ZYsEBQx8oxGq5dPZqHq

# …or by ticker
node src/cli.js analyze BONK

# Open the report
open out/bb84-memo.html        # macOS; use xdg-open on Linux

# Autonomous scout of trending Solana pools
node src/cli.js scout

# Watchlist monitoring
node src/cli.js watch add BONK
node src/cli.js watch scan
```

Optional: copy `.env.example` to `.env` and add a CoinGecko API key
(`COINGECKO_API_KEY`) to raise rate limits — the agent switches to the pro
API base automatically. Tests: `npm test`.

Example verdict (BB84, generated 2026-12-04):

> **Elevated risk (62/100).** Main drivers: holder concentration (95/100),
> liquidity depth (80/100), market size (70/100). Top-10 wallets hold 72.3%
> of supply across 977 holders; combined pool reserves are $39,261; CoinGecko
> carries a public security notice for this token. Mint and freeze authority
> are renounced on-chain.

Pre-generated example memos live in [`examples/`](examples/): BB84 (risk-flag
example), BONK (large memecoin — the memo surfaces CoinGecko's notice about
the BonkDAO treasury drain), and JUP (established DeFi, with DEX-category
comparables).

## Screenshots

![BB84 risk factors — per-factor scores with cited reasons](docs/screenshots/bb84-risk-factors.png)

![BONK memo — Moderate verdict with security flags surfaced](docs/screenshots/bonk-verdict.png)

![JUP memo — same-category comparables with peer-median context](docs/screenshots/jup-comparables.png)

## How CoinGecko API is used

CoinGecko data drives the product — market identity, price history, category
comparables, and (via GeckoTerminal, CoinGecko's onchain API) pools, holders
and GT scores:

| Endpoint | Used for |
|---|---|
| `GET /search?query=` | Resolve a ticker to a coin |
| `GET /coins/{id}` | Identity, categories, Solana platform address, market data, `public_notice` security flags |
| `GET /coins/{id}/market_chart` | 30-day price history (7d/30d change, range, sparkline) |
| `GET /coins/categories/list` | Map category names to ids |
| `GET /coins/markets?category=` | Same-category comparables + peer-median comparison |
| GeckoTerminal `GET /networks/solana/tokens/{address}/info` | Holder distribution, mint/freeze authority, GT score, developer holding, CoinGecko coin id |
| GeckoTerminal `GET /networks/solana/tokens/{address}/pools` | Pool reserves, volumes, ages, DEX |
| GeckoTerminal `GET /networks/solana/trending_pools` | Scout mode discovery |

Every figure in a memo names its endpoint and JSON field, and each memo ends
with a Sources appendix listing every call and when it was fetched. Requests
are throttled per host and retried with backoff on HTTP 429/5xx. Data is
attributed to CoinGecko in every report ("Data provided by CoinGecko",
linking to coingecko.com), per the CoinGecko attribution guide.

## How Solana is used

Two layers, both read-only (the agent never sends a transaction):

1. **Onchain market structure** via GeckoTerminal's `solana` network: pools
   and reserves per DEX, holder distribution, token authorities.
2. **Direct chain-state verification** via Solana JSON-RPC `getAccountInfo`:
   the agent fetches the mint account and parses its 82-byte SPL layout
   itself — mint-authority and freeze-authority COption tags and pubkeys,
   supply, decimals — citing the slot it read. GeckoTerminal's authority
   fields are cross-checked against chain state; any disagreement is flagged
   in the memo and the RPC (chain truth) wins. In the BB84 example, the
   RPC-read supply matches CoinGecko's circulating supply to the token.

## Risk methodology

Eight factors, each scored 0–100 (higher = riskier) from cited figures only,
combined as a weighted mean. Weights renormalize over factors that have data,
and the memo states the total weight used.

| Factor | Weight | What drives it |
|---|---|---|
| Holder concentration | 25% | Top-10 share of supply |
| Liquidity depth | 20% | Combined pool reserves |
| Mint authority | 15% | Active (90) vs renounced (5), RPC-verified |
| Freeze authority | 10% | Active (85) vs renounced (5), RPC-verified |
| Pool age | 10% | Age of the oldest pool |
| Market size | 10% | Market cap |
| Pool concentration | 5% | Largest pool's share of reserves |
| Security flags | 5% | CoinGecko public notice, honeypot signal, GT score, developer holding |

Bands: <25 Lower · 25–45 Moderate · 45–65 Elevated · 65–85 High · >85 Severe.

Calibration note: holder-concentration bands are set against observed Solana
tokens — even BONK (1M+ holders) shows ~41% top-10 concentration because
exchange wallets aggregate many users, so 30–50% scores as moderate rather
than alarming, while >70% (BB84: 72.3%) scores 95.

## Built during the hackathon

This codebase was written fresh for the Long Tail hackathon — built on
4 December 2026, inside the hackathon window (1–15 December 2026).
It is a new project, not a resubmission: the data pipeline, risk engine,
report renderers, watchlist and scout were all built during the hackathon
window. Prior experience with token-ranking dashboards informed the design
(cited figures, stated methodology, per-factor reasons) but no earlier code
was reused.

## Limitations (stated plainly)

- Public CoinGecko/GeckoTerminal endpoints are rate-limited; the agent
  throttles and backs off, and an Analyst key (`.env`) raises limits to
  500 RPM. Watchlist scans of many tokens are paced accordingly.
- Holder concentration counts exchange and program wallets as single holders;
  the memo's bands account for this, but it remains an approximation.
- The RPC mint parser reads the base SPL mint layout (identical base state
  for Token-2022). Token-2022 extensions such as transfer hooks are not yet
  inspected.
- The risk score summarizes market and onchain structure only. It is not
  financial advice and says nothing about a project's team or product.

## Repository layout

```
src/
  cli.js            analyze / watch / scout commands
  analyze.js        builds the cited memo model
  risk.js           risk factors, weights, bands, verdict text
  resolve.js        ticker/address → token identity
  coingecko.js      CoinGecko API v3 client
  geckoterminal.js  GeckoTerminal (onchain) client
  solanaRpc.js      Solana RPC mint-state parser (+ base58)
  renderHtml.js     self-contained HTML report
  renderMd.js       Markdown memo
  watchlist.js      snapshots, material-change diffs, update memos
  http.js           throttled fetch with retry/backoff + source stamps
examples/           pre-generated memos (BB84, BONK, JUP)
docs/screenshots/   report screenshots
test/               unit tests (mint parsing, scoring, diff thresholds)
```

Data provided by [CoinGecko](https://www.coingecko.com). MIT license.
