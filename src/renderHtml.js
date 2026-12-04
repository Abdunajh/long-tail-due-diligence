// Render the memo model as a self-contained HTML report.
// Every figure shows its source line; the appendix lists every API call.
import { fmtUsd, fmtPrice, fmtPct, fmtNum, fmtAgeDays, fmtRatio, shortAddr } from './format.js';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function bandClass(band) {
  return {
    'Lower risk': 'band-low',
    'Moderate risk': 'band-mod',
    'Elevated risk': 'band-elev',
    'High risk': 'band-high',
    'Severe risk': 'band-severe',
  }[band] ?? 'band-mod';
}

function sparkline(points, width = 640, height = 120) {
  if (!points?.length) return '';
  const prices = points.map((p) => p.p);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min || 1;
  const step = width / (points.length - 1);
  const coords = points.map((p, i) => `${(i * step).toFixed(1)},${(height - 6 - ((p.p - min) / span) * (height - 12)).toFixed(1)}`);
  const rising = prices[prices.length - 1] >= prices[0];
  const stroke = rising ? '#34d399' : '#f87171';
  return `<svg viewBox="0 0 ${width} ${height}" class="spark" role="img" aria-label="30-day price chart">
  <polyline points="${coords.join(' ')}" fill="none" stroke="${stroke}" stroke-width="2"/>
</svg>
<div class="spark-labels"><span>${fmtPrice(min)} low</span><span>30 days</span><span>${fmtPrice(max)} high</span></div>`;
}

function figureCard(f) {
  return `<div class="fig">
  <div class="fig-label">${esc(f.label)}</div>
  <div class="fig-value">${esc(f.display)}</div>
  <div class="fig-source">${esc(f.source.api)} · <code>${esc(f.source.field)}</code></div>
</div>`;
}

function factorRow(f) {
  const cls = f.score >= 85 ? 'bar-severe' : f.score >= 65 ? 'bar-high' : f.score >= 45 ? 'bar-elev' : f.score >= 25 ? 'bar-mod' : 'bar-low';
  return `<tr>
  <td class="factor-name">${esc(f.name)}<div class="factor-weight">weight ${f.weight}%</div></td>
  <td class="factor-bar"><div class="bar ${cls}" style="width:${f.score}%"></div><span>${f.score}/100</span></td>
  <td class="factor-reason">${esc(f.reason)}</td>
</tr>`;
}

export function renderHtml(memo) {
  const { token, risk } = memo;
  const dist = memo.holders.distribution;
  const distBar = dist
    ? `<div class="dist-bar">
        <div class="dist-seg seg-top10" style="width:${Number(dist.top_10)}%" title="Top 10"></div>
        <div class="dist-seg seg-1120" style="width:${Number(dist['11_20'])}%" title="11-20"></div>
        <div class="dist-seg seg-2140" style="width:${Number(dist['21_40'])}%" title="21-40"></div>
        <div class="dist-seg seg-rest" style="width:${Number(dist.rest)}%" title="Rest"></div>
      </div>
      <div class="dist-legend">
        <span><i class="dot seg-top10"></i>Top 10 · ${Number(dist.top_10).toFixed(1)}%</span>
        <span><i class="dot seg-1120"></i>11–20 · ${Number(dist['11_20']).toFixed(1)}%</span>
        <span><i class="dot seg-2140"></i>21–40 · ${Number(dist['21_40']).toFixed(1)}%</span>
        <span><i class="dot seg-rest"></i>Rest · ${Number(dist.rest).toFixed(1)}%</span>
      </div>`
    : '<p class="muted">Holder distribution unavailable.</p>';

  const poolsTable = memo.liquidity.pools.length
    ? `<table class="data-table">
        <thead><tr><th>Pool</th><th>DEX</th><th>Reserves</th><th>24h volume</th><th>24h change</th><th>Age</th></tr></thead>
        <tbody>${memo.liquidity.pools
          .map(
            (p) => `<tr>
          <td>${esc(p.name)}<div class="sub">${esc(shortAddr(p.address))}</div></td>
          <td>${esc(p.dex)}</td>
          <td>${fmtUsd(p.reserveUsd)}</td>
          <td>${fmtUsd(p.volume24hUsd)}</td>
          <td class="${(p.priceChange24hPct ?? 0) >= 0 ? 'pos' : 'neg'}">${fmtPct(p.priceChange24hPct)}</td>
          <td>${fmtAgeDays((Date.now() - Date.parse(p.createdAt)) / 86400000)}</td>
        </tr>`,
          )
          .join('')}</tbody></table>`
    : '<p class="muted">No pools returned by GeckoTerminal.</p>';

  const comp = memo.comparables;
  const compSection = comp
    ? `<p class="muted">Category: <strong>${esc(comp.categoryName)}</strong> (CoinGecko category <code>${esc(comp.categoryId)}</code>). ${
        comp.subjectVsMedian !== null
          ? `${esc(token.symbol)}'s market cap is <strong>${fmtRatio(comp.subjectVsMedian)}</strong> the median of these peers (${fmtUsd(comp.peerMedianMcapUsd)}).`
          : ''
      }</p>
      <table class="data-table">
        <thead><tr><th>#</th><th>Token</th><th>Price</th><th>Market cap</th><th>24h</th></tr></thead>
        <tbody>${comp.peers
          .map(
            (p) => `<tr${p.isSubject ? ' class="subject-row"' : ''}>
          <td>${p.rank ?? '—'}</td>
          <td>${esc(p.name)} <span class="sub">${esc(p.symbol)}</span>${p.isSubject ? ' <span class="badge">this token</span>' : ''}</td>
          <td>${fmtPrice(p.priceUsd)}</td>
          <td>${fmtUsd(p.marketCapUsd)}</td>
          <td class="${(p.change24hPct ?? 0) >= 0 ? 'pos' : 'neg'}">${fmtPct(p.change24hPct)}</td>
        </tr>`,
          )
          .join('')}</tbody></table>
      <p class="fig-source">Source: ${esc(comp.source.api)} · <code>coins/markets?category=${esc(comp.categoryId)}</code></p>`
    : '<p class="muted">Comparables unavailable (token has no CoinGecko category data).</p>';

  const warnings = memo.warnings.length
    ? `<div class="warnings"><h3>Data notes</h3><ul>${memo.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`
    : '';

  const notice = memo.identity.publicNotice
    ? `<div class="notice"><strong>CoinGecko public notice:</strong> ${memo.identity.publicNotice}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(token.symbol)} due-diligence memo — Long Tail Due-Diligence Agent</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #0b0f14; color: #e6edf3; line-height: 1.55; }
  .wrap { max-width: 920px; margin: 0 auto; padding: 32px 20px 64px; }
  header { border-bottom: 1px solid #1f2a37; padding-bottom: 20px; margin-bottom: 24px; }
  h1 { font-size: 28px; margin: 0 0 4px; }
  h2 { font-size: 19px; margin: 32px 0 12px; border-bottom: 1px solid #1f2a37; padding-bottom: 6px; }
  h3 { font-size: 15px; margin: 0 0 8px; }
  .muted { color: #8b98a5; }
  .sub { color: #8b98a5; font-size: 12px; }
  .addr { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; color: #8b98a5; word-break: break-all; }
  .verdict { display: flex; gap: 16px; align-items: center; background: #11161d; border: 1px solid #1f2a37; border-radius: 12px; padding: 18px; margin: 20px 0; }
  .score-badge { font-size: 34px; font-weight: 700; min-width: 92px; text-align: center; padding: 10px 6px; border-radius: 10px; }
  .score-badge small { display: block; font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; }
  .band-low { background: #123524; color: #34d399; } .band-mod { background: #2e2a12; color: #facc15; }
  .band-elev { background: #33240f; color: #fb923c; } .band-high { background: #381a12; color: #f87171; }
  .band-severe { background: #3d0f14; color: #fb7185; }
  .figs { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
  .fig { background: #11161d; border: 1px solid #1f2a37; border-radius: 10px; padding: 12px 14px; }
  .fig-label { font-size: 12px; color: #8b98a5; text-transform: uppercase; letter-spacing: .05em; }
  .fig-value { font-size: 20px; font-weight: 650; margin: 2px 0 6px; }
  .fig-source { font-size: 11px; color: #6b7a89; }
  .fig-source code { color: #7dd3fc; font-size: 10.5px; }
  .data-table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 14px; }
  .data-table th, .data-table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #1a232f; vertical-align: top; }
  .data-table th { color: #8b98a5; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; }
  .subject-row { background: #16202c; }
  .badge { background: #1d4ed8; color: #fff; font-size: 10px; padding: 1px 6px; border-radius: 8px; }
  .pos { color: #34d399; } .neg { color: #f87171; }
  .factor-name { font-weight: 600; white-space: nowrap; }
  .factor-weight { font-weight: 400; color: #8b98a5; font-size: 11px; }
  .factor-bar { min-width: 150px; }
  .bar { height: 8px; border-radius: 4px; background: #2a3644; margin-bottom: 4px; }
  .bar-low { background: #34d399; } .bar-mod { background: #facc15; } .bar-elev { background: #fb923c; }
  .bar-high { background: #f87171; } .bar-severe { background: #fb7185; }
  .factor-reason { color: #c4cfda; font-size: 13.5px; }
  .spark { width: 100%; height: auto; background: #11161d; border: 1px solid #1f2a37; border-radius: 10px; }
  .spark-labels { display: flex; justify-content: space-between; color: #8b98a5; font-size: 12px; margin-top: 4px; }
  .dist-bar { display: flex; height: 22px; border-radius: 6px; overflow: hidden; margin: 10px 0 6px; }
  .dist-seg { height: 100%; }
  .seg-top10 { background: #f87171; } .seg-1120 { background: #fb923c; } .seg-2140 { background: #facc15; } .seg-rest { background: #34d399; }
  .dist-legend { display: flex; gap: 16px; flex-wrap: wrap; font-size: 12.5px; color: #c4cfda; }
  .dot { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 5px; }
  .notice { background: #2e2a12; border: 1px solid #57500f; border-radius: 10px; padding: 12px 14px; margin: 14px 0; font-size: 14px; }
  .notice a { color: #7dd3fc; }
  .warnings { background: #1a1410; border: 1px solid #3a2c1c; border-radius: 10px; padding: 12px 14px; margin: 20px 0; }
  .warnings ul { margin: 6px 0 0; padding-left: 18px; color: #d8c9b8; font-size: 13.5px; }
  .sources { font-size: 12.5px; }
  .sources td code { color: #7dd3fc; word-break: break-all; }
  footer { margin-top: 40px; border-top: 1px solid #1f2a37; padding-top: 16px; color: #8b98a5; font-size: 13px; }
  footer a { color: #7dd3fc; }
  @media print { body { background: #fff; color: #111; } .fig, .verdict, .spark { background: #f6f8fa; border-color: #d0d7de; } }
</style>
</head>
<body>
<div class="wrap">
<header>
  <h1>${esc(token.name)} <span class="muted">(${esc(token.symbol)})</span> — due-diligence memo</h1>
  <div class="addr">Solana mint: ${esc(token.address)}${token.coingeckoId ? ` · CoinGecko: ${esc(token.coingeckoId)}` : ' · not listed on CoinGecko'}</div>
  <div class="sub">Generated ${esc(memo.generatedAt)} by the Long Tail Due-Diligence Agent. ${esc(token.resolutionNote)}</div>
</header>

<div class="verdict">
  <div class="score-badge ${bandClass(risk.band)}">${risk.score}<small>${esc(risk.band)}</small></div>
  <div>
    <h3>Risk verdict</h3>
    <div>${esc(risk.verdict)}</div>
    <div class="sub">Score = weighted mean of the factors below (weights renormalized over factors with data; total weight used: ${risk.totalWeight}%).</div>
  </div>
</div>

${notice}

<h2>1 · Identity &amp; market</h2>
<div class="figs">${memo.identity.figures.map(figureCard).join('')}</div>
${memo.identity.categories.length ? `<p class="muted">Categories: ${memo.identity.categories.map(esc).join(' · ')}</p>` : ''}
${memo.priceHistory ? `<h3 style="margin-top:18px">Price history (30 days)</h3>${sparkline(memo.priceHistory.points)}<div class="figs" style="margin-top:10px">${memo.priceHistory.figures.map(figureCard).join('')}</div>` : '<p class="muted">Price history unavailable.</p>'}

<h2>2 · Liquidity</h2>
<div class="figs">${memo.liquidity.figures.map(figureCard).join('')}</div>
${poolsTable}

<h2>3 · Holders &amp; authorities</h2>
${distBar}
<div class="figs" style="margin-top:12px">${memo.holders.figures.map(figureCard).join('')}</div>
<div class="figs" style="margin-top:12px">${[...memo.authorities.mint, ...memo.authorities.freeze].map(figureCard).join('')}</div>
${memo.security.figures.length ? `<div class="figs" style="margin-top:12px">${memo.security.figures.map(figureCard).join('')}</div>` : ''}

<h2>4 · Risk factors</h2>
<table class="data-table">
  <thead><tr><th>Factor</th><th>Score</th><th>Reason (from cited data)</th></tr></thead>
  <tbody>${risk.factors.map(factorRow).join('')}</tbody>
</table>

<h2>5 · Same-category comparables</h2>
${compSection}

${warnings}

<h2>Sources</h2>
<p class="muted">Every figure above traces to one of these calls. Fields are named on each figure card.</p>
<table class="data-table sources">
  <thead><tr><th>API</th><th>Endpoint</th><th>Used for</th><th>Fetched</th></tr></thead>
  <tbody>${memo.sources
    .map(
      (s) => `<tr><td>${esc(s.api)}</td><td><code>${esc(s.url)}</code></td><td>${esc(s.usedFor)}</td><td>${esc(s.fetchedAt)}</td></tr>`,
    )
    .join('')}</tbody>
</table>

<footer>
  <p>Market and onchain data provided by <a href="https://www.coingecko.com">CoinGecko</a> (CoinGecko API v3 and GeckoTerminal). Authority checks verified directly against Solana mainnet via JSON-RPC <code>getAccountInfo</code> (read-only; no transactions are ever sent).</p>
  <p>This memo is an automated summary of public market and onchain structure. It is not financial advice. Verify figures at the cited endpoints before acting on them.</p>
</footer>
</div>
</body>
</html>
`;
}
