# Demo video shot list — Long Tail Due-Diligence Agent (≤3:00)

Format: screen recording, terminal + browser side by side (or cut between).
Voiceover or captions in English. Every number shown on screen is live data —
record in one take per segment so figures stay consistent within a segment.

## 0:00–0:20 — The problem & the promise

- **Visual:** title card: "Long Tail Due-Diligence Agent — every number cited."
- **Say:** "Solana launches thousands of long-tail tokens. Most have no
  coverage, thin liquidity, and a handful of wallets holding most of the
  supply. This agent writes a due-diligence memo for any of them — and every
  figure links to the CoinGecko or Solana source it came from."

## 0:20–0:50 — Scout: the agent finds trouble on its own

- **Visual:** terminal: `node src/cli.js scout`
- **Say:** "Scout mode scans trending Solana pools and risk-ranks the tokens.
  BB84 tops the list — trending, but flagged for holder concentration,
  liquidity, pool age, and security."
- **Show:** the ranked table; pause on the BB84 row.

## 0:50–1:40 — Analyze BB84: the full cited memo

- **Visual:** terminal: `node src/cli.js analyze BB843oCDKgqZyQXiGfF5RAHF1ZYsEBQx8oxGq5dPZqHq`,
  then open `out/bb84-memo.html`.
- **Walk the report top to bottom:**
  1. Verdict badge: Elevated risk 62/100 with the three main drivers.
  2. CoinGecko public notice (Rugcheck warning) — surfaced automatically.
  3. Figure cards — zoom on one source line, e.g. `market_data.current_price.usd`,
     then the onchain-supply card citing the Solana RPC slot.
  4. Holder distribution bar: top-10 = 72.3%.
  5. Risk-factor table: each score with its cited reason.
  6. Sources appendix: every API call, endpoint and timestamp.
- **Say:** "No invented numbers. If a source fails, the memo says so instead
  of hiding the gap."

## 1:40–2:10 — Contrast: size is not safety

- **Visual:** `node src/cli.js analyze BONK` → open memo; then JUP comparables section.
- **Say:** "BONK scores Moderate — but the memo still surfaces CoinGecko's
  notice about the BonkDAO treasury drain. And for JUP, same-category
  comparables put its market cap at 1.24× the DEX peer median."

## 2:10–2:40 — Watchlist: monitoring, not one-off reports

- **Visual:** `node src/cli.js watch add BB84` → `node src/cli.js watch scan`.
- **Say:** "Watch mode snapshots each token and re-scans on demand. Material
  changes — liquidity down 20%, concentration up, an authority switching
  back on — produce an update memo with before/after figures."

## 2:40–3:00 — How it works & run it yourself

- **Visual:** README "How CoinGecko API is used" + "How Solana is used" tables.
- **Say:** "CoinGecko drives the market data and comparables; GeckoTerminal
  supplies pools and holders; mint and freeze authority are verified directly
  from Solana chain state via RPC — read-only, no transactions. Zero
  dependencies: clone it and run your first memo in under five minutes."
- **End card:** repo URL + "Data provided by CoinGecko".

## Recording notes

- Pre-warm: run each command once before recording so rate-limit pacing
  doesn't stall a take; record segments in order.
- Keep the BB84 mint address in a text file for paste accuracy.
- If live figures drift between takes (they will — markets move), that's
  fine; don't mix takes within one segment.
- Export 1080p, captions burned in, total ≤ 3:00.
