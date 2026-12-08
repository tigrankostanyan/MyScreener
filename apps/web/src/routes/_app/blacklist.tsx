import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { BlacklistManager } from '@/components/Blacklist/BlacklistManager';
import { useApp } from '@/providers/AppProviders';
import type { BlacklistEntry } from '@/types/index';

export const Route = createFileRoute('/_app/blacklist')({
  component: BlacklistPage,
});

function BlacklistPage() {
  const { blacklist, handleAddBlacklist, handleRemoveBlacklist } = useApp();

  const handleAddEntryVoid = async (entry: Omit<BlacklistEntry, 'id' | 'addedAt'>) => {
    await handleAddBlacklist(entry);
  };

  return (
    <BlacklistManager
      entries={blacklist}
      onAddEntry={handleAddEntryVoid}
      onRemoveEntry={handleRemoveBlacklist}
    />
  );
}
