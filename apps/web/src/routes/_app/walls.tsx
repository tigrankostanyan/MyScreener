import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { WallMonitor } from '@/components/Walls/WallMonitor';
import { useApp, useActiveWalls } from '@/providers/AppProviders';

export const Route = createFileRoute('/_app/walls')({
  component: WallsPage,
});

function WallsPage() {
  const {
    minVolumeUsd,
    maxDistancePercent,
    crossExchangeAggregation,
    blacklist,
    handleAddBlacklist,
    handleUpdateMinVolume,
    handleUpdateMaxDistance,
    handleToggleAggregation,
    openSymbolFocus,
  } = useApp();
  const activeWalls = useActiveWalls();

  return (
    <WallMonitor
      walls={activeWalls}
      blacklist={blacklist}
      onSelectSymbol={openSymbolFocus}
      onBlacklistSymbol={(symbol) => {
        void handleAddBlacklist({ symbol, reason: 'Blacklisted from Walls' });
      }}
      crossExchangeAggregation={crossExchangeAggregation}
      onToggleAggregation={handleToggleAggregation}
      minVolumeUsd={minVolumeUsd}
      onUpdateMinVolume={handleUpdateMinVolume}
      maxDistancePercent={maxDistancePercent}
      onUpdateMaxDistance={handleUpdateMaxDistance}
    />
  );
}
