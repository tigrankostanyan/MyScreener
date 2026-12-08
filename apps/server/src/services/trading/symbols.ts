import { MarketType } from '../../types/index.js';

const QUOTE_ASSETS = [
  'USDT', 'USDC', 'FDUSD', 'BUSD', 'TUSD', 'USDP', 'DAI',
  'USD', 'BTC', 'ETH', 'EUR', 'TRY', 'BRL', 'JPY',
];

export function splitSymbol(symbol: string): { base: string; quote: string } | null {
  const upper = symbol.toUpperCase();
  for (const quote of QUOTE_ASSETS) {
    if (upper.length > quote.length && upper.endsWith(quote)) {
      return { base: upper.slice(0, -quote.length), quote };
    }
  }
  return null;
}

export function toDashSymbol(symbol: string): string {
  const upper = symbol.toUpperCase();
  if (upper.includes('-')) return upper;
  const parts = splitSymbol(upper);
  return parts ? `${parts.base}-${parts.quote}` : upper;
}

export function toUnderscoreSymbol(symbol: string): string {
  const upper = symbol.toUpperCase();
  if (upper.includes('_')) return upper;
  const parts = splitSymbol(upper);
  return parts ? `${parts.base}_${parts.quote}` : upper;
}

export function toOkxSymbol(symbol: string, marketType: MarketType): string {
  const upper = symbol.toUpperCase();
  if (upper.includes('-')) {
    if (marketType === 'FUTURES' && !upper.endsWith('-SWAP')) return `${upper}-SWAP`;
    return upper;
  }
  const parts = splitSymbol(upper);
  if (!parts) return upper;
  const dashed = `${parts.base}-${parts.quote}`;
  return marketType === 'FUTURES' ? `${dashed}-SWAP` : dashed;
}
