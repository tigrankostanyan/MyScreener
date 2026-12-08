import React from 'react';
import { Radio, RefreshCw } from 'lucide-react';
import type { ConnectorStatus, ExchangeId } from '@/types/index';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Card } from '@/components/ui/Card';
import { useI18n } from '@/i18n';

interface ExchangeConnectorsTableProps {
  connectors: ConnectorStatus[];
  enabledExchanges: ExchangeId[];
  onToggleExchange: (ex: ExchangeId) => void;
  onRefreshHealth: () => Promise<void>;
}

export const ExchangeConnectorsTable: React.FC<ExchangeConnectorsTableProps> = ({
  connectors,
  enabledExchanges,
  onToggleExchange,
  onRefreshHealth,
}) => {
  const { t, locale } = useI18n();

  const statusLabel = (c: ConnectorStatus) => {
    if (c.connected) return t('settings.exchanges.statusConnected');
    if (c.status === 'NOT_CONFIGURED') return t('settings.exchanges.statusNotConfigured');
    if (c.status === 'RECONNECTING') return t('settings.exchanges.statusReconnecting');
    if (c.status === 'ERROR') return t('settings.exchanges.statusError');
    return c.status || t('settings.exchanges.statusDisconnected');
  };

  return (
    <Card className="overflow-hidden">
      <SectionHeader
        variant="panel"
        icon={<Radio size={14} className="text-accent" />}
        title={t('settings.exchanges.title')}
        actions={
          <button
            onClick={onRefreshHealth}
            className="p-1 rounded hover:bg-panel text-muted hover:text-white transition"
            title={t('settings.exchanges.refreshHealth')}
          >
            <RefreshCw size={13} />
          </button>
        }
      />

      <table className="w-full text-left border-collapse text-xs">
        <thead className="bg-card text-[10px] font-bold text-muted uppercase tracking-wider">
          <tr>
            <th className="py-2.5 px-4">{t('settings.exchanges.colExchange')}</th>
            <th className="py-2.5 px-4">{t('settings.exchanges.colCategory')}</th>
            <th className="py-2.5 px-4">{t('settings.exchanges.colStatus')}</th>
            <th className="py-2.5 px-4 text-right">{t('settings.exchanges.colPing')}</th>
            <th className="py-2.5 px-4 text-right">{t('settings.exchanges.colTickers')}</th>
            <th className="py-2.5 px-4 text-center">{t('settings.exchanges.colToggle')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-divider font-mono text-[11px]">
          {connectors.map((c) => {
            const isEnabled = enabledExchanges.includes(c.exchange);
            return (
              <tr key={c.exchange} className="hover:bg-surface/80 transition-colors">
                <td className="py-3 px-4 font-bold text-white font-sans">{c.name}</td>
                <td className="py-3 px-4 text-muted">
                  {c.exchange === 'STOCK_EXCHANGE' ? t('settings.exchanges.catStocks') : t('settings.exchanges.catCrypto')}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold inline-flex items-center w-max border ${
                      c.connected
                        ? 'bg-bid/10 text-bid border-bid/25'
                        : c.status === 'RECONNECTING'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                        : c.status === 'ERROR'
                        ? 'bg-ask/10 text-ask border-ask/25'
                        : 'bg-panel text-muted border-divider'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                        c.connected
                          ? 'bg-bid'
                          : c.status === 'RECONNECTING'
                          ? 'bg-amber-400 animate-pulse'
                          : c.status === 'ERROR'
                          ? 'bg-ask'
                          : 'bg-muted/40'
                      }`}
                    />
                    {statusLabel(c)}
                  </span>
                </td>
                <td className="py-3 px-4 text-right text-main tabular-nums">
                  {c.pingMs ? t('settings.exchanges.pingMs', { ms: c.pingMs }) : '--'}
                </td>
                <td className="py-3 px-4 text-right text-accent font-semibold tabular-nums">
                  {c.subscribedSymbolsCount.toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US')}
                </td>
                <td className="py-3 px-4 text-center">
                  <button
                    onClick={() => onToggleExchange(c.exchange)}
                    className={`px-3 py-1 rounded text-xs font-bold transition border cursor-pointer ${
                      isEnabled
                        ? 'bg-accent/20 text-[#24C4E8] border-[#24C4E8]/50 hover:bg-accent/30'
                        : 'bg-primary text-muted border-divider hover:text-white hover:border-[#168FD6]/40'
                    }`}
                  >
                    {isEnabled ? t('settings.exchanges.enabled') : t('settings.exchanges.muted')}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
};
