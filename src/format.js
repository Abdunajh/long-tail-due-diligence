// Display formatting helpers. Formatting never changes the underlying value;
// the memo always keeps the raw figure next to its source.

export function fmtUsd(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'n/a';
  const n = Number(value);
  const abs = Math.abs(n);
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  if (abs >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toPrecision(3)}`;
}

export function fmtPrice(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'n/a';
  const n = Number(value);
  if (n === 0) return '$0';
  if (Math.abs(n) >= 1) return `$${n.toLocaleString('en-US', { maximumFractionDigits: 4 })}`;
  // Tiny prices: keep 4 significant digits so $0.0002104 stays readable.
  return `$${n.toPrecision(4)}`;
}

export function fmtPct(value, digits = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'n/a';
  const n = Number(value);
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(digits)}%`;
}

export function fmtRatio(ratio) {
  if (ratio === null || ratio === undefined || Number.isNaN(Number(ratio))) return 'n/a';
  const n = Number(ratio);
  if (n >= 0.1) return `${n.toFixed(2)}×`;
  return `${(n * 100).toFixed(2)}% of`;
}

export function fmtNum(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'n/a';
  return Number(value).toLocaleString('en-US');
}

export function fmtAgeDays(days) {
  if (days === null || days === undefined) return 'n/a';
  if (days < 1) return `${Math.round(days * 24)}h`;
  if (days < 60) return `${Math.round(days)}d`;
  if (days < 365) return `${(days / 30.44).toFixed(1)}mo`;
  return `${(days / 365.25).toFixed(1)}y`;
}

export function shortAddr(address) {
  if (!address) return 'n/a';
  return address.length > 12 ? `${address.slice(0, 4)}…${address.slice(-4)}` : address;
}
