import { ConnectorStatus, ExchangeId, MarketTicker, MarketType, OrderBookSnapshot, Trade } from '../../types/index.js';
import { BinanceConnector } from './BinanceConnector.js';
import { IExchangeConnector } from './ExchangeConnector.js';
import { AsterDEXConnector, BitgetConnector, BybitConnector, GateConnector, HyperliquidConnector, KuCoinConnector, MEXCConnector, OKXConnector, StockExchangeConnector } from './OtherConnectors.js';
import { BingXConnector, KrakenConnector, LighterConnector } from './NewExchangeConnectors.js';

export type TickerListener = (ticker: MarketTicker) => void;
export type OrderBookListener = (orderBook: OrderBookSnapshot) => void;
export type TradeListener = (trade: Trade) => void;

export class ConnectorManager {
  private static instance: ConnectorManager;
  private connectors = new Map<ExchangeId, IExchangeConnector>();

  private tickerListeners: TickerListener[] = [];
  private orderBookListeners: OrderBookListener[] = [];
  private tradeListeners: TradeListener[] = [];

  private constructor() {
    this.registerConnectors();
  }

  public static getInstance(): ConnectorManager {
    if (!ConnectorManager.instance) {
      ConnectorManager.instance = new ConnectorManager();
    }
    return ConnectorManager.instance;
  }

  private registerConnectors(): void {
    const binance = new BinanceConnector();
    this.connectors.set('BINANCE', binance);

    const bybit = new BybitConnector();
    this.connectors.set('BYBIT', bybit);

    const stocks = new StockExchangeConnector();
    this.connectors.set('STOCK_EXCHANGE', stocks);

    const okx = new OKXConnector();
    this.connectors.set('OKX', okx);

    const mexc = new MEXCConnector();
    this.connectors.set('MEXC', mexc);

    const gate = new GateConnector();
    this.connectors.set('GATE', gate);

    const bitget = new BitgetConnector();
    this.connectors.set('BITGET', bitget);

    const kucoin = new KuCoinConnector();
    this.connectors.set('KUCOIN', kucoin);

    const hyperliquid = new HyperliquidConnector();
    this.connectors.set('HYPERLIQUID', hyperliquid);

    const asterdex = new AsterDEXConnector();
    this.connectors.set('ASTERDEX', asterdex);

    const kraken = new KrakenConnector();
    this.connectors.set('KRAKEN', kraken);

    const bingx = new BingXConnector();
    this.connectors.set('BINGX', bingx);

    const lighter = new LighterConnector();
    this.connectors.set('LIGHTER', lighter);

    for (const connector of this.connectors.values()) {
      connector.onTicker((ticker) => {
        this.tickerListeners.forEach(l => l(ticker));
      });

      connector.onOrderBook((ob) => {
        this.orderBookListeners.forEach(l => l(ob));
      });

      connector.onTrade((tr) => {
        this.tradeListeners.forEach(l => l(tr));
      });
    }
  }

  public async startAll(enabledExchanges: ExchangeId[]): Promise<void> {
    console.log(`[ConnectorManager] Starting connectors in parallel for: ${enabledExchanges.join(', ')}`);
    const tasks: Promise<void>[] = [];
    for (const [id, connector] of this.connectors.entries()) {
      if (enabledExchanges.includes(id)) {
        tasks.push(
          connector.connect().catch((e: any) => {
            console.error(`[ConnectorManager] Failed starting ${id}:`, e?.message || e);
          }),
        );
      }
    }
    await Promise.allSettled(tasks);
  }

  public async stopAll(): Promise<void> {
    for (const connector of this.connectors.values()) {
      await connector.disconnect();
    }
  }

  public getConnectorStatuses(): ConnectorStatus[] {
    const list: ConnectorStatus[] = [];
    for (const connector of this.connectors.values()) {
      list.push(connector.getStatus());
    }
    return list;
  }

  public subscribeSymbols(exchange: ExchangeId, symbols: string[], marketType: MarketType): void {
    const connector = this.connectors.get(exchange);
    if (connector) {
      connector.subscribeSymbols(symbols, marketType);
    }
  }

  public onTicker(listener: TickerListener): void {
    this.tickerListeners.push(listener);
  }

  public onOrderBook(listener: OrderBookListener): void {
    this.orderBookListeners.push(listener);
  }

  public onTrade(listener: TradeListener): void {
    this.tradeListeners.push(listener);
  }
}
