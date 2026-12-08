import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { SettingsView } from '@/components/Settings/SettingsView';
import { useApp } from '@/providers/AppProviders';
import { useI18n } from '@/i18n';
import type { UserSettings } from '@/types/index';

export const Route = createFileRoute('/_app/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  const { settings, connectors, presets, handleSaveSettings, handleRefreshHealth } = useApp();
  const { t } = useI18n();

  if (!settings) {
    return (
      <div className="flex-1 flex items-center justify-center bg-primary">
        <div className="text-xs text-muted">{t('settings.loading')}</div>
      </div>
    );
  }

  const handleSaveSettingsVoid = async (patch: Partial<UserSettings>) => {
    await handleSaveSettings(patch);
  };

  const handleRefreshHealthVoid = async () => {
    await handleRefreshHealth();
  };

  return (
    <SettingsView
      settings={settings}
      connectors={connectors}
      presets={presets}
      onSaveSettings={handleSaveSettingsVoid}
      onRefreshHealth={handleRefreshHealthVoid}
    />
  );
}
