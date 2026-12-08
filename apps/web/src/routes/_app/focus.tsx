import React from 'react';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { SymbolFocusView } from '@/components/Focus/SymbolFocusView';
import { useApp, useRealtimeData } from '@/providers/AppProviders';
import { useI18n } from '@/i18n';
import type { ExchangeId, MarketType } from '@/types/index';

export const Route = createFileRoute('/_app/focus')({
  validateSearch: (search: Record<string, unknown>) => ({
    sym: typeof search.sym === 'string' ? search.sym : '',
    ex: (typeof search.ex === 'string' && search.ex ? search.ex : 'BINANCE') as ExchangeId,
    mt: (typeof search.mt === 'string' && search.mt ? search.mt : 'SPOT') as MarketType,
  }),
  component: FocusPage,
});

function FocusContent() {
  const { t } = useI18n();
  const router = useRouter();
  const { sym, ex, mt } = Route.useSearch();

  const { isSymbolWatchlisted, handleToggleWatchlist, openSymbolFocus } = useApp();
  const { tickers, alertTriggers } = useRealtimeData();

  let symbol = sym;
  let exchange = ex;
  let marketType = mt;

  if (!symbol && tickers.length > 0) {
    const defaultTicker = tickers.find((t) => t.symbol === 'BTCUSDT') || [...tickers].sort((a, b) => b.volumeUsd - a.volumeUsd)[0];
    if (defaultTicker) {
      symbol = defaultTicker.symbol;
      exchange = defaultTicker.exchange;
      marketType = defaultTicker.marketType;
    }
  }

  if (!symbol) {
    return (
      <div className="flex-1 flex items-center justify-center bg-primary">
        <div className="text-xs text-muted animate-pulse">{t('focus.initializing')}</div>
      </div>
    );
  }

  return (
    <SymbolFocusView
      symbol={symbol}
      exchange={exchange}
      marketType={marketType}
      onBack={() => router.navigate({ to: '/screener' })}
      onSelectSymbol={openSymbolFocus}
      allTickers={tickers}
      alertTriggers={alertTriggers}
      onToggleWatchlist={(sym, ex, mt) => {
        handleToggleWatchlist(sym, ex as ExchangeId, mt as MarketType).catch(() => {});
      }}
      isWatchlisted={isSymbolWatchlisted(symbol, exchange, marketType)}
    />
  );
}

function FocusPage() {
  return <FocusContent />;
}
