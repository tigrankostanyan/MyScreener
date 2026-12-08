import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { FundingOiView } from '@/components/Derivatives/FundingOiView';
import { useApp, useRealtimeData } from '@/providers/AppProviders';

export const Route = createFileRoute('/_app/funding-oi')({
  component: FundingOiPage,
});

function FundingOiPage() {
  const { watchlists, blacklist, openSymbolFocus, handleToggleWatchlist, handleAddBlacklist } = useApp();
  const { tickers } = useRealtimeData();

  return (
    <FundingOiView
      tickers={tickers}
      watchlists={watchlists}
      blacklist={blacklist}
      onSelectSymbol={openSymbolFocus}
      onToggleWatchlist={handleToggleWatchlist}
      onBlacklistSymbol={(symbol) => {
        void handleAddBlacklist({ symbol, reason: 'Blacklisted from Funding/OI' });
      }}
    />
  );
}
