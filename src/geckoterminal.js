// GeckoTerminal API v2 client (CoinGecko's onchain data), Solana network.
import { fetchJson } from './http.js';

const API = 'GeckoTerminal API v2 (CoinGecko onchain)';
const BASE = 'https://api.geckoterminal.com/api/v2';
const NETWORK = 'solana';

async function gt(path) {
  return fetchJson(`${BASE}${path}`, { api: API });
}

/** Token info: holders distribution, authorities, GT score, CoinGecko id. */
export async function getTokenInfo(address) {
  return gt(`/networks/${NETWORK}/tokens/${encodeURIComponent(address)}/info`);
}

/** All pools for a token, richest first page. */
export async function getTokenPools(address, page = 1) {
  return gt(`/networks/${NETWORK}/tokens/${encodeURIComponent(address)}/pools?page=${page}`);
}

/** Trending Solana pools (used by the autonomous scout). */
export async function getTrendingPools(page = 1) {
  return gt(`/networks/${NETWORK}/trending_pools?page=${page}`);
}
