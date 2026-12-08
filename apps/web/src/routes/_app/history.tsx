import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { HistoricalWallsView } from '@/components/History/HistoricalWallsView';

export const Route = createFileRoute('/_app/history')({
  component: HistoryPage,
});

function HistoryPage() {
  return <HistoricalWallsView />;
}
