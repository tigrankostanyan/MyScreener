import React, { useMemo } from 'react';
import type { Trade } from '@/types/index';
import { formatAmount } from '@/lib/format';
import { useI18n } from '@/i18n';

interface TradeTapeProps {
  trades: Trade[];
}

function inferTradeDecimals(trades: Trade[]): number {
  let minStep = Infinity;
  let refPx = trades[0]?.price || 0;
  for (let i = 1; i < Math.min(trades.length, 20); i++) {
    const diff = Math.abs(trades[i].price - trades[i - 1].price);
    if (diff > 1e-12 && diff < minStep) minStep = diff;
  }
  if (Number.isFinite(minStep) && minStep > 0) {
    const dec = Math.ceil(-Math.log10(minStep) - 1e-9);
    return Math.max(2, Math.min(8, dec));
  }
  if (refPx >= 1000) return 2;
  if (refPx >= 10) return 3;
  if (refPx >= 1) return 4;
  if (refPx >= 0.01) return 5;
  return 7;
}

export const TradeTape: React.FC<TradeTapeProps> = ({ trades }) => {
  const { t, locale } = useI18n();
  const priceDecimals = useMemo(() => inferTradeDecimals(trades), [trades]);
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
                ${trItem.price.toLocaleString('en-US', { minimumFractionDigits: priceDecimals, maximumFractionDigits: priceDecimals })}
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
