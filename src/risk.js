// Structured risk scoring. Every factor is scored 0-100 (higher = riskier)
// from cited figures only, with a plain-language reason. Weights renormalize
// over the factors that have data, and the memo says which were skipped.
//
// Calibration note: holder-concentration bands are set against observed
// Solana tokens — even BONK (1M+ holders) shows ~41% top-10 concentration
// because exchange wallets aggregate many users. Bands therefore treat
// >70% as severe and 30-50% as moderate rather than alarming.

function band(value, table) {
  for (const [limit, score] of table) {
    if (value >= limit) return score;
  }
  return table[table.length - 1][1];
}

/** Normalize a GeckoTerminal authority field: null | "no" | address. */
export function normalizeAuthority(raw) {
  if (raw === null || raw === undefined) return { active: false, address: null, raw: raw ?? null };
  const s = String(raw).trim();
  if (['', 'no', 'none', 'renounced', 'null'].includes(s.toLowerCase())) {
    return { active: false, address: null, raw };
  }
  return { active: true, address: s, raw };
}

export function scoreRisk(m) {
  const factors = [];
  const add = (name, weight, score, reason, figures) =>
    factors.push({ name, weight, score, reason, figures });

  // 1. Holder concentration (top-10 share of supply).
  if (m.top10Pct !== null) {
    const s = band(m.top10Pct, [[70, 95], [60, 80], [50, 65], [40, 50], [30, 35], [20, 20], [0, 10]]);
    add(
      'Holder concentration',
      25,
      s,
      `Top-10 wallets hold ${m.top10Pct.toFixed(1)}% of supply across ${m.holdersCount?.toLocaleString('en-US') ?? 'an unknown number of'} holders. ` +
        (s >= 80
          ? 'A handful of wallets can move or exit the market at will.'
          : s >= 50
            ? 'Concentration is elevated; large holders have outsized exit power.'
            : s >= 35
              ? 'Concentration is moderate for a Solana token (exchange wallets inflate this figure).'
              : 'Supply is comparatively dispersed.'),
      m.figures.holders,
    );
  }

  // 2. Mint authority (can new supply be created?).
  if (m.mintAuthority) {
    const s = m.mintAuthority.active ? 90 : 5;
    add(
      'Mint authority',
      15,
      s,
      m.mintAuthority.active
        ? `Mint authority is still active (${m.mintAuthority.address}) — new supply can be minted at any time.`
        : 'Mint authority is renounced on-chain — supply cannot be inflated by the creator.',
      m.figures.mintAuthority,
    );
  }

  // 3. Freeze authority (can holders be frozen out?).
  if (m.freezeAuthority) {
    const s = m.freezeAuthority.active ? 85 : 5;
    add(
      'Freeze authority',
      10,
      s,
      m.freezeAuthority.active
        ? `Freeze authority is still active (${m.freezeAuthority.address}) — token accounts can be frozen, blocking transfers.`
        : 'Freeze authority is renounced on-chain — holders cannot be frozen out.',
      m.figures.freezeAuthority,
    );
  }

  // 4. Liquidity depth (total reserve across pools).
  if (m.totalReserveUsd !== null) {
    const s = band(m.totalReserveUsd, [[5e6, 10], [1e6, 25], [250e3, 40], [50e3, 60], [10e3, 80], [0, 95]]);
    add(
      'Liquidity depth',
      20,
      s,
      `Combined pool reserves are $${Math.round(m.totalReserveUsd).toLocaleString('en-US')}. ` +
        (s >= 80
          ? 'Very thin: modest sells can crash the price and exits may be impossible at quoted prices.'
          : s >= 60
            ? 'Thin liquidity: slippage will be severe on anything but small trades.'
            : s >= 40
              ? 'Workable liquidity for small trades; larger exits still move the price.'
              : 'Deep enough that ordinary trading should not distort the price.'),
      m.figures.liquidity,
    );
  }

  // 5. Pool concentration (share of reserves in the largest pool).
  if (m.mainPoolSharePct !== null) {
    const s = band(m.mainPoolSharePct, [[90, 70], [70, 50], [50, 35], [0, 20]]);
    add(
      'Pool concentration',
      5,
      s,
      `The largest pool holds ${m.mainPoolSharePct.toFixed(1)}% of total reserves` +
        (s >= 70 ? ' — one pool removal would strand the market.' : '.'),
      m.figures.poolConcentration,
    );
  }

  // 6. Pool age (oldest pool).
  if (m.oldestPoolAgeDays !== null) {
    const s = band(m.oldestPoolAgeDays, [[365, 10], [90, 25], [30, 45], [7, 65], [0, 85]]);
    add(
      'Pool age',
      10,
      s,
      `The oldest pool is ${Math.round(m.oldestPoolAgeDays)} days old. ` +
        (s >= 65
          ? 'Brand-new pools carry the highest rug and abandonment risk.'
          : s >= 45
            ? 'Still young; track record is short.'
            : 'The market has survived long enough to be more than a launch-day artifact.'),
      m.figures.poolAge,
    );
  }

  // 7. Market size.
  if (m.marketCapUsd !== null) {
    const s = band(m.marketCapUsd, [[100e6, 12], [10e6, 30], [1e6, 50], [100e3, 70], [0, 90]]);
    add(
      'Market size',
      10,
      s,
      `Market cap is $${Math.round(m.marketCapUsd).toLocaleString('en-US')}. ` +
        (s >= 70
          ? 'Micro-cap: prices are easy to manipulate and coverage is minimal.'
          : s >= 50
            ? 'Small-cap: expect high volatility and thin analyst coverage.'
            : 'Sizeable enough to attract ongoing market attention.'),
      m.figures.marketCap,
    );
  }

  // 8. Security flags (CoinGecko public notice, honeypot signal, GT score).
  {
    let s = 15;
    const notes = [];
    if (m.isHoneypot === true) {
      s = Math.max(s, 100);
      notes.push('GeckoTerminal flags this token as a honeypot');
    }
    if (m.publicNotice) {
      s = Math.max(s, 75);
      notes.push('CoinGecko carries a public security notice for this token');
    }
    if (m.gtScore !== null && m.gtScore < 40) {
      s = Math.max(s, 70);
      notes.push(`GeckoTerminal GT score is low (${m.gtScore.toFixed(1)}/100)`);
    } else if (m.gtScore !== null && m.gtScore < 60) {
      s = Math.max(s, 45);
      notes.push(`GeckoTerminal GT score is middling (${m.gtScore.toFixed(1)}/100)`);
    }
    if (m.developerHoldingPct !== null && m.developerHoldingPct >= 10) {
      s = Math.max(s, 65);
      notes.push(`developer wallets hold ${m.developerHoldingPct.toFixed(1)}% of supply`);
    }
    add(
      'Security flags',
      5,
      s,
      notes.length ? `Flags raised: ${notes.join('; ')}.` : 'No security flags raised by CoinGecko or GeckoTerminal.',
      m.figures.security,
    );
  }

  const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0);
  const score = Math.round(factors.reduce((sum, f) => sum + f.score * f.weight, 0) / totalWeight);
  const bandName =
    score < 25 ? 'Lower risk' : score < 45 ? 'Moderate risk' : score < 65 ? 'Elevated risk' : score < 85 ? 'High risk' : 'Severe risk';

  const worst = [...factors].sort((a, b) => b.score * b.weight - a.score * a.weight).slice(0, 3);
  const verdict =
    `${bandName} (${score}/100). ` +
    `Main drivers: ${worst.map((f) => `${f.name.toLowerCase()} (${f.score}/100)`).join(', ')}. ` +
    'This score summarizes onchain and market structure only; it is not financial advice and says nothing about the project team or product.';

  return { score, band: bandName, verdict, factors, totalWeight };
}
