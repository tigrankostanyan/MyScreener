const KNOWN_QUOTES = [
  'USDT',
  'USDC',
  'FDUSD',
  'TUSD',
  'BUSD',
  'USDE',
  'USD1',
  'PYUSD',
  'EURC',
  'USD',
  'DAI',
  'BTC',
  'ETH',
  'BNB',
  'SOL',
  'EUR',
  'TRY',
  'GBP',
  'JPY',
  'BRL',
  'ARS',
];

export interface ParsedPair {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
}

export function parseSymbolPair(raw: string): ParsedPair {
  const cleaned = raw
    .toUpperCase()
    .replace(/-SWAP$/i, '')
    .replace(/-PERP$/i, '')
    .replace(/PERP$/i, '')
    .trim();

  const delimMatch = cleaned.match(/^([A-Z0-9]+)[-_/ ]([A-Z0-9]+)$/);
  if (delimMatch) {
    const baseAsset = delimMatch[1];
    const quoteAsset = delimMatch[2];
    return {
      symbol: `${baseAsset}${quoteAsset}`,
      baseAsset,
      quoteAsset,
    };
  }

  for (const quote of KNOWN_QUOTES) {
    if (cleaned.length > quote.length && cleaned.endsWith(quote)) {
      const baseAsset = cleaned.slice(0, -quote.length);
      return {
        symbol: cleaned,
        baseAsset,
        quoteAsset: quote,
      };
    }
  }

  return {
    symbol: cleaned,
    baseAsset: cleaned,
    quoteAsset: 'USDT',
  };
}

export function computeSpreadPercent(bid: number, ask: number): number | undefined {
  if (!Number.isFinite(bid) || !Number.isFinite(ask) || bid <= 0 || ask <= 0 || ask < bid) {
    return undefined;
  }
  return +(((ask - bid) / bid) * 100).toFixed(4);
}
