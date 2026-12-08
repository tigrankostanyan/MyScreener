import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { MarketScreener } from '@/components/Screener/MarketScreener';
import { useApp, useRealtimeData } from '@/providers/AppProviders';

export const Route = createFileRoute('/_app/screener')({
  component: ScreenerPage,
});

function ScreenerPage() {
  const {
    filters,
    setFilters,
    presets,
    watchlists,
    blacklist,
    openSymbolFocus,
    handleToggleWatchlist,
    handleSavePreset,
    handleDeletePreset,
  } = useApp();
  const { tickers, activeWalls, alertTriggers } = useRealtimeData();

  return (
    <MarketScreener
      tickers={tickers}
      filters={filters}
      setFilters={setFilters}
      presets={presets}
      watchlists={watchlists}
      activeWalls={activeWalls}
      alertTriggers={alertTriggers}
      blacklist={blacklist}
      onSelectSymbol={openSymbolFocus}
      onToggleWatchlist={handleToggleWatchlist}
      onSavePreset={handleSavePreset}
      onDeletePreset={handleDeletePreset}
    />
  );
}
