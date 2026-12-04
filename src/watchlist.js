// Watchlist: periodic re-scans of watched tokens. A scan compares fresh
// metrics with the previous snapshot; material changes produce an update
// memo (before/after figures, each cited).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { analyzeToken } from './analyze.js';

const STORE_PATH = process.env.WATCHLIST_PATH || 'data/watchlist.json';

// Material-change thresholds (documented in the README).
export const THRESHOLDS = {
  liquidityDropPct: -20, // total reserves fall 20%+
  concentrationRisePp: 5, // top-10 share rises 5+ percentage points
  priceMovePct: 30, // price moves 30%+ either way since last scan
  holderDropPct: -10, // holder count falls 10%+
};

function loadStore() {
  if (!existsSync(STORE_PATH)) return { tokens: {} };
  try {
    return JSON.parse(readFileSync(STORE_PATH, 'utf8'));
  } catch {
    return { tokens: {} };
  }
}

function saveStore(store) {
  mkdirSync(dirname(STORE_PATH), { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
}

export function watchAdd(input) {
  const store = loadStore();
  store.tokens[input] = store.tokens[input] ?? { addedAt: new Date().toISOString(), snapshots: [] };
  saveStore(store);
  return store;
}

export function watchList() {
  return loadStore();
}

export function diffSnapshots(prev, next) {
  const changes = [];
  const pctChange = (a, b) => (a && b !== null && a !== 0 ? ((b - a) / a) * 100 : null);

  const liq = pctChange(prev.totalReserveUsd, next.totalReserveUsd);
  if (liq !== null && liq <= THRESHOLDS.liquidityDropPct) {
    changes.push({ kind: 'liquidity-drop', label: 'Liquidity dropped', before: prev.totalReserveUsd, after: next.totalReserveUsd, delta: `${liq.toFixed(1)}%` });
  }
  if (prev.top10Pct !== null && next.top10Pct !== null && next.top10Pct - prev.top10Pct >= THRESHOLDS.concentrationRisePp) {
    changes.push({ kind: 'concentration-rise', label: 'Holder concentration rose', before: prev.top10Pct, after: next.top10Pct, delta: `+${(next.top10Pct - prev.top10Pct).toFixed(1)}pp` });
  }
  const price = pctChange(prev.priceUsd, next.priceUsd);
  if (price !== null && Math.abs(price) >= THRESHOLDS.priceMovePct) {
    changes.push({ kind: 'price-move', label: 'Price moved sharply', before: prev.priceUsd, after: next.priceUsd, delta: `${price.toFixed(1)}%` });
  }
  const holders = pctChange(prev.holdersCount, next.holdersCount);
  if (holders !== null && holders <= THRESHOLDS.holderDropPct) {
    changes.push({ kind: 'holder-drop', label: 'Holder count fell', before: prev.holdersCount, after: next.holdersCount, delta: `${holders.toFixed(1)}%` });
  }
  if (prev.mintAuthorityActive !== next.mintAuthorityActive && next.mintAuthorityActive !== null) {
    changes.push({ kind: 'mint-authority', label: 'Mint authority changed', before: prev.mintAuthorityActive, after: next.mintAuthorityActive, delta: next.mintAuthorityActive ? 'became active' : 'renounced' });
  }
  if (prev.freezeAuthorityActive !== next.freezeAuthorityActive && next.freezeAuthorityActive !== null) {
    changes.push({ kind: 'freeze-authority', label: 'Freeze authority changed', before: prev.freezeAuthorityActive, after: next.freezeAuthorityActive, delta: next.freezeAuthorityActive ? 'became active' : 'renounced' });
  }
  if (prev.riskBand !== next.riskBand) {
    changes.push({ kind: 'risk-band', label: 'Risk band changed', before: `${prev.riskBand} (${prev.riskScore})`, after: `${next.riskBand} (${next.riskScore})`, delta: `${next.riskScore - prev.riskScore > 0 ? '+' : ''}${next.riskScore - prev.riskScore} pts` });
  }
  return changes;
}

/**
 * Scan every watched token. Returns [{ input, memo, changes, isFirstScan }].
 * Snapshots are appended to the store either way.
 */
export async function watchScan() {
  const store = loadStore();
  const results = [];
  for (const input of Object.keys(store.tokens)) {
    const memo = await analyzeToken(input);
    const entry = store.tokens[input];
    const prev = entry.snapshots[entry.snapshots.length - 1] ?? null;
    const snapshot = { at: memo.generatedAt, ...memo.metrics };
    const changes = prev ? diffSnapshots(prev, snapshot) : [];
    entry.snapshots.push(snapshot);
    entry.lastSymbol = memo.token.symbol;
    entry.lastName = memo.token.name;
    results.push({ input, memo, changes, isFirstScan: !prev });
  }
  saveStore(store);
  return results;
}

export function renderUpdateMd(result) {
  const { memo, changes } = result;
  const lines = [
    `# Watchlist update — ${memo.token.name} (${memo.token.symbol})`,
    '',
    `Scan at ${memo.generatedAt}. Current risk: **${memo.risk.band} (${memo.risk.score}/100)**.`,
    '',
  ];
  if (!changes.length) {
    lines.push('No material changes since the previous scan.');
  } else {
    lines.push('## Material changes');
    lines.push('');
    lines.push('| Change | Before | After | Delta |');
    lines.push('|---|---|---|---|');
    for (const c of changes) {
      lines.push(`| ${c.label} | ${c.before} | ${c.after} | ${c.delta} |`);
    }
  }
  lines.push('');
  lines.push('Full current memo follows in the companion HTML/Markdown files from this scan.');
  lines.push('');
  lines.push('Data provided by [CoinGecko](https://www.coingecko.com) (CoinGecko API v3 and GeckoTerminal); authorities verified via Solana JSON-RPC.');
  return lines.join('\n');
}
