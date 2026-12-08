import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { WatchlistView } from '@/components/Watchlists/WatchlistView';
import { useApp, useRealtimeData } from '@/providers/AppProviders';
import { addWatchlistItem, removeWatchlistItem } from '@/lib/api';
import type { ExchangeId, MarketType } from '@/types/index';

export const Route = createFileRoute('/_app/watchlists')({
  component: WatchlistsPage,
});

function WatchlistsPage() {
  const { watchlists, openSymbolFocus, refreshWatchlists } = useApp();
  const { tickers } = useRealtimeData();

  const handleRemoveItem = async (watchlistId: string, symbol: string, exchange: string, marketType: string) => {
    try {
      await removeWatchlistItem(watchlistId, {
        symbol,
        exchange: exchange as ExchangeId,
        marketType: marketType as MarketType,
      });
      await refreshWatchlists();
    } catch (err) {
      console.error('Watchlist remove failed:', err);
    }
  };

  const handleAddItem = async (watchlistId: string, symbol: string, exchange: string, marketType: string) => {
    try {
      await addWatchlistItem(watchlistId, {
        symbol,
        exchange: exchange as ExchangeId,
        marketType: marketType as MarketType,
      });
      await refreshWatchlists();
    } catch (err) {
      console.error('Watchlist add failed:', err);
    }
  };

  return (
    <WatchlistView
      watchlists={watchlists}
      tickers={tickers}
      onSelectSymbol={openSymbolFocus}
      onRemoveItem={handleRemoveItem}
      onAddItem={handleAddItem}
    />
  );
}
