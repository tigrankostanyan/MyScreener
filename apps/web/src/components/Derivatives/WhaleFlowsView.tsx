'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Radar, RefreshCw } from 'lucide-react';
import type { BlacklistEntry, ExchangeId, MarketType } from '@/types/index';
import {
  fetchWhaleFlows,
  type ExchangeFlowDirection,
  type FlowVenueType,
  type WhaleExchangeFlow,
  type WhaleFlowsResponse,
} from '@/lib/api-market';
import { isSymbolBlacklisted } from '@/lib/blacklist';
import { formatVolume } from '@/lib/format';
import { useI18n } from '@/i18n';
import { SearchFilterInput, SegmentedControl } from './DerivativesShared';
import { WhaleFlowsTable } from './WhaleFlowsTable';

interface WhaleFlowsViewProps {
  blacklist?: BlacklistEntry[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
}

const MIN_USD_PRESETS = [25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000] as const;
const CEX_VENUES = ['BINANCE', 'COINBASE', 'OKX', 'BYBIT', 'KRAKEN', 'BITGET', 'GATE', 'KUCOIN', 'MEXC'] as const;
const DEX_VENUES = ['HYPERLIQUID', 'UNISWAP', '1INCH', 'CURVE', 'COWSWAP', '0X', 'DYDX'] as const;

const FLOW_EXCHANGE_MAP: Record<string, ExchangeId> = {
  BINANCE: 'BINANCE',
  OKX: 'OKX',
  BYBIT: 'BYBIT',
  KRAKEN: 'KRAKEN',
  BITGET: 'BITGET',
  GATE: 'GATE',
  KUCOIN: 'KUCOIN',
  MEXC: 'MEXC',
  HYPERLIQUID: 'HYPERLIQUID',
};

export const WhaleFlowsView: React.FC<WhaleFlowsViewProps> = React.memo(({
  blacklist = [],
  onSelectSymbol,
  onBlacklistSymbol,
}) => {
  const { t: i18n } = useI18n();
  const [venueType, setVenueType] = useState<FlowVenueType | 'ALL'>('ALL');
  const [direction, setDirection] = useState<ExchangeFlowDirection | 'ALL'>('ALL');
  const [exchange, setExchange] = useState<string>('ALL');
  const [assetQuery, setAssetQuery] = useState('');
  const [minUsd, setMinUsd] = useState<number>(50_000);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<WhaleFlowsResponse | null>(null);

  const loadFlows = useCallback(
    async (refresh = false) => {
      setLoading(true);
      try {
        const res = await fetchWhaleFlows({
          minUsd,
          direction,
          venueType,
          exchange,
          refresh,
        });
        setData(res);
      } finally {
        setLoading(false);
      }
    },
    [minUsd, direction, venueType, exchange],
  );

  useEffect(() => {
    void loadFlows(false);
    const id = window.setInterval(() => {
      void loadFlows(false);
    }, 25_000);
    return () => window.clearInterval(id);
  }, [loadFlows]);

  const visibleFlows = useMemo(() => {
    const raw = data?.flows ?? [];
    const q = assetQuery.trim().toUpperCase();
    return raw.filter((f) => {
      if (isSymbolBlacklisted({ symbol: f.asset, baseAsset: f.asset }, blacklist)) return false;
      if (q && !f.asset.toUpperCase().includes(q) && !f.exchangeName.toUpperCase().includes(q)) return false;
      return true;
    });
  }, [data?.flows, assetQuery, blacklist]);

  const summary = useMemo(() => {
    let totalInflowUsd = 0;
    let totalOutflowUsd = 0;
    let stablecoinInflowUsd = 0;
    let dexVolumeUsd = 0;
    for (const f of visibleFlows) {
      if (f.venueType === 'DEX') dexVolumeUsd += f.amountUsd;
      if (f.direction === 'INFLOW') {
        totalInflowUsd += f.amountUsd;
        if (f.isStablecoin) stablecoinInflowUsd += f.amountUsd;
      } else if (f.direction === 'OUTFLOW') {
        totalOutflowUsd += f.amountUsd;
      }
    }
    return {
      totalInflowUsd,
      totalOutflowUsd,
      netFlowUsd: totalInflowUsd - totalOutflowUsd,
      stablecoinInflowUsd,
      dexVolumeUsd,
    };
  }, [visibleFlows]);

  const handleOpenAsset = useCallback(
    (flow: WhaleExchangeFlow) => {
      if (flow.isStablecoin) return;
      const base = flow.asset === 'WBTC' ? 'BTC' : flow.asset;
      const targetExchange: ExchangeId = FLOW_EXCHANGE_MAP[flow.exchangeName] ?? 'BINANCE';
      const targetSymbol = targetExchange === 'HYPERLIQUID' ? base : `${base}USDT`;
      onSelectSymbol(targetSymbol, targetExchange, 'FUTURES');
    },
    [onSelectSymbol],
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary">
      <div className="px-4 py-3 border-b border-divider bg-card space-y-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-400">
              <Radar size={16} />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white leading-tight">{i18n('flows.title')}</h1>
              <p className="text-[11px] text-muted">{i18n('flows.subtitle')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
            <div className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider flex items-center gap-1.5">
              <ArrowDownToLine size={12} className="text-ask" />
              <span className="text-muted">{i18n('flows.stat.inflow')}:</span>
              <span className="text-ask font-bold">${formatVolume(summary.totalInflowUsd)}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider flex items-center gap-1.5">
              <ArrowUpFromLine size={12} className="text-bid" />
              <span className="text-muted">{i18n('flows.stat.outflow')}:</span>
              <span className="text-bid font-bold">${formatVolume(summary.totalOutflowUsd)}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider flex items-center gap-1.5">
              <span className="text-muted">{i18n('flows.stat.net')}:</span>
              <span className={`font-bold ${summary.netFlowUsd > 0 ? 'text-ask' : 'text-bid'}`}>
                {summary.netFlowUsd >= 0 ? '+' : '-'}${formatVolume(Math.abs(summary.netFlowUsd))}
              </span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider flex items-center gap-1.5">
              <span className="text-muted">{i18n('flows.stat.stableInflow')}:</span>
              <span className="text-accent font-bold">${formatVolume(summary.stablecoinInflowUsd)}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-primary border border-divider flex items-center gap-1.5">
              <span className="text-muted">{i18n('flows.stat.dexVol')}:</span>
              <span className="text-purple-400 font-bold">${formatVolume(summary.dexVolumeUsd)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            options={[
              { id: 'ALL', label: i18n('flows.venue.all') },
              { id: 'CEX', label: i18n('flows.venue.cex') },
              { id: 'DEX', label: i18n('flows.venue.dex') },
            ]}
            value={venueType}
            onChange={setVenueType}
          />

          <SegmentedControl
            options={[
              { id: 'ALL', label: i18n('flows.dir.all') },
              { id: 'INFLOW', label: i18n('flows.dir.inflow') },
              { id: 'OUTFLOW', label: i18n('flows.dir.outflow') },
              { id: 'EXCHANGE_TRANSFER', label: i18n('flows.dir.transfer') },
            ]}
            value={direction}
            onChange={setDirection}
          />

          <select
            value={exchange}
            onChange={(e) => setExchange(e.target.value)}
            className="h-8 bg-primary border border-divider rounded-lg px-2 text-xs text-main focus:border-accent focus:outline-none cursor-pointer"
          >
            <option value="ALL">{i18n('flows.allExchanges')}</option>
            <optgroup label="CEX">
              {CEX_VENUES.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </optgroup>
            <optgroup label="DEX / Perp-DEX">
              {DEX_VENUES.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </optgroup>
          </select>

          <SearchFilterInput
            value={assetQuery}
            onChange={setAssetQuery}
            placeholder={i18n('flows.searchPlaceholder')}
          />

          <div className="flex items-center gap-1 text-[11px] text-muted">
            <span>{i18n('flows.minUsd')}</span>
            <SegmentedControl
              options={MIN_USD_PRESETS.map((v) => ({
                id: v,
                label: `$${v >= 1_000_000 ? `${v / 1_000_000}M` : `${v / 1000}k`}`,
              }))}
              value={minUsd}
              onChange={setMinUsd}
              variant="accent"
              mono
              compact
            />
          </div>

          <button
            type="button"
            onClick={() => void loadFlows(true)}
            disabled={loading}
            className="h-8 px-2.5 rounded-lg bg-surface hover:bg-panel border border-divider text-xs text-muted hover:text-white flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            <span>{i18n('flows.refresh')}</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto min-h-0 bg-card">
        <WhaleFlowsTable
          flows={visibleFlows}
          loading={loading}
          emptyNote={data?.note}
          onOpenAsset={handleOpenAsset}
          onBlacklistSymbol={onBlacklistSymbol}
        />
      </div>

      <div className="min-h-9 py-1.5 px-4 bg-surface border-t border-divider text-xs text-muted flex items-center justify-between shrink-0">
        <span>
          {i18n('flows.footer.showing')} <strong className="text-main font-mono">{visibleFlows.length}</strong>{' '}
          {i18n('flows.footer.transfers')}
        </span>
        <span className="text-[11px] font-mono text-muted/80">
          {data?.latestBlock ? `${i18n('flows.footer.block')} #${data.latestBlock.toLocaleString()}` : ''}
        </span>
      </div>
    </div>
  );
});

WhaleFlowsView.displayName = 'WhaleFlowsView';
