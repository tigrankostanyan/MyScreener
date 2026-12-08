import React, { useState } from 'react';
import { Eye, Plus, Trash2, ArrowRight, Star, TrendingUp } from 'lucide-react';
import type { ExchangeId, MarketTicker, MarketType, Watchlist } from '@/types/index';
import { formatUsd, formatSignedPercent, formatCompact, formatAmount } from '@/lib/format';
import { ALL_EXCHANGES, EXCHANGE_LABELS } from '@/lib/constants';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { useI18n } from '@/i18n';

interface WatchlistViewProps {
  watchlists: Watchlist[];
  tickers: MarketTicker[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onRemoveItem: (watchlistId: string, symbol: string, exchange: string, marketType: string) => void;
  onAddItem: (watchlistId: string, symbol: string, exchange: string, marketType: string) => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  watchlists,
  tickers,
  onSelectSymbol,
  onRemoveItem,
  onAddItem
}) => {
  const { t: i18n } = useI18n();
  const [activeWlId, setActiveWlId] = useState<string>(watchlists[0]?.id || 'wl_default');
  const [newSymbol, setNewSymbol] = useState('');
  const [newExchange, setNewExchange] = useState('BINANCE');
  const [newMarketType, setNewMarketType] = useState('SPOT');

  const activeWl = watchlists.find(w => w.id === activeWlId) || watchlists[0];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSymbol.trim() || !activeWl) return;
    onAddItem(activeWl.id, newSymbol.trim().toUpperCase(), newExchange, newMarketType);
    setNewSymbol('');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary select-none text-xs">
      <div className="flex-none">
        <PageHeader
          icon={<Eye size={20} />}
          title={i18n('watchlists.title')}
          subtitle={i18n('watchlists.subtitle')}
          actions={
            <form onSubmit={handleAdd} className="flex items-center space-x-2">
              <input
                type="text"
                placeholder={i18n('watchlists.symbolPlaceholder')}
                value={newSymbol}
                onChange={(e) => setNewSymbol(e.target.value)}
                className="bg-primary border border-divider rounded-lg px-3 py-1.5 text-white uppercase font-mono focus:border-[#168FD6] focus:outline-none w-36"
              />
              <Select
                value={newExchange}
                onChange={(val) => setNewExchange(val)}
                options={ALL_EXCHANGES.map(ex => ({ value: ex, label: EXCHANGE_LABELS[ex] }))}
                className="w-32"
              />
              <Select
                value={newMarketType}
                onChange={(val) => setNewMarketType(val)}
                options={[
                  { value: 'SPOT', label: i18n('watchlists.spot') },
                  { value: 'FUTURES', label: i18n('watchlists.futures') }
                ]}
                className="w-28"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#168FD6] hover:bg-[#1C9AE5] text-white font-bold flex items-center space-x-1 transition shadow cursor-pointer active:scale-95"
              >
                <Plus size={14} className="text-white" />
                <span>{i18n('watchlists.add')}</span>
              </button>
            </form>
          }
        />
      </div>

      <div className="flex-1 overflow-auto min-h-0 p-4">
        {(!activeWl || activeWl.items.length === 0) ? (
          <EmptyState
            icon={<Star size={32} className="text-accent opacity-40" />}
            title={i18n('watchlists.emptyTitle')}
            message={i18n('watchlists.emptyMessage')}
            className="bg-card rounded-xl border border-divider"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {activeWl.items.map((item) => {
              const liveTicker = tickers.find(t => t.symbol === item.symbol && t.exchange === item.exchange && t.marketType === item.marketType);
              const isPositive = (liveTicker?.percentageChange || 0) >= 0;

              return (
                <Card
                  key={`${item.exchange}-${item.marketType}-${item.symbol}`}
                  variant="interactive"
                  className="p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-white text-sm">{item.symbol}</span>
                        <Badge tone="neutral">{item.exchange}</Badge>
                        <Badge tone={item.marketType === 'FUTURES' ? 'purple' : 'sky'}>
                          {item.marketType === 'FUTURES' ? 'PERP' : 'SPOT'}
                        </Badge>
                      </div>
                      <button
                        onClick={() => onRemoveItem(activeWl.id, item.symbol, item.exchange, item.marketType)}
                        className="text-muted hover:text-ask p-1 transition"
                        title={i18n('watchlists.removeTitle')}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="flex items-baseline justify-between font-mono tabular-nums my-2">
                      <div className="text-xl font-bold text-white">
                        {liveTicker ? formatUsd(liveTicker.lastPrice) : '--'}
                      </div>
                      <div className={`text-xs font-semibold ${liveTicker ? (isPositive ? 'text-bid' : 'text-ask') : 'text-muted'}`}>
                        {liveTicker ? formatSignedPercent(liveTicker.percentageChange) : '--'}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-divider text-[11px] text-muted">
                      <div>
                        <span>{i18n('watchlists.vol24h')}</span>
                        <span className="font-mono tabular-nums text-main ml-1">
                          {liveTicker ? formatCompact(liveTicker.volumeUsd ?? 0, 1) : '--'}
                        </span>
                      </div>
                      <div>
                        <span>{i18n('watchlists.spread')}</span>
                        <span className="font-mono tabular-nums text-main ml-1">
                          {liveTicker?.spreadPercent !== undefined ? `${formatAmount(liveTicker.spreadPercent, 3)}%` : '--'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onSelectSymbol(item.symbol, item.exchange as ExchangeId, item.marketType)}
                    className="mt-4 w-full py-2 rounded-md bg-surface hover:bg-accent text-main hover:text-white font-semibold transition-colors flex items-center justify-center gap-1.5 border border-divider hover:border-accent cursor-pointer"
                  >
                    <span>{i18n('watchlists.openFocus')}</span>
                    <ArrowRight size={13} />
                  </button>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
