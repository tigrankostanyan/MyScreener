import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { SpikesView } from '@/components/Derivatives/SpikesView';
import { useApp, useRealtimeData } from '@/providers/AppProviders';

export const Route = createFileRoute('/_app/spikes')({
  component: SpikesPage,
});

function SpikesPage() {
  const { watchlists, blacklist, openSymbolFocus, handleToggleWatchlist, handleAddBlacklist } = useApp();
  const { tickers } = useRealtimeData();

  return (
    <SpikesView
      tickers={tickers}
      watchlists={watchlists}
      blacklist={blacklist}
      onSelectSymbol={openSymbolFocus}
      onToggleWatchlist={handleToggleWatchlist}
      onBlacklistSymbol={(symbol) => {
        void handleAddBlacklist({ symbol, reason: 'Blacklisted from Spikes' });
      }}
    />
  );
}
