import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type {
  Candle,
  DetectedWall,
  ExchangeId,
  MarketTicker,
  MarketType,
  OrderBookSnapshot,
  Trade,
  AlertTrigger,
} from '@/types/index';
import { fetchSymbolDetail, apiUrl } from '@/lib/api';
import { SymbolNavbar } from './SymbolNavbar';
import { CandlestickChart } from './CandlestickChart';
import { DepthChart } from './DepthChart';
import { ActiveWallsPanel } from './ActiveWallsPanel';
import { SymbolAlertsPanel } from './SymbolAlertsPanel';
import { OrderBookL2 } from './OrderBookL2';
import { TradeTape } from './TradeTape';
import { WhaleTracerModal } from '@/components/Screener/WhaleTracerModal';
import { useI18n } from '@/i18n';

interface SymbolFocusViewProps {
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  onBack: () => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  allTickers: MarketTicker[];
  alertTriggers: AlertTrigger[];
  onToggleWatchlist: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  isWatchlisted: boolean;
}

export const SymbolFocusView: React.FC<SymbolFocusViewProps> = ({
  symbol,
  exchange,
  marketType,
  onBack,
  onSelectSymbol,
  allTickers,
  alertTriggers,
  onToggleWatchlist,
  isWatchlisted,
}) => {
  const { t } = useI18n();
  const [ticker, setTicker] = useState<MarketTicker | null>(null);
  const [orderBook, setOrderBook] = useState<OrderBookSnapshot | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [symbolWalls, setSymbolWalls] = useState<DetectedWall[]>([]);
  const [chartTimeframe, setChartTimeframe] = useState<'30s' | '1m' | '5m' | '15m' | '1h' | '4h' | '1d'>('15m');
  const [showWhaleTracer, setShowWhaleTracer] = useState(false);
  const [bottomTab, setBottomTab] = useState<'walls' | 'depth' | 'alerts'>('walls');

  useEffect(() => {
    let isMounted = true;
    setOrderBook(null);
    setTrades([]);
    setCandles([]);
    setSymbolWalls([]);

    fetchSymbolDetail(symbol, exchange, marketType, chartTimeframe)
      .then((data) => {
        if (!isMounted) return;
        setTicker(data.ticker);
        setOrderBook(data.orderBook);
        setTrades(data.trades || []);
        setCandles(data.candles || []);
        setSymbolWalls(data.walls || []);
      })
      .catch(() => {});

    const url = apiUrl(`/api/realtime/focus?symbol=${encodeURIComponent(symbol)}&exchange=${encodeURIComponent(exchange)}&marketType=${encodeURIComponent(marketType)}&timeframe=${encodeURIComponent(chartTimeframe)}`);
    let es: EventSource | null = null;
    try {
      es = new EventSource(url, { withCredentials: true });
      es.addEventListener('focus_update', (ev) => {
        if (!isMounted) return;
        try {
          const payload = JSON.parse((ev as MessageEvent).data) as {
            ticker?: MarketTicker | null;
            orderBook?: OrderBookSnapshot | null;
            trades?: Trade[];
            walls?: DetectedWall[];
            candles?: Candle[];
          };
          if (payload.ticker) setTicker(payload.ticker);
          if (payload.orderBook !== undefined) setOrderBook(payload.orderBook);
          if (payload.trades !== undefined) setTrades(payload.trades);
          if (payload.walls !== undefined) setSymbolWalls(payload.walls);
          if (payload.candles !== undefined) setCandles(payload.candles);
        } catch {
        }
      });
    } catch {
    }

    return () => {
      isMounted = false;
      es?.close();
    };
  }, [symbol, exchange, marketType, chartTimeframe]);

  useEffect(() => {
    const live = allTickers.find(
      (t) => t.symbol === symbol && t.exchange === exchange && t.marketType === marketType,
    );
    if (live) {
      setTicker((prev) => (prev && prev.timestamp === live.timestamp && prev.lastPrice === live.lastPrice ? prev : live));
    }
  }, [allTickers, symbol, exchange, marketType]);

  // Keep Focus LAST PRICE synchronized with whichever live feed is newest (ticker, trade, or L2 mid-price)
  // so the header NEVER freezes on a stale trade when the L2 Order Book is actively moving.
  const syncedTicker = useMemo<MarketTicker | null>(() => {
    if (!ticker) return null;
    let bestPrice = ticker.lastPrice;
    let bestTs = ticker.timestamp || 0;

    const latestTrade = trades[0];
    if (latestTrade && latestTrade.price > 0 && latestTrade.timestamp > bestTs) {
      bestPrice = latestTrade.price;
      bestTs = latestTrade.timestamp;
    }

    if (
      orderBook &&
      orderBook.timestamp > bestTs + 1000 &&
      orderBook.bids[0]?.price > 0 &&
      orderBook.asks[0]?.price > 0
    ) {
      bestPrice = (orderBook.bids[0].price + orderBook.asks[0].price) / 2;
      bestTs = orderBook.timestamp;
    }

    if (bestPrice !== ticker.lastPrice || bestTs !== ticker.timestamp) {
      return { ...ticker, lastPrice: bestPrice, timestamp: bestTs };
    }
    return ticker;
  }, [ticker, trades, orderBook]);

  const wallPriceSet = useMemo(() => new Set(symbolWalls.map((w) => w.price)), [symbolWalls]);

  const handleToggleWatchlist = useCallback(() => {
    onToggleWatchlist(symbol, exchange, marketType);
  }, [onToggleWatchlist, symbol, exchange, marketType]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary select-none text-xs">
      <div className="flex-none">
        <SymbolNavbar
          symbol={symbol}
          exchange={exchange}
          marketType={marketType}
          ticker={syncedTicker}
          isWatchlisted={isWatchlisted}
          onBack={onBack}
          onToggleWatchlist={handleToggleWatchlist}
          allTickers={allTickers}
          onSelectSymbol={onSelectSymbol}
          onOpenWhales={() => setShowWhaleTracer(true)}
        />
      </div>

      {showWhaleTracer && (
        <WhaleTracerModal symbol={symbol} onClose={() => setShowWhaleTracer(false)} />
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden">
        <div className="lg:col-span-8 flex flex-col border-r border-divider bg-primary overflow-y-auto min-h-0">
          <div className="flex-none">
            <CandlestickChart
              candles={candles}
              symbolWalls={symbolWalls}
              chartTimeframe={chartTimeframe}
              ticker={syncedTicker}
              onChangeTimeframe={setChartTimeframe}
            />
          </div>

          <div className="flex-1 flex flex-col min-h-[240px] border-t border-divider bg-card">
            <div className="flex items-center gap-1 px-3 py-2 border-b border-divider bg-surface flex-none">
              <button
                type="button"
                onClick={() => setBottomTab('walls')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  bottomTab === 'walls'
                    ? 'bg-panel text-white'
                    : 'text-muted hover:text-main'
                }`}
              >
                <span>{t('focus.tab.walls')}</span>
                {symbolWalls.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-accent/15 text-accent font-mono text-[11px]">
                    {symbolWalls.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setBottomTab('depth')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  bottomTab === 'depth'
                    ? 'bg-panel text-white'
                    : 'text-muted hover:text-main'
                }`}
              >
                {t('focus.tab.depth')}
              </button>
              <button
                type="button"
                onClick={() => setBottomTab('alerts')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  bottomTab === 'alerts'
                    ? 'bg-panel text-white'
                    : 'text-muted hover:text-main'
                }`}
              >
                <span>{t('focus.tab.alerts')}</span>
                {alertTriggers.filter((a) => a.symbol === symbol).length > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-ask/15 text-ask font-mono text-[11px]">
                    {alertTriggers.filter((a) => a.symbol === symbol).length}
                  </span>
                )}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto min-h-0">
              {bottomTab === 'walls' && <ActiveWallsPanel symbol={symbol} walls={symbolWalls} />}
              {bottomTab === 'depth' && <DepthChart orderBook={orderBook} ticker={syncedTicker} symbol={symbol} />}
              {bottomTab === 'alerts' && <SymbolAlertsPanel symbol={symbol} alertTriggers={alertTriggers} />}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col bg-card overflow-hidden min-h-0">
          <OrderBookL2 orderBook={orderBook} ticker={syncedTicker} wallPriceSet={wallPriceSet} />
          <TradeTape trades={trades} />
        </div>
      </div>
    </div>
  );
};
