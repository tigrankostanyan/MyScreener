import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { LiquidationsView } from '@/components/Derivatives/LiquidationsView';
import { useApp } from '@/providers/AppProviders';

export const Route = createFileRoute('/_app/liquidations')({
  component: LiquidationsPage,
});

function LiquidationsPage() {
  const { openSymbolFocus } = useApp();

  return <LiquidationsView onSelectSymbol={openSymbolFocus} />;
}
