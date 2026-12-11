/**
 * Formats a price into a precision-safe string key that works across all
 * price scales — from BTC ($100,000+) to meme coins like PEPE ($0.00001234).
 *
 * Uses significant digits (default 6) and avoids scientific notation.
 */
export function formatPriceKey(price: number, sigFigs = 6): string {
  if (!Number.isFinite(price) || price <= 0) return '0';
  const rounded = Number(price.toPrecision(sigFigs));
  const str = rounded.toString();
  if (!str.includes('e') && !str.includes('E')) {
    return str;
  }
  const exp = Math.floor(Math.log10(Math.abs(rounded)));
  const decimals = Math.max(0, sigFigs - 1 - exp);
  return rounded.toFixed(decimals).replace(/\.?0+$/, '');
}
