import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { TradingTerminal } from '@/components/Trading/TradingTerminal';

export const Route = createFileRoute('/_app/trading')({
  component: TradingPage,
});

function TradingPage() {
  return <TradingTerminal />;
}
