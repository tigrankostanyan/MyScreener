import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { WhaleFlowsView } from '@/components/Derivatives/WhaleFlowsView';
import { useApp } from '@/providers/AppProviders';

export const Route = createFileRoute('/_app/whales')({
  component: WhalesPage,
});

function WhalesPage() {
  const { blacklist, openSymbolFocus, handleAddBlacklist } = useApp();

  return (
    <WhaleFlowsView
      blacklist={blacklist}
      onSelectSymbol={openSymbolFocus}
      onBlacklistSymbol={(symbol) => {
        void handleAddBlacklist({ symbol, reason: 'Blacklisted from Whale Flows' });
      }}
    />
  );
}
