// Render the memo model as Markdown (same content as the HTML report,
// for terminals, GitHub, and paste-into-anything workflows).
import { fmtUsd, fmtPrice, fmtPct, fmtNum, fmtAgeDays, fmtRatio, shortAddr } from './format.js';

function figTable(figures) {
  if (!figures.length) return '_No data._\n';
  const rows = figures
    .map((f) => `| ${f.label} | **${f.display}** | ${f.source.api} · \`${f.source.field}\` |`)
    .join('\n');
  return `| Figure | Value | Source |\n|---|---|---|\n${rows}\n`;
}

export function renderMd(memo) {
  const { token, risk } = memo;
  const lines = [];
  lines.push(`# ${token.name} (${token.symbol}) — due-diligence memo`);
  lines.push('');
  lines.push(`- **Solana mint:** \`${token.address}\``);
  lines.push(`- **CoinGecko:** ${token.coingeckoId ? `\`${token.coingeckoId}\`` : 'not listed'}`);
  lines.push(`- **Generated:** ${memo.generatedAt} by the Long Tail Due-Diligence Agent`);
  lines.push(`- **Resolution:** ${token.resolutionNote}`);
  lines.push('');
  lines.push(`## Risk verdict: ${risk.band} (${risk.score}/100)`);
  lines.push('');
  lines.push(risk.verdict);
  lines.push('');
  if (memo.identity.publicNotice) {
    lines.push(`> **CoinGecko public notice:** ${memo.identity.publicNotice.replace(/<[^>]+>/g, '')}`);
    lines.push('');
  }

  lines.push('## 1 · Identity & market');
  lines.push('');
  lines.push(figTable(memo.identity.figures));
  if (memo.identity.categories.length) {
    lines.push(`Categories: ${memo.identity.categories.join(' · ')}`);
    lines.push('');
  }
  if (memo.priceHistory) {
    lines.push('### Price history (30 days)');
    lines.push('');
    lines.push(figTable(memo.priceHistory.figures));
  }

  lines.push('## 2 · Liquidity');
  lines.push('');
  lines.push(figTable(memo.liquidity.figures));
  if (memo.liquidity.pools.length) {
    lines.push('| Pool | DEX | Reserves | 24h volume | 24h change | Age |');
    lines.push('|---|---|---|---|---|---|');
    for (const p of memo.liquidity.pools) {
      lines.push(
        `| ${p.name} (\`${shortAddr(p.address)}\`) | ${p.dex} | ${fmtUsd(p.reserveUsd)} | ${fmtUsd(p.volume24hUsd)} | ${fmtPct(p.priceChange24hPct)} | ${fmtAgeDays((Date.now() - Date.parse(p.createdAt)) / 86400000)} |`,
      );
    }
    lines.push('');
  }

  lines.push('## 3 · Holders & authorities');
  lines.push('');
  lines.push(figTable([...memo.holders.figures, ...memo.authorities.mint, ...memo.authorities.freeze, ...memo.security.figures]));

  lines.push('## 4 · Risk factors');
  lines.push('');
  lines.push('| Factor | Weight | Score | Reason |');
  lines.push('|---|---|---|---|');
  for (const f of risk.factors) {
    lines.push(`| ${f.name} | ${f.weight}% | ${f.score}/100 | ${f.reason} |`);
  }
  lines.push('');

  lines.push('## 5 · Same-category comparables');
  lines.push('');
  const comp = memo.comparables;
  if (comp) {
    lines.push(
      `Category: **${comp.categoryName}** (\`${comp.categoryId}\`).` +
        (comp.subjectVsMedian !== null
          ? ` ${token.symbol}'s market cap is **${fmtRatio(comp.subjectVsMedian)}** the peer median (${fmtUsd(comp.peerMedianMcapUsd)}).`
          : ''),
    );
    lines.push('');
    lines.push('| Rank | Token | Price | Market cap | 24h |');
    lines.push('|---|---|---|---|---|');
    for (const p of comp.peers) {
      lines.push(
        `| ${p.rank ?? '—'} | ${p.name} (${p.symbol})${p.isSubject ? ' ← this token' : ''} | ${fmtPrice(p.priceUsd)} | ${fmtUsd(p.marketCapUsd)} | ${fmtPct(p.change24hPct)} |`,
      );
    }
    lines.push('');
    lines.push(`Source: ${comp.source.api} · \`coins/markets?category=${comp.categoryId}\``);
    lines.push('');
  } else {
    lines.push('_Comparables unavailable (no CoinGecko category data)._');
    lines.push('');
  }

  if (memo.warnings.length) {
    lines.push('## Data notes');
    lines.push('');
    for (const w of memo.warnings) lines.push(`- ${w}`);
    lines.push('');
  }

  lines.push('## Sources');
  lines.push('');
  lines.push('| API | Endpoint | Used for | Fetched |');
  lines.push('|---|---|---|---|');
  for (const s of memo.sources) {
    lines.push(`| ${s.api} | \`${s.url}\` | ${s.usedFor} | ${s.fetchedAt} |`);
  }
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push(
    'Market and onchain data provided by [CoinGecko](https://www.coingecko.com) (CoinGecko API v3 and GeckoTerminal). ' +
      'Authority checks verified directly against Solana mainnet via JSON-RPC `getAccountInfo` (read-only). ' +
      'This memo is an automated summary of public market and onchain structure — not financial advice.',
  );
  lines.push('');
  return lines.join('\n');
}
