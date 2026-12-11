export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (value >= 1) {
    return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (value === 0) return '0';
  const abs = Math.abs(value);
  const decimals = abs < 0.0001 ? 9 : abs < 0.01 ? 6 : 4;
  return value.toFixed(decimals).replace(/\.?0+$/, '');
}

export function formatPriceMin(value: number): string {
  return value.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function formatUsd(value: number): string {
  return `$${formatPriceMin(value)}`;
}

export function formatUsdPrice(value: number): string {
  return `$${formatPrice(value)}`;
}

export function formatCompact(value: number, digits = 1): string {
  if (value >= 1e9) return `${(value / 1e9).toFixed(digits)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(digits)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(digits)}k`;
  return value.toLocaleString();
}

export function formatUsdCompact(value: number, digits = 1): string {
  return `$${formatCompact(value, digits)}`;
}

export function formatVolume(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  return Math.round(value).toLocaleString();
}

export function formatPercent(value: number, digits = 2, signed = false): string {
  return `${signed && value >= 0 ? '+' : ''}${value.toFixed(digits)}%`;
}

export function formatSignedPercent(value: number, digits = 2): string {
  return formatPercent(value, digits, true);
}

export function formatAmount(value: number, digits = 3): string {
  return value.toFixed(digits);
}

export function formatTime(timestamp: number | string): string {
  return new Date(timestamp).toLocaleString();
}

export function formatCompactPrice(value: number): string {
  return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value);
}
