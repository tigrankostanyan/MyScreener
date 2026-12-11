import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { ArbitrageView } from '@/components/Derivatives/ArbitrageView';
import { useApp, useRealtimeData } from '@/providers/AppProviders';

export const Route = createFileRoute('/_app/arbitrage')({
  component: ArbitragePage,
});

function ArbitragePage() {
  const { openSymbolFocus, blacklist, tickersLoading, handleAddBlacklist } = useApp();
  const { tickers } = useRealtimeData();

  return (
    <ArbitrageView
      tickers={tickers}
      isLoading={tickersLoading}
      blacklist={blacklist}
      onSelectSymbol={openSymbolFocus}
      onBlacklistSymbol={(symbol) => {
        void handleAddBlacklist({ symbol, reason: 'Blacklisted from Arbitrage' });
      }}
    />
  );
}
