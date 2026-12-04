// HTTP helper: throttled fetch with retry/backoff on 429 and 5xx.
// Every successful call returns the parsed body plus a "source" stamp so the
// memo can cite exactly where each figure came from.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Simple per-host throttle: at most one request every `gapMs` per host.
// Public CoinGecko/GeckoTerminal limits are generous enough for a CLI, but
// bursts (watchlist scans) need pacing to stay under them.
const lastCallAt = new Map();
const GAP_MS = 350;

async function throttle(host) {
  const now = Date.now();
  const last = lastCallAt.get(host) ?? 0;
  const wait = last + GAP_MS - now;
  if (wait > 0) await sleep(wait);
  lastCallAt.set(host, Date.now());
}

export class ApiError extends Error {
  constructor(message, { status = null, url = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.url = url;
  }
}

/**
 * Fetch JSON with retries. Returns { data, source } where source records the
 * API name, endpoint path, full URL and fetch timestamp for citations.
 */
export async function fetchJson(url, { api, headers = {}, method = 'GET', body = null, retries = 3 } = {}) {
  const host = new URL(url).host;
  let lastError = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    await throttle(host);
    let res;
    try {
      res = await fetch(url, {
        method,
        headers: {
          accept: 'application/json',
          ...(body === null ? {} : { 'content-type': 'application/json' }),
          ...headers,
        },
        body: body === null ? undefined : JSON.stringify(body),
      });
    } catch (err) {
      lastError = new ApiError(`Network error calling ${api}: ${err.message}`, { url });
      await sleep(600 * 2 ** attempt);
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      const retryAfter = Number(res.headers.get('retry-after')) || 0;
      lastError = new ApiError(`${api} returned HTTP ${res.status} (rate limited or server error)`, {
        status: res.status,
        url,
      });
      await sleep(Math.max(retryAfter * 1000, 800 * 2 ** attempt));
      continue;
    }
    if (!res.ok) {
      throw new ApiError(`${api} returned HTTP ${res.status} for ${url}`, { status: res.status, url });
    }
    const data = await res.json();
    return {
      data,
      source: { api, url, fetchedAt: new Date().toISOString() },
    };
  }
  throw lastError ?? new ApiError(`Request to ${api} failed`, { url });
}
