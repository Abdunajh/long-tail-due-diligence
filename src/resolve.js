// Resolve user input (ticker or Solana mint address) to a token identity.
import { searchCoins, getCoin } from './coingecko.js';
import { getTokenInfo } from './geckoterminal.js';

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isSolanaAddress(input) {
  return BASE58_RE.test(String(input).trim());
}

/**
 * Returns { address, coingeckoId, name, symbol, note }.
 * coingeckoId is null for long-tail tokens CoinGecko has not listed yet —
 * the agent still analyzes those from onchain data alone.
 */
export async function resolveToken(input) {
  const raw = String(input).trim();
  if (isSolanaAddress(raw)) {
    let coingeckoId = null;
    let name = null;
    let symbol = null;
    try {
      const { data } = await getTokenInfo(raw);
      const attrs = data?.data?.attributes ?? {};
      coingeckoId = attrs.coingecko_coin_id ?? null;
      name = attrs.name ?? null;
      symbol = attrs.symbol ?? null;
    } catch {
      // Token info is fetched again during analysis; resolution stays lenient.
    }
    return {
      address: raw,
      coingeckoId,
      name,
      symbol,
      note: coingeckoId
        ? `Address resolved directly; CoinGecko coin id "${coingeckoId}" from GeckoTerminal token info.`
        : 'Address resolved directly; no CoinGecko listing found — onchain-only analysis.',
    };
  }

  // Ticker / name path: CoinGecko search, then verify a Solana platform.
  const { data } = await searchCoins(raw);
  const coins = (data?.coins ?? []).slice().sort((a, b) => {
    const ra = a.market_cap_rank ?? Number.MAX_SAFE_INTEGER;
    const rb = b.market_cap_rank ?? Number.MAX_SAFE_INTEGER;
    return ra - rb;
  });
  if (coins.length === 0) {
    throw new Error(
      `No CoinGecko coin matches "${raw}". Pass the Solana mint address instead (e.g. analyze <address>).`,
    );
  }
  const tried = [];
  for (const candidate of coins.slice(0, 5)) {
    tried.push(candidate.id);
    const { data: coin } = await getCoin(candidate.id);
    const address = coin?.platforms?.solana;
    if (address) {
      return {
        address,
        coingeckoId: coin.id,
        name: coin.name,
        symbol: coin.symbol?.toUpperCase(),
        note: `Ticker "${raw}" matched CoinGecko coin "${coin.id}" (rank ${coin.market_cap_rank ?? 'unranked'}); Solana mint taken from its platforms.solana field.`,
      };
    }
  }
  throw new Error(
    `CoinGecko matches for "${raw}" (${tried.join(', ')}) have no Solana platform. Pass the Solana mint address instead.`,
  );
}
