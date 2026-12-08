import React, { useEffect, useRef, useState } from 'react';
import { Activity } from 'lucide-react';
import { useI18n } from '@/i18n';

interface FeedConnector {
  exchange: string;
  name: string;
  connected: boolean;
  status: string;
  pingMs?: number | null;
}

interface SidebarFeedsFooterProps {
  connectors: FeedConnector[];
  isCompact: boolean;
}

export const SidebarFeedsFooter: React.FC<SidebarFeedsFooterProps> = ({
  connectors,
  isCompact,
}) => {
  const { t } = useI18n();
  const [showFeedsPopover, setShowFeedsPopover] = useState(false);
  const feedsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showFeedsPopover) return;
    const onOutside = (e: MouseEvent) => {
      if (feedsRef.current && !feedsRef.current.contains(e.target as Node)) {
        setShowFeedsPopover(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [showFeedsPopover]);

  const configuredConnectors = connectors.filter((c) => c.status !== 'NOT_CONFIGURED');
  const connectedCount = configuredConnectors.filter((c) => c.connected).length;
  const totalConfigured = configuredConnectors.length;
  const allLive = totalConfigured > 0 && connectedCount === totalConfigured;

  return (
    <div ref={feedsRef} className="relative shrink-0">
      {showFeedsPopover && (
        <div className="absolute bottom-full left-2 mb-2 w-56 rounded-xl bg-[#111827] border border-white/[0.08] shadow-2xl p-3 z-50 animate-dropdown-in">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.06] text-xs font-semibold text-slate-200">
            <span className="flex items-center gap-1.5">
              <Activity size={13} className="text-accent" />
              {t('nav.exchangeFeeds')}
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {connectedCount}/{totalConfigured}
            </span>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {configuredConnectors.map((c) => (
              <div key={c.exchange} className="flex items-center justify-between text-xs py-0.5">
                <span className="flex items-center gap-2 text-slate-200 truncate">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      c.connected
                        ? 'bg-bid'
                        : c.status === 'RECONNECTING'
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-slate-600'
                    }`}
                  />
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="font-mono tabular-nums text-slate-400 shrink-0 ml-2">
                  {c.connected
                    ? c.pingMs
                      ? `${c.pingMs}ms`
                      : t('nav.statusLive')
                    : c.status === 'RECONNECTING'
                      ? t('nav.statusReconnecting')
                      : t('nav.statusDisconnected')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setShowFeedsPopover((v) => !v)}
        className={`w-full h-11 px-3.5 text-[13px] text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] transition-colors cursor-pointer flex items-center ${
          isCompact ? 'justify-center' : 'justify-between'
        }`}
        title={t('nav.liveFeedsTitle', {
          status: totalConfigured > 0 ? `${connectedCount}/${totalConfigured}` : t('nav.connecting'),
        })}
      >
        <span className="flex items-center gap-2.5">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              allLive ? 'bg-bid' : connectedCount > 0 ? 'bg-amber-400' : 'bg-slate-600'
            }`}
          />
          {!isCompact && <span className="font-medium whitespace-nowrap">{t('nav.liveFeeds')}</span>}
        </span>
        {!isCompact && (
          <span className="font-mono tabular-nums text-slate-200 font-semibold text-xs">
            {totalConfigured > 0 ? `${connectedCount}/${totalConfigured}` : t('nav.connecting')}
          </span>
        )}
      </button>
    </div>
  );
};
