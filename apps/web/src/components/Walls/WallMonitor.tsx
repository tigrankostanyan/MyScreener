import React, { useEffect, useMemo, useState } from 'react';
import { Layers, ShieldCheck } from 'lucide-react';
import type { BlacklistEntry, DetectedWall, ExchangeId, MarketType } from '@/types/index';
import { isSymbolBlacklisted } from '@/lib/blacklist';
import { Toggle } from '@/components/ui/Toggle';
import { PageHeader } from '@/components/ui/PageHeader';
import { useI18n } from '@/i18n';
import { WallFiltersBar, type WallStats } from './WallFiltersBar';
import { WallTable } from './WallTable';

interface WallMonitorProps {
  walls: DetectedWall[];
  blacklist?: BlacklistEntry[];
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
  onBlacklistSymbol?: (symbol: string) => void;
  crossExchangeAggregation: boolean;
  onToggleAggregation: (val: boolean) => void;
  minVolumeUsd: number;
  onUpdateMinVolume: (val: number) => void;
  maxDistancePercent: number;
  onUpdateMaxDistance: (val: number) => void;
}

const WallMonitorComponent: React.FC<WallMonitorProps> = ({
  walls,
  blacklist = [],
  onSelectSymbol,
  onBlacklistSymbol,
  crossExchangeAggregation,
  onToggleAggregation,
  minVolumeUsd,
  onUpdateMinVolume,
  maxDistancePercent,
  onUpdateMaxDistance,
}) => {
  const { t } = useI18n();

  const [marketTypeFilter, setMarketTypeFilter] = useState<'ALL' | MarketType>('ALL');
  const [selectedExchanges, setSelectedExchanges] = useState<ExchangeId[]>([]);
  const [maxVolumeUsd, setMaxVolumeUsd] = useState<number | undefined>(undefined);
  const [localBlacklist, setLocalBlacklist] = useState<string[]>([]);
  const [blacklistInput, setBlacklistInput] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [hideHighSpoof, setHideHighSpoof] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const toggleExchange = (ex: ExchangeId) => {
    setSelectedExchanges((prev) => (prev.includes(ex) ? prev.filter((x) => x !== ex) : [...prev, ex]));
  };

  const addLocalBlacklist = () => {
    const clean = blacklistInput.trim().toUpperCase();
    if (!clean) return;
    setLocalBlacklist((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setBlacklistInput('');
  };

  const removeLocalBlacklist = (sym: string) => {
    setLocalBlacklist((prev) => prev.filter((s) => s !== sym));
  };

  const resetWallFilters = () => {
    setMarketTypeFilter('ALL');
    setSelectedExchanges([]);
    setMaxVolumeUsd(undefined);
    setLocalBlacklist([]);
    setBlacklistInput('');
    onUpdateMinVolume(100_000);
  };

  const filteredWalls = useMemo(() => {
    const exSet = selectedExchanges.length > 0 ? new Set(selectedExchanges) : null;
    const localBlSet = localBlacklist.length > 0 ? new Set(localBlacklist) : null;

    const out: DetectedWall[] = [];
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (!crossExchangeAggregation && w.isAggregated) continue;
      if (marketTypeFilter !== 'ALL' && w.marketType !== marketTypeFilter) continue;
      if (exSet && !exSet.has(w.exchange)) continue;
      if (w.volumeUsd < minVolumeUsd) continue;
      if (maxVolumeUsd !== undefined && w.volumeUsd > maxVolumeUsd) continue;
      if (w.distancePercent > maxDistancePercent) continue;
      if (hideHighSpoof && w.spoofRisk === 'HIGH') continue;

      if (localBlSet) {
        const symUp = w.symbol.toUpperCase();
        let blocked = localBlSet.has(symUp);
        if (!blocked) {
          for (const bl of localBlSet) {
            if (symUp.startsWith(bl)) {
              blocked = true;
              break;
            }
          }
        }
        if (blocked) continue;
      }

      if (blacklist.length > 0 && isSymbolBlacklisted({ symbol: w.symbol, exchange: w.exchange }, blacklist)) {
        continue;
      }

      out.push(w);
    }
    return out;
  }, [
    walls,
    minVolumeUsd,
    maxVolumeUsd,
    maxDistancePercent,
    crossExchangeAggregation,
    marketTypeFilter,
    selectedExchanges,
    localBlacklist,
    blacklist,
    hideHighSpoof,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '1') {
        setMarketTypeFilter('ALL');
      } else if (e.key === '2') {
        setMarketTypeFilter('FUTURES');
      } else if (e.key === '3') {
        setMarketTypeFilter('SPOT');
      } else if (e.key === 'h' || e.key === 'H') {
        setHideHighSpoof((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        resetWallFilters();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(filteredWalls.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Enter' && selectedIndex >= 0 && selectedIndex < filteredWalls.length) {
        const w = filteredWalls[selectedIndex];
        onSelectSymbol(w.symbol, w.exchange, w.marketType);
      } else if (e.key === 'Escape') {
        setSelectedIndex(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filteredWalls, selectedIndex, onSelectSymbol]);

  const stats: WallStats = useMemo(() => {
    let bidCount = 0;
    let askCount = 0;
    let bidVolume = 0;
    let askVolume = 0;
    let confirmedCount = 0;
    let formingCount = 0;
    for (let i = 0; i < filteredWalls.length; i++) {
      const w = filteredWalls[i];
      if (w.side === 'BID') {
        bidCount++;
        bidVolume += w.volumeUsd;
      } else {
        askCount++;
        askVolume += w.volumeUsd;
      }
      if (w.state === 'CONFIRMED') confirmedCount++;
      else if (w.state === 'FORMING') formingCount++;
    }
    return {
      total: filteredWalls.length,
      totalVolume: bidVolume + askVolume,
      bidCount,
      askCount,
      bidVolume,
      askVolume,
      confirmedCount,
      formingCount,
    };
  }, [filteredWalls]);

  const hasCustomFilters =
    marketTypeFilter !== 'ALL' ||
    selectedExchanges.length > 0 ||
    maxVolumeUsd !== undefined ||
    localBlacklist.length > 0;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary select-none">
      <div className="flex-none">
        <PageHeader
          icon={<Layers size={18} />}
          title={t('walls.title')}
          subtitle={t('walls.subtitle')}
          actions={
            <div className="flex items-center gap-2">
              <div
                className="flex items-center gap-2.5 bg-surface px-3 py-1.5 rounded-md border border-divider"
                title="Hotkey: H — Hide walls flagged as HIGH spoof risk (RAPID_CANCEL)"
              >
                <ShieldCheck size={14} className={hideHighSpoof ? 'text-bid' : 'text-muted'} />
                <div className="text-right">
                  <div className="text-xs font-semibold text-main leading-tight">Anti-MM</div>
                  <div className="text-[10px] text-muted">Hide spoofs [H]</div>
                </div>
                <Toggle checked={hideHighSpoof} onChange={setHideHighSpoof} ariaLabel="Anti-MM spoof filter" />
              </div>
              <div className="flex items-center gap-3 bg-surface px-3 py-1.5 rounded-md border border-divider">
                <div className="text-right">
                  <div className="text-xs font-semibold text-main leading-tight">{t('walls.crossExchange')}</div>
                  <div className="text-[10px] text-muted">{t('walls.crossExchangeDesc')}</div>
                </div>
                <Toggle checked={crossExchangeAggregation} onChange={onToggleAggregation} ariaLabel={t('walls.crossExchange')} />
              </div>
            </div>
          }
        />
      </div>

      <WallFiltersBar
        stats={stats}
        marketTypeFilter={marketTypeFilter}
        onChangeMarketType={setMarketTypeFilter}
        minVolumeUsd={minVolumeUsd}
        onUpdateMinVolume={onUpdateMinVolume}
        maxVolumeUsd={maxVolumeUsd}
        onChangeMaxVolume={setMaxVolumeUsd}
        maxDistancePercent={maxDistancePercent}
        onUpdateMaxDistance={onUpdateMaxDistance}
        selectedExchanges={selectedExchanges}
        onToggleExchange={toggleExchange}
        localBlacklist={localBlacklist}
        blacklistInput={blacklistInput}
        onChangeBlacklistInput={setBlacklistInput}
        onAddLocalBlacklist={addLocalBlacklist}
        onRemoveLocalBlacklist={removeLocalBlacklist}
        showAdvancedFilters={showAdvancedFilters}
        onToggleAdvancedFilters={() => setShowAdvancedFilters((v) => !v)}
        hasCustomFilters={hasCustomFilters}
        onResetFilters={resetWallFilters}
      />

      <WallTable
        walls={filteredWalls}
        selectedIndex={selectedIndex}
        onSelectSymbol={onSelectSymbol}
        onBlacklistSymbol={onBlacklistSymbol}
      />
    </div>
  );
};

export const WallMonitor = React.memo(WallMonitorComponent);
