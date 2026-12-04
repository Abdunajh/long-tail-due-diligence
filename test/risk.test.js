import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMintAccount, base58Encode } from '../src/solanaRpc.js';
import { normalizeAuthority, scoreRisk } from '../src/risk.js';
import { diffSnapshots } from '../src/watchlist.js';

function mintBuffer({ mintAuth = null, freezeAuth = null, supply = 1000000n, decimals = 6 } = {}) {
  const buf = Buffer.alloc(82);
  if (mintAuth) {
    buf.writeUInt32LE(1, 0);
    Buffer.from(mintAuth).copy(buf, 4);
  }
  buf.writeBigUInt64LE(supply, 36);
  buf[44] = decimals;
  buf[45] = 1;
  if (freezeAuth) {
    buf.writeUInt32LE(1, 46);
    Buffer.from(freezeAuth).copy(buf, 50);
  }
  return buf.toString('base64');
}

test('parseMintAccount: renounced authorities (BB84 shape)', () => {
  const mint = parseMintAccount(mintBuffer({ supply: 849996101501166n }));
  assert.equal(mint.mintAuthority, null);
  assert.equal(mint.freezeAuthority, null);
  assert.equal(mint.supplyRaw, '849996101501166');
  assert.equal(mint.decimals, 6);
  assert.equal(mint.isInitialized, true);
});

test('parseMintAccount: active authorities decode to base58', () => {
  const key = Buffer.alloc(32, 7);
  const mint = parseMintAccount(mintBuffer({ mintAuth: key, freezeAuth: key }));
  assert.equal(mint.mintAuthority, base58Encode(key));
  assert.equal(mint.freezeAuthority, base58Encode(key));
});

test('base58Encode: known vectors', () => {
  assert.equal(base58Encode(Buffer.from([0])), '1');
  assert.equal(base58Encode(Buffer.from([0, 0, 1])), '112');
  assert.equal(base58Encode(Buffer.alloc(32)), '11111111111111111111111111111111');
});

test('normalizeAuthority: GeckoTerminal variants', () => {
  assert.deepEqual(normalizeAuthority(null).active, false);
  assert.deepEqual(normalizeAuthority('no').active, false);
  assert.deepEqual(normalizeAuthority(undefined).active, false);
  const active = normalizeAuthority('7xKz9vQmAbCdEfGhJkLmNoPqRsTuVwXyZ123456789');
  assert.equal(active.active, true);
  assert.equal(active.address, '7xKz9vQmAbCdEfGhJkLmNoPqRsTuVwXyZ123456789');
});

const emptyFigures = {
  holders: [], mintAuthority: [], freezeAuthority: [], liquidity: [],
  poolConcentration: [], poolAge: [], marketCap: [], security: [],
};

test('scoreRisk: BB84-like profile lands Elevated', () => {
  const r = scoreRisk({
    top10Pct: 72.3, holdersCount: 977,
    mintAuthority: { active: false, address: null },
    freezeAuthority: { active: false, address: null },
    totalReserveUsd: 39000, mainPoolSharePct: 99, oldestPoolAgeDays: 27,
    marketCapUsd: 179000, publicNotice: 'notice', gtScore: 36,
    isHoneypot: null, developerHoldingPct: null, figures: emptyFigures,
  });
  assert.equal(r.band, 'Elevated risk');
  assert.ok(r.score >= 55 && r.score <= 70, `score ${r.score}`);
  const holder = r.factors.find((f) => f.name === 'Holder concentration');
  assert.equal(holder.score, 95);
});

test('scoreRisk: BONK-like profile lands Moderate or lower', () => {
  const r = scoreRisk({
    top10Pct: 40.7, holdersCount: 1015129,
    mintAuthority: { active: false, address: null },
    freezeAuthority: { active: false, address: null },
    totalReserveUsd: 800000, mainPoolSharePct: 40, oldestPoolAgeDays: 1000,
    marketCapUsd: 900000000, publicNotice: null, gtScore: 60,
    isHoneypot: null, developerHoldingPct: 0, figures: emptyFigures,
  });
  assert.ok(r.score < 45, `score ${r.score}`);
});

test('scoreRisk: active mint authority is heavily penalized', () => {
  const r = scoreRisk({
    top10Pct: 15, holdersCount: 50000,
    mintAuthority: { active: true, address: 'SomeAuthority111111111111111111111111111' },
    freezeAuthority: { active: false, address: null },
    totalReserveUsd: 2000000, mainPoolSharePct: 30, oldestPoolAgeDays: 400,
    marketCapUsd: 50000000, publicNotice: null, gtScore: 80,
    isHoneypot: null, developerHoldingPct: null, figures: emptyFigures,
  });
  const mint = r.factors.find((f) => f.name === 'Mint authority');
  assert.equal(mint.score, 90);
});

test('scoreRisk: missing data renormalizes weights', () => {
  const r = scoreRisk({
    top10Pct: null, holdersCount: null, mintAuthority: null, freezeAuthority: null,
    totalReserveUsd: 5000, mainPoolSharePct: null, oldestPoolAgeDays: null,
    marketCapUsd: null, publicNotice: null, gtScore: null,
    isHoneypot: null, developerHoldingPct: null, figures: emptyFigures,
  });
  // Only liquidity (95) + security (15) have data: weights 20 + 5 = 25.
  assert.equal(r.totalWeight, 25);
  assert.equal(r.score, Math.round((95 * 20 + 15 * 5) / 25));
});

test('diffSnapshots: material changes detected, noise ignored', () => {
  const prev = {
    priceUsd: 1, marketCapUsd: 100000, totalReserveUsd: 100000, top10Pct: 40,
    holdersCount: 1000, mintAuthorityActive: false, freezeAuthorityActive: false,
    riskScore: 40, riskBand: 'Moderate risk',
  };
  const quiet = { ...prev, priceUsd: 1.05, totalReserveUsd: 98000, top10Pct: 41 };
  assert.equal(diffSnapshots(prev, quiet).length, 0);

  const loud = {
    ...prev, priceUsd: 0.6, totalReserveUsd: 60000, top10Pct: 52,
    holdersCount: 800, mintAuthorityActive: true, riskScore: 70, riskBand: 'High risk',
  };
  const kinds = diffSnapshots(prev, loud).map((c) => c.kind);
  for (const expected of ['liquidity-drop', 'concentration-rise', 'price-move', 'holder-drop', 'mint-authority', 'risk-band']) {
    assert.ok(kinds.includes(expected), `missing ${expected}`);
  }
});
