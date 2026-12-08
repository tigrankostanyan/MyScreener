'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { useApp, useTickers } from '@/providers/AppProviders';
import type { MarketTicker } from '@/types/index';
import { formatPrice, formatSignedPercent } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

interface SearchResultsDropdownProps {
  searchQuery: string;
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  onSelectTicker: (t: MarketTicker) => void;
  onMatchesChange: (matches: MarketTicker[]) => void;
}

const SearchResultsDropdown: React.FC<SearchResultsDropdownProps> = ({
  searchQuery,
  selectedIndex,
  onSelectIndex,
  onSelectTicker,
  onMatchesChange,
}) => {
  const tickers = useTickers();
  const { t } = useI18n();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return [...tickers].sort((a, b) => b.volumeUsd - a.volumeUsd).slice(0, 10);
    }
    const exactOrPrefix: MarketTicker[] = [];
    const partial: MarketTicker[] = [];
    for (let i = 0; i < tickers.length; i++) {
      const t = tickers[i];
      const sym = t.symbol.toLowerCase();
      const base = (t.baseAsset || '').toLowerCase();
      const ex = (t.exchange || '').toLowerCase();
      if (sym === q || base === q || sym.startsWith(q) || base.startsWith(q)) {
        exactOrPrefix.push(t);
      } else if (sym.includes(q) || base.includes(q) || ex.includes(q)) {
        partial.push(t);
      }
    }
    exactOrPrefix.sort((a, b) => b.volumeUsd - a.volumeUsd);
    partial.sort((a, b) => b.volumeUsd - a.volumeUsd);
    return [...exactOrPrefix, ...partial].slice(0, 15);
  }, [tickers, searchQuery]);

  useEffect(() => {
    onMatchesChange(filtered);
  }, [filtered, onMatchesChange]);

  return (
    <div
      data-dropdown="search"
      className="absolute left-0 mt-1.5 w-full bg-surface border border-divider rounded-xl shadow-2xl py-1.5 z-50 max-h-80 overflow-y-auto animate-dropdown-in"
    >
      <div className="px-3 py-2 text-[11px] text-muted uppercase font-semibold border-b border-divider flex justify-between items-center">
        <span>{searchQuery.trim() ? t('search.matchingInstruments') : t('search.topInstruments')}</span>
        <span className="font-mono text-[11px] lowercase text-muted/80">
          {t('search.keyboardHint')}
        </span>
      </div>
      {filtered.length === 0 ? (
        <div className="px-4 py-4 text-center text-xs text-muted">
          {t('search.noMatch', { query: searchQuery })}
        </div>
      ) : (
        filtered.map((ticker, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <button
              key={`${ticker.exchange}-${ticker.marketType}-${ticker.symbol}`}
              onClick={() => onSelectTicker(ticker)}
              onMouseEnter={() => onSelectIndex(idx)}
              className={`w-full px-3 py-2 text-left flex items-center justify-between transition-colors group cursor-pointer border-b border-divider/30 last:border-0 ${
                isSelected ? 'bg-panel text-white' : 'hover:bg-panel/60'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`font-semibold text-xs truncate ${isSelected ? 'text-accent' : 'text-main group-hover:text-accent'}`}
                >
                  {ticker.symbol}
                </span>
                <Badge tone="neutral">{ticker.exchange}</Badge>
                <span className="text-[11px] text-muted font-mono uppercase">
                  {ticker.marketType === 'FUTURES' ? t('search.perp') : t('search.spot')}
                </span>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <div className="text-main font-semibold text-xs">
                  {`$${formatPrice(ticker.lastPrice)}`}
                </div>
                <div
                  className={`text-[11px] font-semibold ${ticker.percentageChange >= 0 ? 'text-bid' : 'text-ask'}`}
                >
                  {formatSignedPercent(ticker.percentageChange)}
                </div>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
};

export const SearchBar: React.FC = React.memo(() => {
  const { openSymbolFocus } = useApp();
  const { t } = useI18n();

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [selectedSearchIndex, setSelectedSearchIndex] = useState(0);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const matchesRef = useRef<MarketTicker[]>([]);

  const handleMatchesChange = useCallback((matches: MarketTicker[]) => {
    matchesRef.current = matches;
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setShowSearchDropdown(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        setShowSearchDropdown(true);
        return;
      }
      if (event.key === 'Escape') {
        setShowSearchDropdown(false);
        searchInputRef.current?.blur();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setSelectedSearchIndex(0);
  }, [searchQuery]);

  const handleSelectTicker = useCallback(
    (t: MarketTicker) => {
      openSymbolFocus(t.symbol, t.exchange, t.marketType);
      setShowSearchDropdown(false);
      setSearchQuery('');
      searchInputRef.current?.blur();
    },
    [openSymbolFocus],
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const matches = matchesRef.current;
    if (!showSearchDropdown || matches.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedSearchIndex((prev) => (prev + 1) % matches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedSearchIndex((prev) => (prev - 1 + matches.length) % matches.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = matches[selectedSearchIndex] ?? matches[0];
      if (target) handleSelectTicker(target);
    }
  };

  return (
    <div ref={searchContainerRef} className="relative w-full max-w-sm">
      <div className="h-9 flex items-center bg-surface border border-divider rounded-lg px-3 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent/25 transition-colors gap-2">
        <Search size={14} className="text-muted shrink-0" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowSearchDropdown(true);
          }}
          onFocus={() => setShowSearchDropdown(true)}
          onKeyDown={handleSearchKeyDown}
          placeholder={t('search.placeholder')}
          className="w-full bg-transparent text-main placeholder-muted/70 focus:outline-none text-xs"
        />
        {searchQuery && (
          <button
            onClick={() => {
              setSearchQuery('');
              searchInputRef.current?.focus();
            }}
            className="text-muted hover:text-white shrink-0 cursor-pointer"
            title={t('search.clear')}
          >
            <X size={13} />
          </button>
        )}
        <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[11px] font-mono font-medium text-muted bg-card rounded border border-divider whitespace-nowrap shrink-0 leading-none select-none">
          Ctrl+K
        </kbd>
      </div>

      {showSearchDropdown && (
        <SearchResultsDropdown
          searchQuery={searchQuery}
          selectedIndex={selectedSearchIndex}
          onSelectIndex={setSelectedSearchIndex}
          onSelectTicker={handleSelectTicker}
          onMatchesChange={handleMatchesChange}
        />
      )}
    </div>
  );
});

SearchBar.displayName = 'SearchBar';
