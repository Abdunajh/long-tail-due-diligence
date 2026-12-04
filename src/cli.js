#!/usr/bin/env node
// Long Tail Due-Diligence Agent — CLI
//
//   node src/cli.js analyze <ticker|solana-address> [--out DIR] [--json]
//   node src/cli.js watch add <ticker|address>
//   node src/cli.js watch list
//   node src/cli.js watch scan [--out DIR]
//   node src/cli.js scout [--top N]
//
// Every figure in every output cites the CoinGecko / GeckoTerminal / Solana
// RPC endpoint it came from. Read-only: this agent never sends transactions.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnv } from './env.js';
import { analyzeToken } from './analyze.js';
import { renderHtml } from './renderHtml.js';
import { renderMd } from './renderMd.js';
import { watchAdd, watchList, watchScan, renderUpdateMd } from './watchlist.js';
import { getTrendingPools, getTokenInfo } from './geckoterminal.js';
import { getMintState } from './solanaRpc.js';
import { normalizeAuthority, scoreRisk } from './risk.js';
import { fmtUsd, fmtPct } from './format.js';

loadEnv();

const slug = (s) => String(s || 'token').toLowerCase().replace(/[^a-z0-9]+/g, '-');

function writeMemo(memo, outDir, { json = false } = {}) {
  mkdirSync(outDir, { recursive: true });
  const base = join(outDir, `${slug(memo.token.symbol || memo.token.address)}-memo`);
  writeFileSync(`${base}.html`, renderHtml(memo));
  writeFileSync(`${base}.md`, renderMd(memo));
  if (json) writeFileSync(`${base}.json`, JSON.stringify(memo, null, 2));
  return base;
}

function printVerdict(memo) {
  console.log(`\n${memo.token.name} (${memo.token.symbol}) — ${memo.risk.band} (${memo.risk.score}/100)`);
  console.log(memo.risk.verdict);
  for (const f of memo.risk.factors) {
    console.log(`  · ${f.name}: ${f.score}/100 (weight ${f.weight}%)`);
  }
  if (memo.warnings.length) {
    console.log('Data notes:');
    for (const w of memo.warnings) console.log(`  ! ${w}`);
  }
}

async function cmdAnalyze(args) {
  const input = args.find((a) => !a.startsWith('--'));
  if (!input) throw new Error('Usage: analyze <ticker|solana-address> [--out DIR] [--json]');
  const outIdx = args.indexOf('--out');
  const outDir = outIdx >= 0 ? args[outIdx + 1] : 'out';
  console.log(`Analyzing ${input} …`);
  const memo = await analyzeToken(input);
  const base = writeMemo(memo, outDir, { json: args.includes('--json') });
  printVerdict(memo);
  console.log(`\nMemo written: ${base}.html / ${base}.md`);
}

async function cmdWatch(args) {
  const sub = args[0];
  if (sub === 'add') {
    const input = args[1];
    if (!input) throw new Error('Usage: watch add <ticker|address>');
    watchAdd(input);
    console.log(`Watching ${input}. Run "watch scan" to take the first snapshot.`);
    return;
  }
  if (sub === 'list') {
    const store = watchList();
    const entries = Object.entries(store.tokens);
    if (!entries.length) return console.log('Watchlist is empty. Add one: watch add <ticker|address>');
    for (const [input, e] of entries) {
      const last = e.snapshots[e.snapshots.length - 1];
      console.log(
        `- ${input}${e.lastSymbol ? ` (${e.lastSymbol})` : ''}: ${e.snapshots.length} snapshot(s)` +
          (last ? `, last ${last.at} — ${last.riskBand} (${last.riskScore}/100)` : ''),
      );
    }
    return;
  }
  if (sub === 'scan') {
    const outIdx = args.indexOf('--out');
    const outDir = outIdx >= 0 ? args[outIdx + 1] : 'out';
    const results = await watchScan();
    if (!results.length) return console.log('Watchlist is empty. Add one: watch add <ticker|address>');
    for (const r of results) {
      const base = writeMemo(r.memo, outDir);
      if (r.isFirstScan) {
        console.log(`\n${r.memo.token.symbol}: first snapshot recorded — ${r.memo.risk.band} (${r.memo.risk.score}/100). Memo: ${base}.html`);
      } else if (r.changes.length) {
        const updatePath = `${base}-update.md`;
        writeFileSync(updatePath, renderUpdateMd(r));
        console.log(`\n${r.memo.token.symbol}: ${r.changes.length} material change(s) — update memo: ${updatePath}`);
        for (const c of r.changes) console.log(`  · ${c.label}: ${c.before} → ${c.after} (${c.delta})`);
      } else {
        console.log(`\n${r.memo.token.symbol}: no material changes — ${r.memo.risk.band} (${r.memo.risk.score}/100).`);
      }
    }
    return;
  }
  throw new Error('Usage: watch <add|list|scan>');
}

async function cmdScout(args) {
  const topIdx = args.indexOf('--top');
  const top = topIdx >= 0 ? Math.max(1, Math.min(10, Number(args[topIdx + 1]) || 5)) : 5;
  console.log(`Scouting trending Solana pools (top ${top} tokens) …\n`);
  const { data } = await getTrendingPools(1);
  const seen = new Set();
  const candidates = [];
  for (const p of data?.data ?? []) {
    const baseId = p.relationships?.base_token?.data?.id ?? '';
    const address = baseId.replace(/^solana_/, '');
    if (!address || seen.has(address)) continue;
    seen.add(address);
    candidates.push({
      address,
      poolName: p.attributes?.name,
      reserveUsd: Number(p.attributes?.reserve_in_usd ?? 0),
      createdAt: p.attributes?.pool_created_at,
      marketCapUsd: Number(p.attributes?.market_cap_usd ?? p.attributes?.fdv_usd ?? 0) || null,
      change24h: Number(p.attributes?.price_change_percentage?.h24 ?? 0),
    });
    if (candidates.length >= top) break;
  }

  const rows = [];
  for (const c of candidates) {
    let info = null;
    let rpc = null;
    try {
      info = (await getTokenInfo(c.address)).data?.data?.attributes ?? null;
    } catch { /* flagged below via missing data */ }
    try {
      rpc = await getMintState(c.address);
    } catch { /* flagged below via missing data */ }
    const mint = rpc
      ? { active: rpc.mint.mintAuthority !== null, address: rpc.mint.mintAuthority }
      : info
        ? normalizeAuthority(info.mint_authority)
        : null;
    const freeze = rpc
      ? { active: rpc.mint.freezeAuthority !== null, address: rpc.mint.freezeAuthority }
      : info
        ? normalizeAuthority(info.freeze_authority)
        : null;
    const risk = scoreRisk({
      top10Pct: info?.holders?.distribution_percentage?.top_10 != null ? Number(info.holders.distribution_percentage.top_10) : null,
      holdersCount: info?.holders?.count ?? null,
      mintAuthority: mint,
      freezeAuthority: freeze,
      totalReserveUsd: c.reserveUsd || null,
      mainPoolSharePct: null,
      oldestPoolAgeDays: c.createdAt ? (Date.now() - Date.parse(c.createdAt)) / 86400000 : null,
      marketCapUsd: c.marketCapUsd,
      publicNotice: null,
      gtScore: info?.gt_score != null ? Number(info.gt_score) : null,
      isHoneypot: info?.is_honeypot === true ? true : null,
      developerHoldingPct: info?.developer_holding_percentage != null ? Number(info.developer_holding_percentage) : null,
      figures: { holders: [], mintAuthority: [], freezeAuthority: [], liquidity: [], poolConcentration: [], poolAge: [], marketCap: [], security: [] },
    });
    rows.push({
      symbol: info?.symbol ?? (c.poolName ?? '').split(' / ')[0] ?? c.address.slice(0, 6),
      address: c.address,
      score: risk.score,
      band: risk.band,
      top10: info?.holders?.distribution_percentage?.top_10 ?? 'n/a',
      reserve: c.reserveUsd,
      change24h: c.change24h,
      flags: risk.factors.filter((f) => f.score >= 65).map((f) => f.name).join(', ') || '—',
    });
  }

  rows.sort((a, b) => b.score - a.score);
  console.log('Trending-token risk scan (highest risk first):');
  for (const r of rows) {
    console.log(
      `  ${String(r.symbol).padEnd(10)} ${r.band.padEnd(14)} ${String(r.score).padStart(3)}/100  top10 ${String(r.top10).padStart(6)}%  reserves ${fmtUsd(r.reserve).padStart(9)}  24h ${fmtPct(r.change24h).padStart(7)}  flags: ${r.flags}`,
    );
  }
  console.log('\nRun "analyze <address>" on any of these for the full cited memo.');
  console.log('Data: GeckoTerminal trending pools + token info; authorities via Solana RPC. Data provided by CoinGecko.');
}

const [cmd, ...args] = process.argv.slice(2);
try {
  if (cmd === 'analyze') await cmdAnalyze(args);
  else if (cmd === 'watch') await cmdWatch(args);
  else if (cmd === 'scout') await cmdScout(args);
  else {
    console.log(`Long Tail Due-Diligence Agent

Usage:
  node src/cli.js analyze <ticker|solana-address> [--out DIR] [--json]
  node src/cli.js watch add <ticker|address>
  node src/cli.js watch list
  node src/cli.js watch scan [--out DIR]
  node src/cli.js scout [--top N]

Every figure cites its CoinGecko / GeckoTerminal / Solana RPC source. Read-only.`);
    process.exit(cmd ? 1 : 0);
  }
} catch (err) {
  console.error(`\nError: ${err.message}`);
  process.exit(1);
}
