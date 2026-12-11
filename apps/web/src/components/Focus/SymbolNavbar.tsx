import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ArrowLeft, Star, Search, ChevronDown, Radar, ExternalLink } from 'lucide-react';
import type { ExchangeId, MarketTicker, MarketType } from '@/types/index';
import { formatPrice, formatUsdPrice, formatCompact, formatSignedPercent } from '@/lib/format';
import { getExchangeTerminalUrl, getTradingViewUrl } from '@/lib/terminalLinks';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

interface SymbolNavbarProps {
  symbol: string;
  exchange: ExchangeId;
  marketType: MarketType;
  ticker: MarketTicker | null;
  isWatchlisted: boolean;
  onBack: () => void;
  onToggleWatchlist: () => void;
  allTickers: MarketTicker[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onOpenWhales?: () => void;
}

export const SymbolNavbar: React.FC<SymbolNavbarProps> = ({
  symbol,
  exchange,
  marketType,
  ticker,
  isWatchlisted,
  onBack,
  onToggleWatchlist,
  allTickers,
  onSelectSymbol,
  onOpenWhales,
}) => {
  const { t } = useI18n();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredTickers = useMemo(() => {
    if (!dropdownOpen) return [];
    if (!searchQuery) return allTickers.slice(0, 100);
    const q = searchQuery.toLowerCase();
    return allTickers
      .filter((t) => t.symbol.toLowerCase().includes(q))
      .slice(0, 100);
  }, [dropdownOpen, allTickers, searchQuery]);
  return (
    <div className="p-3 border-b border-divider bg-card flex flex-wrap items-center justify-between gap-3 flex-none">
      <div className="flex items-center space-x-3">
        <button
          onClick={onBack}
          className="flex items-center space-x-1 p-1.5 rounded hover:bg-panel text-muted hover:text-white transition font-bold"
        >
          <ArrowLeft size={16} />
          <span className="hidden sm:inline">{t('focus.nav.back')}</span>
        </button>

        <div className="h-4 w-px bg-panel" />

        <div className="flex items-center space-x-2">
          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => {
                setDropdownOpen(!dropdownOpen);
                setSearchQuery('');
              }}
              className="flex items-center space-x-1 hover:bg-panel p-1 rounded transition"
            >
              <h1 className="text-base font-bold text-white font-sans tracking-tight">{symbol}</h1>
              <ChevronDown size={14} className="text-muted" />
            </button>
            
            {dropdownOpen && (
              <div className="absolute top-full left-0 mt-1 w-64 bg-surface border border-divider rounded-md shadow-2xl z-50 flex flex-col max-h-80">
                <div className="p-2 border-b border-divider">
                  <div className="relative">
                    <Search size={14} className="absolute left-2.5 top-2.5 text-muted" />
                    <input 
                      type="text"
                      className="w-full bg-primary text-white text-xs rounded border border-divider pl-8 pr-2 py-2 outline-none focus:border-accent transition-colors"
                      placeholder={t('focus.nav.searchPlaceholder')}
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      autoFocus
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {filteredTickers.map(item => (
                    <button
                      key={`${item.exchange}-${item.marketType}-${item.symbol}`}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-panel flex items-center justify-between transition-colors"
                      onClick={() => {
                        onSelectSymbol(item.symbol, item.exchange, item.marketType);
                        setDropdownOpen(false);
                      }}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-white">{item.symbol}</span>
                        <span className="text-[11px] text-muted">{item.exchange} {item.marketType === 'FUTURES' ? t('focus.nav.marketPerp') : t('focus.nav.marketSpot')}</span>
                      </div>
                      <span className={`text-[11px] font-mono ${item.percentageChange >= 0 ? 'text-bid' : 'text-ask'}`}>
                        {formatSignedPercent(item.percentageChange)}
                      </span>
                    </button>
                  ))}
                  {filteredTickers.length === 0 && (
                    <div className="p-3 text-center text-xs text-muted">{t('focus.nav.noSymbols')}</div>
                  )}
                </div>
              </div>
            )}
          </div>
          <Badge tone="neutral">{exchange}</Badge>
          <Badge tone={marketType === 'FUTURES' ? 'yellow' : 'green'} bordered>
            {marketType === 'FUTURES' ? t('focus.nav.marketFutures') : t('focus.nav.marketSpot')}
          </Badge>
          <button
            onClick={onToggleWatchlist}
            className="text-muted hover:text-accent p-1 transition cursor-pointer"
            title={isWatchlisted ? t('focus.nav.watchlistRemove') : t('focus.nav.watchlistAdd')}
            aria-label={isWatchlisted ? t('focus.nav.watchlistRemove') : t('focus.nav.watchlistAdd')}
          >
            <Star size={15} className={isWatchlisted ? 'fill-accent text-accent' : 'text-muted'} />
          </button>
          {onOpenWhales && (
            <button
              type="button"
              onClick={onOpenWhales}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-accent/15 hover:bg-accent/25 text-accent border border-accent/40 text-xs font-semibold transition cursor-pointer"
              title={t('focus.nav.whaleTracerTitle')}
            >
              <Radar size={13} />
              <span>{t('focus.nav.whaleTracer')}</span>
            </button>
          )}
          <a
            href={getTradingViewUrl(exchange, symbol, marketType)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2 py-1 rounded bg-white/[0.04] hover:bg-white/[0.1] text-slate-200 border border-white/[0.1] text-xs font-mono font-semibold transition"
            title="Open in TradingView"
          >
            <span>TV</span>
            <ExternalLink size={11} />
          </a>
          <a
            href={getExchangeTerminalUrl(exchange, symbol, marketType)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2 py-1 rounded bg-bid/15 hover:bg-bid/25 text-bid border border-bid/35 text-xs font-mono font-semibold transition"
            title={`Trade on ${exchange}`}
          >
            <span>{exchange}</span>
            <ExternalLink size={11} />
          </a>
        </div>
      </div>

      {ticker && (
        <div className="flex items-center space-x-4 font-mono text-xs">
          <div>
            <div className="text-[10px] text-muted">{t('focus.nav.lastPrice')}</div>
            <div className="text-sm font-bold text-white">${formatPrice(ticker.lastPrice)}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted">{t('focus.nav.change24h')}</div>
            <div className={`font-bold ${ticker.percentageChange >= 0 ? 'text-bid' : 'text-ask'}`}>
              {formatSignedPercent(ticker.percentageChange)}
            </div>
          </div>
          <div className="hidden md:block">
            <div className="text-[10px] text-muted">{t('focus.nav.highLow24h')}</div>
            <div className="text-main">{formatUsdPrice(ticker.high24h)} / {formatUsdPrice(ticker.low24h)}</div>
          </div>
          <div className="hidden lg:block">
            <div className="text-[10px] text-muted">{t('focus.nav.volume24h')}</div>
            <div className="text-accent font-bold">{formatCompact(ticker.volumeUsd, 1)}</div>
          </div>
          {marketType === 'FUTURES' && ticker.markPrice && (
            <div className="hidden sm:block">
              <div className="text-[10px] text-muted">{t('focus.nav.markPriceRef')}</div>
              <div className="text-accent font-bold">${formatPrice(ticker.markPrice)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
