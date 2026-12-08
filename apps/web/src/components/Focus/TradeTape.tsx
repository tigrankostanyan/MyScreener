import React from 'react';
import type { Trade } from '@/types/index';
import { formatUsd, formatAmount } from '@/lib/format';
import { useI18n } from '@/i18n';

interface TradeTapeProps {
  trades: Trade[];
}

export const TradeTape: React.FC<TradeTapeProps> = ({ trades }) => {
  const { t, locale } = useI18n();
  return (
    <div className="h-44 border-t border-divider flex flex-col bg-card">
      <div className="p-2 border-b border-divider flex items-center justify-between text-[11px] font-bold text-muted uppercase">
        <span>{t('tradeTape.title')}</span>
        <span className="text-[10px] text-muted">{t('tradeTape.liveTicks')}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2 divide-y divide-divider font-mono text-[10px]">
        {trades.length === 0 ? (
          <div className="p-4 text-center text-muted text-xs">{t('tradeTape.waiting')}</div>
        ) : (
          trades.slice(0, 12).map((trItem) => (
            <div key={trItem.id} className="py-1 flex items-center justify-between">
              <span className={`font-bold ${trItem.side === 'BUY' ? 'text-bid' : 'text-ask'}`}>
                {formatUsd(trItem.price)}
              </span>
              <span className="text-main">{formatAmount(trItem.amount)}</span>
              <span className="text-muted">
                {new Date(trItem.timestamp).toLocaleTimeString(locale === 'ru' ? 'ru-RU' : 'en-US')}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
