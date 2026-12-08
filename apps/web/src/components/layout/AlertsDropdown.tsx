import React from 'react';
import { Bell, CheckCheck, ExternalLink, ArrowRight } from 'lucide-react';
import type { AlertTrigger } from '@/types/index';
import { formatPrice } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/IconButton';
import { useI18n } from '@/i18n';

interface AlertsDropdownProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  open: boolean;
  onToggle: () => void;
  unreadAlerts: AlertTrigger[];
  onAlertClick: (alert: AlertTrigger) => void;
  onMarkAllRead: (e: React.MouseEvent) => void;
  onViewAll: () => void;
}

export const AlertsDropdown: React.FC<AlertsDropdownProps> = ({
  containerRef,
  open,
  onToggle,
  unreadAlerts,
  onAlertClick,
  onMarkAllRead,
  onViewAll,
}) => {
  const { t } = useI18n();

  return (
    <div ref={containerRef} className="relative z-[9999]">
      <IconButton
        onClick={onToggle}
        title={t('controls.alertNotifications')}
        className="relative"
        icon={
          <>
            <Bell size={15} />
            {unreadAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 px-1 min-w-4 h-4 bg-ask text-white rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center">
                {unreadAlerts.length}
              </span>
            )}
          </>
        }
      />

      {open && (
        <div
          data-dropdown="alerts"
          className="absolute right-0 mt-2 w-80 sm:w-96 bg-card border border-divider rounded-xl shadow-2xl z-[9999] overflow-hidden animate-dropdown-in"
        >
          <div className="px-3.5 py-2.5 border-b border-divider flex items-center justify-between bg-surface">
            <div className="flex items-center space-x-2">
              <span className="font-bold text-main text-xs">{t('controls.realtimeAlertFeed')}</span>
              <Badge tone="blue" size="sm">
                {t('controls.unreadCount', { count: unreadAlerts.length })}
              </Badge>
            </div>
            {unreadAlerts.length > 0 && (
              <button
                onClick={onMarkAllRead}
                className="flex items-center space-x-1 text-xs text-muted hover:text-accent font-medium transition cursor-pointer"
                title={t('controls.markAllReadTitle')}
              >
                <CheckCheck size={13} />
                <span>{t('controls.markAllRead')}</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-divider">
            {unreadAlerts.length === 0 ? (
              <div className="p-8 text-center text-muted text-xs flex flex-col items-center justify-center space-y-2">
                <Bell size={24} className="text-muted/50" />
                <p className="font-medium text-main">{t('controls.noUnreadAlerts')}</p>
                <p className="text-xs text-muted">{t('controls.noUnreadAlertsDesc')}</p>
              </div>
            ) : (
              unreadAlerts.slice(0, 15).map((alert) => (
                <div
                  key={alert.id}
                  onClick={() => onAlertClick(alert)}
                  className="p-3 hover:bg-surface cursor-pointer transition text-xs group relative"
                  title={t('controls.alertClickTitle')}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-bold text-accent group-hover:underline flex items-center space-x-1">
                        <span>{alert.symbol}</span>
                        <ExternalLink size={11} className="opacity-0 group-hover:opacity-100 transition-opacity text-accent" />
                      </span>
                      {alert.exchange && <Badge tone="neutral" size="sm">{alert.exchange}</Badge>}
                    </div>
                    <span className="text-[11px] text-muted font-mono">
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="text-main text-xs mb-1 font-normal leading-relaxed">{alert.message}</div>
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="truncate max-w-[190px]">{t('controls.rulePrefix', { name: alert.ruleName })}</span>
                    {alert.triggerPrice && (
                      <span className="font-mono text-accent font-bold">
                        {`$${formatPrice(alert.triggerPrice)}`}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-2.5 bg-surface border-t border-divider flex items-center justify-between">
            <button
              onClick={onViewAll}
              className="w-full flex items-center justify-center space-x-1.5 text-xs text-accent hover:text-cyan font-semibold transition py-1.5 rounded-lg hover:bg-panel/60 cursor-pointer"
            >
              <span>{t('controls.viewAllAlerts')}</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
