import type { ExchangeId, MarketType } from '@/types/index';

/**
 * Generates direct exchange trading terminal URLs and TradingView deep-links
 * for one-click scalping entry from any wall or screener row.
 */
export function getExchangeTerminalUrl(
  exchange: ExchangeId,
  symbol: string,
  marketType: MarketType
): string {
  const sym = symbol.toUpperCase();
  const base = sym.replace(/(-USDT-SWAP|-USD-SWAP|-SWAP|-PERP|_PERP|PERP|_USDT|-USDT|USDT|USDC|USD)$/i, '');
  const pairUnderscore = `${base}_USDT`;
  const pairDash = `${base}-USDT`;
  const pairCompact = `${base}USDT`;

  switch (exchange) {
    case 'BINANCE':
      return marketType === 'FUTURES'
        ? `https://www.binance.com/en/futures/${pairCompact}`
        : `https://www.binance.com/en/trade/${pairUnderscore}?type=spot`;
    case 'BYBIT':
      return marketType === 'FUTURES'
        ? `https://www.bybit.com/trade/usdt/${pairCompact}`
        : `https://www.bybit.com/en/trade/spot/${base}/USDT`;
    case 'OKX':
      return marketType === 'FUTURES'
        ? `https://www.okx.com/trade-swap/${pairDash.toLowerCase()}-swap`
        : `https://www.okx.com/trade-spot/${pairDash.toLowerCase()}`;
    case 'MEXC':
      return marketType === 'FUTURES'
        ? `https://futures.mexc.com/exchange/${pairUnderscore}`
        : `https://www.mexc.com/exchange/${pairUnderscore}`;
    case 'BITGET':
      return marketType === 'FUTURES'
        ? `https://www.bitget.com/futures/usdt/${pairCompact}`
        : `https://www.bitget.com/spot/${pairCompact}`;
    case 'GATE':
      return marketType === 'FUTURES'
        ? `https://www.gate.io/futures/USDT/${pairUnderscore}`
        : `https://www.gate.io/trade/${pairUnderscore}`;
    case 'KUCOIN':
      return marketType === 'FUTURES'
        ? `https://www.kucoin.com/futures/trade/${pairCompact}M`
        : `https://www.kucoin.com/trade/${pairDash}`;
    case 'HYPERLIQUID':
      return `https://app.hyperliquid.xyz/trade/${base}`;
    case 'BINGX':
      return marketType === 'FUTURES'
        ? `https://bingx.com/en/perpetual/${pairDash}`
        : `https://bingx.com/en/spot/${pairCompact}`;
    case 'KRAKEN':
      return `https://pro.kraken.com/app/trade/${base.toLowerCase()}-usd`;
    default:
      return `https://www.tradingview.com/chart/?symbol=${pairCompact}`;
  }
}

export function getTradingViewUrl(
  exchange: ExchangeId,
  symbol: string,
  marketType: MarketType
): string {
  const sym = symbol.toUpperCase();
  const base = sym.replace(/(-USDT-SWAP|-USD-SWAP|-SWAP|-PERP|_PERP|PERP|_USDT|-USDT|USDT|USDC|USD)$/i, '');
  const tvExchange =
    exchange === 'BINANCE' || exchange === 'BYBIT' || exchange === 'OKX' || exchange === 'BITGET' || exchange === 'MEXC' || exchange === 'GATE' || exchange === 'KUCOIN' || exchange === 'KRAKEN'
      ? exchange
      : 'BINANCE';
  const suffix = marketType === 'FUTURES' ? '.P' : '';
  return `https://www.tradingview.com/chart/?symbol=${tvExchange}:${base}USDT${suffix}`;
}
