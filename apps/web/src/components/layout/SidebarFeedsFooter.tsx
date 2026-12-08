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
    <div ref={feedsRef} className="relative border-t border-divider bg-primary/50 shrink-0">
      {showFeedsPopover && (
        <div className="absolute bottom-full left-2 mb-2 w-52 rounded-xl bg-surface border border-divider shadow-2xl p-2.5 z-50 animate-dropdown-in">
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-divider text-[11px] font-semibold text-main">
            <span className="flex items-center gap-1.5">
              <Activity size={12} className="text-accent" />
              {t('nav.exchangeFeeds')}
            </span>
            <span className="font-mono text-muted">
              {connectedCount}/{totalConfigured}
            </span>
          </div>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {configuredConnectors.map((c) => (
              <div key={c.exchange} className="flex items-center justify-between text-[11px] py-0.5">
                <span className="flex items-center gap-1.5 text-main truncate">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      c.connected
                        ? 'bg-bid'
                        : c.status === 'RECONNECTING'
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-muted/50'
                    }`}
                  />
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="font-mono text-muted shrink-0 ml-2">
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
        className={`w-full h-11 px-3 text-xs text-muted hover:text-main hover:bg-surface/60 transition-colors cursor-pointer flex items-center ${
          isCompact ? 'justify-center' : 'justify-between'
        }`}
        title={t('nav.liveFeedsTitle', {
          status: totalConfigured > 0 ? `${connectedCount}/${totalConfigured}` : t('nav.connecting'),
        })}
      >
        <span className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              allLive ? 'bg-bid' : connectedCount > 0 ? 'bg-amber-400' : 'bg-muted/50'
            }`}
          />
          {!isCompact && <span className="font-medium whitespace-nowrap">{t('nav.liveFeeds')}</span>}
        </span>
        {!isCompact && (
          <span className="font-mono tabular-nums text-main font-semibold text-xs">
            {totalConfigured > 0 ? `${connectedCount}/${totalConfigured}` : t('nav.connecting')}
          </span>
        )}
      </button>
    </div>
  );
};
