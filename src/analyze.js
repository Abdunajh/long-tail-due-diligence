// Build the due-diligence memo model for one token.
// Rule of the house: every figure carries the endpoint and raw field it came
// from. If a data source fails, the memo says so explicitly instead of
// silently omitting the section.
import { getCoin, getMarketChart, getCategoriesList, getCategoryMarkets } from './coingecko.js';
import { getTokenInfo, getTokenPools } from './geckoterminal.js';
import { getMintState } from './solanaRpc.js';
import { resolveToken } from './resolve.js';
import { normalizeAuthority, scoreRisk } from './risk.js';
import { fmtUsd, fmtPrice, fmtPct, fmtNum, fmtAgeDays } from './format.js';

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));

function fig(label, value, display, source, field) {
  return { label, value, display, source: { ...source, field } };
}

export async function analyzeToken(input) {
  const warnings = [];
  const sources = [];
  const track = (source, usedFor) => {
    sources.push({ ...source, usedFor });
    return source;
  };

  const resolved = await resolveToken(input);
  const { address } = resolved;
  let { coingeckoId } = resolved;

  // --- Fetch everything (each source degrades independently) ---------------
  let gtInfo = null;
  let gtInfoSource = null;
  try {
    const r = await getTokenInfo(address);
    gtInfo = r.data?.data?.attributes ?? null;
    gtInfoSource = track(r.source, 'Holder distribution, authorities, GT score, token identity');
    if (!coingeckoId && gtInfo?.coingecko_coin_id) coingeckoId = gtInfo.coingecko_coin_id;
  } catch (err) {
    warnings.push(`GeckoTerminal token info unavailable: ${err.message}`);
  }

  let pools = [];
  let poolsSource = null;
  try {
    const r = await getTokenPools(address);
    poolsSource = track(r.source, 'Pools, reserves, pool ages, volumes');
    pools = (r.data?.data ?? [])
      .map((p) => {
        const a = p.attributes ?? {};
        const baseId = p.relationships?.base_token?.data?.id ?? '';
        const isBase = baseId.endsWith(address);
        return {
          name: a.name,
          address: a.address,
          dex: p.relationships?.dex?.data?.id ?? 'unknown',
          reserveUsd: num(a.reserve_in_usd),
          volume24hUsd: num(a.volume_usd?.h24),
          priceChange24hPct: num(a.price_change_percentage?.h24),
          createdAt: a.pool_created_at,
          tokenPriceUsd: num(isBase ? a.base_token_price_usd : a.quote_token_price_usd),
          fdvUsd: num(a.fdv_usd),
          marketCapUsd: num(a.market_cap_usd),
          isBase,
        };
      })
      .sort((x, y) => (y.reserveUsd ?? 0) - (x.reserveUsd ?? 0));
  } catch (err) {
    warnings.push(`GeckoTerminal pools unavailable: ${err.message}`);
  }

  let rpc = null;
  try {
    rpc = await getMintState(address);
    track(rpc.source, 'Mint/freeze authority verified directly from Solana chain state');
  } catch (err) {
    warnings.push(`Solana RPC mint check unavailable: ${err.message}`);
  }

  let coin = null;
  let coinSource = null;
  let chart = null;
  let chartSource = null;
  if (coingeckoId) {
    try {
      const r = await getCoin(coingeckoId);
      coin = r.data;
      coinSource = track(r.source, 'Identity, categories, market data, public notices');
    } catch (err) {
      warnings.push(`CoinGecko coin data unavailable: ${err.message}`);
    }
    try {
      const r = await getMarketChart(coingeckoId, 30);
      chart = r.data;
      chartSource = track(r.source, '30-day price history');
    } catch (err) {
      warnings.push(`CoinGecko price history unavailable: ${err.message}`);
    }
  } else {
    warnings.push('Token has no CoinGecko listing yet — market sections use onchain data only.');
  }

  // --- Identity ------------------------------------------------------------
  const name = coin?.name ?? gtInfo?.name ?? resolved.name ?? 'Unknown token';
  const symbol = (coin?.symbol ?? gtInfo?.symbol ?? resolved.symbol ?? '').toUpperCase();
  const md = coin?.market_data ?? {};

  const mainPool = pools[0] ?? null;
  const priceUsd = num(md.current_price?.usd) ?? mainPool?.tokenPriceUsd ?? null;
  const marketCapUsd = num(md.market_cap?.usd) ?? mainPool?.marketCapUsd ?? mainPool?.fdvUsd ?? null;
  const volume24hUsd = num(md.total_volume?.usd) ?? pools.reduce((s, p) => s + (p.volume24hUsd ?? 0), 0) ?? null;

  const identityFigures = [];
  if (priceUsd !== null) {
    identityFigures.push(
      fig('Price', priceUsd, fmtPrice(priceUsd),
        coinSource ?? poolsSource,
        coin ? 'market_data.current_price.usd' : 'data[0].attributes.base_token_price_usd (deepest pool)'),
    );
  }
  if (marketCapUsd !== null) {
    identityFigures.push(
      fig('Market cap', marketCapUsd, fmtUsd(marketCapUsd),
        coinSource ?? poolsSource,
        coin ? 'market_data.market_cap.usd' : 'data[0].attributes.market_cap_usd / fdv_usd (deepest pool)'),
    );
  }
  if (volume24hUsd !== null && volume24hUsd > 0) {
    identityFigures.push(
      fig('24h volume', volume24hUsd, fmtUsd(volume24hUsd),
        coinSource ?? poolsSource,
        coin ? 'market_data.total_volume.usd' : 'sum of data[].attributes.volume_usd.h24 across pools'),
    );
  }
  if (num(md.fully_diluted_valuation?.usd) !== null) {
    identityFigures.push(
      fig('Fully diluted valuation', num(md.fully_diluted_valuation.usd), fmtUsd(md.fully_diluted_valuation.usd),
        coinSource, 'market_data.fully_diluted_valuation.usd'),
    );
  }
  if (num(md.market_cap_rank) !== null) {
    identityFigures.push(
      fig('CoinGecko market-cap rank', num(md.market_cap_rank), `#${fmtNum(md.market_cap_rank)}`,
        coinSource, 'market_data.market_cap_rank'),
    );
  }
  if (num(md.circulating_supply) !== null) {
    identityFigures.push(
      fig('Circulating supply', num(md.circulating_supply), fmtNum(Math.round(md.circulating_supply)),
        coinSource, 'market_data.circulating_supply'),
    );
  }
  if (rpc) {
    const supply = Number(BigInt(rpc.mint.supplyRaw)) / 10 ** rpc.mint.decimals;
    identityFigures.push(
      fig('Onchain supply (RPC)', supply, fmtNum(Math.round(supply)), rpc.source,
        `getAccountInfo mint account, supply field / 10^${rpc.mint.decimals} (slot ${rpc.slot})`),
    );
  }

  // --- Price history -------------------------------------------------------
  let priceHistory = null;
  if (chart?.prices?.length) {
    const pts = chart.prices.map(([t, p]) => ({ t, p }));
    const last = pts[pts.length - 1];
    const changeOver = (days) => {
      const target = last.t - days * 86400000;
      let best = pts[0];
      for (const pt of pts) if (Math.abs(pt.t - target) < Math.abs(best.t - target)) best = pt;
      return best.p > 0 ? ((last.p - best.p) / best.p) * 100 : null;
    };
    const prices = pts.map((x) => x.p);
    priceHistory = {
      points: pts,
      change7dPct: changeOver(7),
      change30dPct: changeOver(30),
      min: Math.min(...prices),
      max: Math.max(...prices),
      figures: [
        fig('7-day price change', changeOver(7), fmtPct(changeOver(7)), chartSource, 'prices[] (computed from series endpoints)'),
        fig('30-day price change', changeOver(30), fmtPct(changeOver(30)), chartSource, 'prices[] (computed from series endpoints)'),
        fig('30-day range', null, `${fmtPrice(Math.min(...prices))} – ${fmtPrice(Math.max(...prices))}`, chartSource, 'min/max of prices[]'),
      ],
    };
  }

  // --- Liquidity -----------------------------------------------------------
  const totalReserveUsd = pools.length ? pools.reduce((s, p) => s + (p.reserveUsd ?? 0), 0) : null;
  const mainPoolSharePct =
    totalReserveUsd && mainPool?.reserveUsd ? (mainPool.reserveUsd / totalReserveUsd) * 100 : null;
  const now = Date.now();
  const oldestPoolAgeDays = pools.length
    ? Math.max(...pools.map((p) => (now - Date.parse(p.createdAt)) / 86400000))
    : null;

  const liquidityFigures = [];
  if (totalReserveUsd !== null) {
    liquidityFigures.push(
      fig('Total pool reserves', totalReserveUsd, fmtUsd(totalReserveUsd), poolsSource,
        'sum of data[].attributes.reserve_in_usd'),
    );
  }
  if (mainPoolSharePct !== null) {
    liquidityFigures.push(
      fig('Largest pool share', mainPoolSharePct, `${mainPoolSharePct.toFixed(1)}%`, poolsSource,
        'max reserve_in_usd / total reserve_in_usd'),
    );
  }
  if (oldestPoolAgeDays !== null) {
    liquidityFigures.push(
      fig('Oldest pool age', oldestPoolAgeDays, fmtAgeDays(oldestPoolAgeDays), poolsSource,
        'now − min(data[].attributes.pool_created_at)'),
    );
  }
  if (pools.length) {
    liquidityFigures.push(
      fig('Pools found', pools.length, fmtNum(pools.length), poolsSource, 'data[] length (page 1)'),
    );
  }

  // --- Authorities (RPC is chain truth; GT cross-checks) -------------------
  const gtMint = gtInfo ? normalizeAuthority(gtInfo.mint_authority) : null;
  const gtFreeze = gtInfo ? normalizeAuthority(gtInfo.freeze_authority) : null;
  const rpcMint = rpc ? { active: rpc.mint.mintAuthority !== null, address: rpc.mint.mintAuthority } : null;
  const rpcFreeze = rpc ? { active: rpc.mint.freezeAuthority !== null, address: rpc.mint.freezeAuthority } : null;

  if (gtMint && rpcMint && gtMint.active !== rpcMint.active) {
    warnings.push(
      `Mint-authority disagreement: GeckoTerminal says ${gtMint.active ? 'active' : 'renounced'}, Solana RPC says ${rpcMint.active ? 'active' : 'renounced'}. The memo trusts the RPC (chain state).`,
    );
  }
  if (gtFreeze && rpcFreeze && gtFreeze.active !== rpcFreeze.active) {
    warnings.push(
      `Freeze-authority disagreement: GeckoTerminal says ${gtFreeze.active ? 'active' : 'renounced'}, Solana RPC says ${rpcFreeze.active ? 'active' : 'renounced'}. The memo trusts the RPC (chain state).`,
    );
  }

  const mintAuthority = rpcMint ?? gtMint;
  const freezeAuthority = rpcFreeze ?? gtFreeze;

  const authorityFigures = (kind, gt, rpcAuth) => {
    const figs = [];
    if (rpcAuth) {
      figs.push(
        fig(`${kind} authority (Solana RPC)`, rpcAuth.active ? rpcAuth.address : 'renounced',
          rpcAuth.active ? `Active — ${rpcAuth.address}` : 'Renounced', rpc.source,
          `getAccountInfo mint account bytes (${kind === 'Mint' ? '0..36' : '46..82'}), slot ${rpc.slot}`),
      );
    }
    if (gt) {
      figs.push(
        fig(`${kind} authority (GeckoTerminal)`, gt.active ? gt.address : 'renounced',
          gt.active ? `Active — ${gt.address}` : 'Renounced', gtInfoSource,
          `data.attributes.${kind.toLowerCase()}_authority`),
      );
    }
    return figs;
  };

  // --- Holders & security --------------------------------------------------
  const holders = gtInfo?.holders ?? null;
  const top10Pct = num(holders?.distribution_percentage?.top_10);
  const holdersCount = num(holders?.count);
  const holderFigures = [];
  if (top10Pct !== null) {
    holderFigures.push(
      fig('Top-10 holder concentration', top10Pct, `${top10Pct.toFixed(1)}%`, gtInfoSource,
        'data.attributes.holders.distribution_percentage.top_10'),
    );
  }
  if (holdersCount !== null) {
    holderFigures.push(
      fig('Holder count', holdersCount, fmtNum(holdersCount), gtInfoSource, 'data.attributes.holders.count'),
    );
  }
  if (holders?.distribution_percentage) {
    const d = holders.distribution_percentage;
    holderFigures.push(
      fig('Holder distribution (top10 / 11–20 / 21–40 / rest)', null,
        `${num(d.top_10)?.toFixed(1)}% / ${num(d['11_20'])?.toFixed(1)}% / ${num(d['21_40'])?.toFixed(1)}% / ${num(d.rest)?.toFixed(1)}%`,
        gtInfoSource, 'data.attributes.holders.distribution_percentage'),
    );
  }

  const publicNotice = coin?.public_notice ?? null;
  const gtScore = num(gtInfo?.gt_score);
  const isHoneypot = gtInfo?.is_honeypot === true || gtInfo?.is_honeypot === 'yes' ? true : gtInfo?.is_honeypot === false || gtInfo?.is_honeypot === 'no' ? false : null;
  const developerHoldingPct = num(gtInfo?.developer_holding_percentage);

  const securityFigures = [];
  if (publicNotice) {
    securityFigures.push(
      fig('CoinGecko public notice', publicNotice.replace(/<[^>]+>/g, ''), 'Present — see memo', coinSource, 'public_notice'),
    );
  }
  if (gtScore !== null) {
    securityFigures.push(fig('GeckoTerminal GT score', gtScore, `${gtScore.toFixed(1)}/100`, gtInfoSource, 'data.attributes.gt_score'));
  }
  if (developerHoldingPct !== null) {
    securityFigures.push(
      fig('Developer holding', developerHoldingPct, `${developerHoldingPct.toFixed(2)}%`, gtInfoSource, 'data.attributes.developer_holding_percentage'),
    );
  }

  // --- Risk score ----------------------------------------------------------
  const risk = scoreRisk({
    top10Pct,
    holdersCount,
    mintAuthority,
    freezeAuthority,
    totalReserveUsd,
    mainPoolSharePct,
    oldestPoolAgeDays,
    marketCapUsd,
    publicNotice,
    gtScore,
    isHoneypot,
    developerHoldingPct,
    figures: {
      holders: holderFigures,
      mintAuthority: authorityFigures('Mint', gtMint, rpcMint),
      freezeAuthority: authorityFigures('Freeze', gtFreeze, rpcFreeze),
      liquidity: liquidityFigures,
      poolConcentration: liquidityFigures,
      poolAge: liquidityFigures,
      marketCap: identityFigures.filter((f) => f.label === 'Market cap'),
      security: securityFigures,
    },
  });

  // --- Comparables ---------------------------------------------------------
  let comparables = null;
  const categories = coin?.categories ?? [];
  if (coin && categories.length) {
    try {
      const { data: catList, source: catSource } = await getCategoriesList();
      track(catSource, 'Category name → id mapping for comparables');
      const byName = new Map((catList ?? []).map((c) => [c.name, c.category_id]));
      const specific = categories.filter((c) => c !== 'Solana Ecosystem');
      const chosenName = specific[0] ?? categories[0];
      const categoryId = byName.get(chosenName);
      if (categoryId) {
        const { data: markets, source: mSource } = await getCategoryMarkets(categoryId, 10);
        track(mSource, `Top "${chosenName}" peers by market cap`);
        const peers = (markets ?? []).map((p) => ({
          id: p.id,
          symbol: (p.symbol ?? '').toUpperCase(),
          name: p.name,
          marketCapUsd: num(p.market_cap),
          priceUsd: num(p.current_price),
          rank: num(p.market_cap_rank),
          change24hPct: num(p.price_change_percentage_24h),
          isSubject: p.id === coingeckoId,
        }));
        const peerCaps = peers.filter((p) => !p.isSubject && p.marketCapUsd !== null).map((p) => p.marketCapUsd).sort((a, b) => a - b);
        const median = peerCaps.length ? peerCaps[Math.floor(peerCaps.length / 2)] : null;
        // If the subject sits below the category top-10, append its row so the
        // comparison is visible instead of implied.
        if (!peers.some((p) => p.isSubject) && marketCapUsd !== null) {
          peers.push({
            id: coingeckoId,
            symbol,
            name,
            marketCapUsd,
            priceUsd,
            rank: num(md.market_cap_rank),
            change24hPct: num(md.price_change_percentage_24h),
            isSubject: true,
          });
        }
        comparables = {
          categoryName: chosenName,
          categoryId,
          peers,
          peerMedianMcapUsd: median,
          subjectVsMedian:
            median && marketCapUsd ? marketCapUsd / median : null,
          source: mSource,
        };
      }
    } catch (err) {
      warnings.push(`Comparables unavailable: ${err.message}`);
    }
  }

  return {
    token: { input: String(input), address, coingeckoId, name, symbol, resolutionNote: resolved.note },
    generatedAt: new Date().toISOString(),
    identity: {
      figures: identityFigures,
      categories,
      publicNotice,
      description: gtInfo?.description ?? null,
      gtVerified: gtInfo?.gt_verified ?? null,
      ownerProgram: rpc?.ownerProgram ?? null,
    },
    priceHistory,
    liquidity: { figures: liquidityFigures, pools },
    holders: { figures: holderFigures, distribution: holders?.distribution_percentage ?? null },
    authorities: {
      mint: authorityFigures('Mint', gtMint, rpcMint),
      freeze: authorityFigures('Freeze', gtFreeze, rpcFreeze),
    },
    security: { figures: securityFigures, publicNotice },
    risk,
    comparables,
    sources,
    warnings,
    metrics: {
      priceUsd,
      marketCapUsd,
      totalReserveUsd,
      top10Pct,
      holdersCount,
      mintAuthorityActive: mintAuthority?.active ?? null,
      freezeAuthorityActive: freezeAuthority?.active ?? null,
      riskScore: risk.score,
      riskBand: risk.band,
    },
  };
}
