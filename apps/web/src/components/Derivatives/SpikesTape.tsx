'use client';

import React from 'react';
import { Clock } from 'lucide-react';
import type { BlacklistEntry, ExchangeId, MarketType } from '@/types/index';
import { EXCHANGE_LABELS } from '@/lib/constants';
import { formatPrice, formatSignedPercent } from '@/lib/format';
import { isSymbolBlacklisted } from '@/lib/blacklist';
import { useI18n } from '@/i18n';
import type { SpikeLogEvent, SpikeTf } from './spikesUtils';

interface SpikesTapeProps {
  recentLog: SpikeLogEvent[];
  blacklist: BlacklistEntry[];
  minSpikeStr: string;
  timeframe: SpikeTf;
  onClear: () => void;
  onSelectSymbol: (symbol: string, exchange: ExchangeId, marketType: MarketType) => void;
}

export const SpikesTape: React.FC<SpikesTapeProps> = React.memo(({
  recentLog,
  blacklist,
  minSpikeStr,
  timeframe,
  onClear,
  onSelectSymbol,
}) => {
  const { t: i18n, locale } = useI18n();

  return (
    <aside className="w-full lg:w-72 border-t lg:border-t-0 lg:border-l border-divider bg-surface/40 flex flex-col shrink-0 max-h-56 lg:max-h-none">
      <div className="px-3 py-2 border-b border-divider flex items-center justify-between text-xs font-semibold text-white">
        <span className="flex items-center gap-1.5">
          <Clock size={13} className="text-amber-400" />
          {i18n('spikes.tape.title')}
        </span>
        {recentLog.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] text-muted hover:text-white cursor-pointer"
          >
            {i18n('spikes.tape.clear')}
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-divider/50 font-mono text-[11px] tabular-nums">
        {recentLog.length === 0 ? (
          <div className="p-4 text-center text-muted text-xs font-sans">
            {i18n('spikes.tape.waiting', { min: minSpikeStr || '0', tf: timeframe })}
          </div>
        ) : (
          recentLog
            .filter((ev) => !isSymbolBlacklisted({ symbol: ev.symbol, exchange: ev.exchange }, blacklist))
            .map((ev) => {
              const isPump = ev.movePct >= 0;
              const timeStr = new Date(ev.detectedAt).toLocaleTimeString(locale === 'ru' ? 'ru-RU' : undefined, {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectSymbol(ev.symbol, ev.exchange, ev.marketType)}
                  className="w-full px-3 py-2 hover:bg-surface/80 transition text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white truncate">{ev.symbol}</span>
                      <span className="text-[10px] text-muted">{EXCHANGE_LABELS[ev.exchange]}</span>
                    </div>
                    <div className="text-[10px] text-muted">
                      {timeStr} · ${formatPrice(ev.price)}
                    </div>
                  </div>
                  <span className={`font-bold shrink-0 ${isPump ? 'text-bid' : 'text-ask'}`}>
                    {formatSignedPercent(ev.movePct)}
                  </span>
                </button>
              );
            })
        )}
      </div>
    </aside>
  );
});

SpikesTape.displayName = 'SpikesTape';
