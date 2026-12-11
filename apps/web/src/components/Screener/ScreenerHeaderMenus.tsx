'use client';

import React, { useRef, useEffect } from 'react';
import { ChevronDown, Check, Clock, Layers, Coins, X } from 'lucide-react';
import type { ScreenerFilters, Timeframe } from '@/types/index';
import {
  ASSET_CATEGORIES,
  SCREENER_CHANGE_TIMEFRAMES,
  formatTimeframeLabel,
} from '@/lib/constants';
import { useI18n } from '@/i18n';
import { HeaderSelectDropdown } from './HeaderSelectDropdown';

export type HeaderMenuKind = 'market' | 'category' | 'timeframe' | null;

interface ScreenerHeaderMenusProps {
  filters: ScreenerFilters;
  setFilters: React.Dispatch<React.SetStateAction<ScreenerFilters>>;
  openMenu: HeaderMenuKind;
  setOpenMenu: React.Dispatch<React.SetStateAction<HeaderMenuKind>>;
  matchedCount?: number;
}

export const ScreenerHeaderMenus: React.FC<ScreenerHeaderMenusProps> = ({
  filters,
  setFilters,
  openMenu,
  setOpenMenu,
  matchedCount,
}) => {
  const { t, locale } = useI18n();
  const marketMenuRef = useRef<HTMLDivElement>(null);
  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const tfMenuRef = useRef<HTMLDivElement>(null);
  const pctInputRef = useRef<HTMLInputElement>(null);

  const activeChangeTf: Timeframe = filters.changeTimeframe || filters.timeframe || '5m';

  useEffect(() => {
    if (!openMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const activeRef =
        openMenu === 'market' ? marketMenuRef : openMenu === 'category' ? categoryMenuRef : tfMenuRef;
      if (activeRef.current && !activeRef.current.contains(target)) setOpenMenu(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu, setOpenMenu]);

  const marketLabel = (mType: 'ALL' | 'SPOT' | 'FUTURES') =>
    mType === 'FUTURES'
      ? t('screener.market.futures')
      : mType === 'SPOT'
        ? t('screener.market.spot')
        : t('screener.market.all');

  const categoryLabel = (cat: 'ALL' | (typeof ASSET_CATEGORIES)[number]) =>
    cat === 'ALL'
      ? t('screener.category.all')
      : cat === 'CRYPTO'
        ? t('screener.category.crypto')
        : t('screener.category.stocks');

  const handleChangePercent = (raw: string) => {
    if (raw === '') {
      setFilters((prev) => ({ ...prev, changeMin: undefined }));
      return;
    }
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      setFilters((prev) => ({ ...prev, changeMin: parsed }));
    }
  };

  return (
    <>
      <HeaderSelectDropdown
        menuRef={marketMenuRef}
        isOpen={openMenu === 'market'}
        onToggle={() => setOpenMenu((m) => (m === 'market' ? null : 'market'))}
        active={filters.marketType !== 'ALL'}
        activeTextClass="text-slate-100"
        icon={<Layers size={13} className={filters.marketType !== 'ALL' ? 'text-accent' : 'text-slate-500'} />}
        prefix={t('screener.market.prefix')}
        label={marketLabel(filters.marketType)}
        options={['ALL', 'SPOT', 'FUTURES'] as const}
        selected={filters.marketType}
        getLabel={marketLabel}
        onSelect={(mType) => {
          setFilters((prev) => ({
            ...prev,
            marketType: mType,
            requiredVenues:
              mType === 'ALL'
                ? prev.requiredVenues
                : (prev.requiredVenues ?? []).filter((v) => v.marketType === mType),
          }));
          setOpenMenu(null);
        }}
      />

      <HeaderSelectDropdown
        menuRef={categoryMenuRef}
        isOpen={openMenu === 'category'}
        onToggle={() => setOpenMenu((m) => (m === 'category' ? null : 'category'))}
        active={filters.category !== 'ALL'}
        activeTextClass="text-accent"
        icon={<Coins size={13} className={filters.category !== 'ALL' ? 'text-accent' : 'text-slate-500'} />}
        prefix={t('screener.category.prefix')}
        label={categoryLabel(filters.category as 'ALL' | (typeof ASSET_CATEGORIES)[number])}
        options={['ALL', ...ASSET_CATEGORIES] as const}
        selected={filters.category as 'ALL' | (typeof ASSET_CATEGORIES)[number]}
        getLabel={categoryLabel}
        onSelect={(cat) => {
          setFilters((prev) => ({
            ...prev,
            category: cat,
            requiredVenues:
              cat === 'ALL'
                ? prev.requiredVenues
                : (prev.requiredVenues ?? []).filter((v) =>
                    cat === 'STOCKS' ? v.exchange === 'STOCK_EXCHANGE' : v.exchange !== 'STOCK_EXCHANGE',
                  ),
          }));
          setOpenMenu(null);
        }}
      />

      <div className="hidden sm:block w-px h-5 bg-white/[0.08] mx-0.5 shrink-0" aria-hidden="true" />

      <div
        ref={tfMenuRef}
        className={`relative flex items-center h-9 bg-[#0B0F17] rounded-lg border transition-colors ${
          filters.changeMin !== undefined ? 'border-accent/60' : 'border-white/[0.08] focus-within:border-accent/60'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'timeframe' ? null : 'timeframe'))}
          title={t('screener.changeTimeframeTitle')}
          aria-haspopup="listbox"
          aria-expanded={openMenu === 'timeframe'}
          className="flex items-center gap-1.5 h-full px-2.5 text-[13px] font-mono font-semibold text-slate-100 hover:bg-white/[0.04] rounded-l-lg transition-colors cursor-pointer"
        >
          <Clock size={13} className="text-accent shrink-0" />
          <span className="tabular-nums">{formatTimeframeLabel(activeChangeTf, locale)}</span>
          <ChevronDown size={13} className={`text-slate-500 transition-transform ${openMenu === 'timeframe' ? 'rotate-180' : ''}`} />
        </button>

        <div className="w-px h-4 bg-white/[0.08] shrink-0" />

        <div className="flex items-center px-2.5 h-full gap-1" title={t('screener.changePercentTitle')}>
          <span className="text-xs font-mono text-slate-500 select-none">±</span>
          <input
            ref={pctInputRef}
            type="number"
            step="any"
            min="0"
            value={filters.changeMin ?? ''}
            onChange={(e) => handleChangePercent(e.target.value)}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder={t('screener.changePercentPlaceholder')}
            aria-label={t('screener.changePercentTitle')}
            className="w-14 bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none text-[13px] font-mono tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span className="text-xs font-mono text-slate-500 select-none">%</span>
          {filters.changeMin !== undefined && (
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, changeMin: undefined }))}
              className="text-slate-500 hover:text-slate-100 cursor-pointer ml-0.5"
              title={t('screener.clearChangePercent')}
              aria-label={t('screener.clearChangePercent')}
            >
              <X size={13} />
            </button>
          )}
        </div>

        {openMenu === 'timeframe' && (
          <div
            role="listbox"
            aria-label={t('screener.changeTimeframeTitle')}
            className="absolute left-0 top-full mt-1.5 z-50 min-w-[136px] rounded-xl bg-[#111827] border border-white/[0.08] shadow-2xl p-1 flex flex-col gap-0.5 animate-dropdown-in"
          >
            {SCREENER_CHANGE_TIMEFRAMES.map((tf) => {
              const isSelected = activeChangeTf === tf;
              return (
                <button
                  key={tf}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, changeTimeframe: tf, timeframe: tf }));
                    setOpenMenu(null);
                    pctInputRef.current?.focus();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[13px] font-mono transition-colors cursor-pointer ${
                    isSelected ? 'bg-white/[0.08] text-slate-100 font-semibold' : 'text-slate-300 hover:bg-white/[0.04] hover:text-slate-100'
                  }`}
                >
                  <span>{formatTimeframeLabel(tf, locale)}</span>
                  {isSelected && <Check size={14} className="text-bid shrink-0" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div
        className="flex items-center gap-1.5 h-9 px-3 bg-[#0B0F17] rounded-lg border border-white/[0.06] text-xs font-mono font-semibold text-bid"
        title={t('screener.liveTooltip')}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-bid animate-pulse" />
        <span className="text-[11px] tracking-wide">LIVE</span>
        {matchedCount !== undefined && (
          <>
            <span className="text-slate-600">·</span>
            <span className="text-slate-200 font-semibold tabular-nums">{matchedCount.toLocaleString()}</span>
          </>
        )}
      </div>
    </>
  );
};
