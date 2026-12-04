// CoinGecko API v3 client.
// Works keyless on the public base; switches to the pro base when
// COINGECKO_API_KEY is set, or sends a demo key when COINGECKO_DEMO_KEY is set.
import { fetchJson } from './http.js';

const API = 'CoinGecko API v3';

function baseAndHeaders() {
  const proKey = process.env.COINGECKO_API_KEY?.trim();
  const demoKey = process.env.COINGECKO_DEMO_KEY?.trim();
  if (proKey) {
    return {
      base: 'https://pro-api.coingecko.com/api/v3',
      headers: { 'x-cg-pro-api-key': proKey },
    };
  }
  return {
    base: 'https://api.coingecko.com/api/v3',
    headers: demoKey ? { 'x-cg-demo-api-key': demoKey } : {},
  };
}

async function cg(path) {
  const { base, headers } = baseAndHeaders();
  return fetchJson(`${base}${path}`, { api: API, headers });
}

/** Search coins by name/ticker. Returns the raw search payload. */
export async function searchCoins(query) {
  return cg(`/search?query=${encodeURIComponent(query)}`);
}

/** Full coin detail: identity, categories, platforms, market data, notices. */
export async function getCoin(id) {
  return cg(
    `/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`,
  );
}

/** Price history series (prices, market_caps, total_volumes). */
export async function getMarketChart(id, days = 30) {
  return cg(`/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${days}`);
}

/** Category id <-> name mapping (used to pick comparables). */
export async function getCategoriesList() {
  return cg('/coins/categories/list');
}

/** Top coins in a category by market cap (comparables). */
export async function getCategoryMarkets(categoryId, perPage = 10) {
  return cg(
    `/coins/markets?vs_currency=usd&category=${encodeURIComponent(categoryId)}&order=market_cap_desc&per_page=${perPage}&page=1&price_change_percentage=24h,7d`,
  );
}
