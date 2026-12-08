import React, { useState, useEffect } from 'react';
import { Settings, Save, Layers, Shield, Sliders, Send, Database, Loader2, Check } from 'lucide-react';
import type { ConnectorStatus, ExchangeId, SavedFilterPreset, UserSettings } from '@/types/index';
import { fetchIntegrationsStatus } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { useI18n, type TranslationKey } from '@/i18n';
import { IntegrationStatus } from './IntegrationStatusCard';
import { ExchangeConnectorsTable } from './ExchangeConnectorsTable';
import { WallEngineSettings } from './WallEngineSettings';
import { UIPreferencesSection } from './UIPreferencesSection';
import { TelegramSection } from './TelegramSection';
import { StockDataProviders } from './StockDataProviders';

type SettingsTab = 'exchanges' | 'walls' | 'preferences' | 'notifications' | 'stocks';

const SETTINGS_TABS: { id: SettingsTab; labelKey: TranslationKey; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: 'exchanges', labelKey: 'settings.tab.exchanges', icon: Layers },
  { id: 'walls', labelKey: 'settings.tab.walls', icon: Shield },
  { id: 'preferences', labelKey: 'settings.tab.preferences', icon: Sliders },
  { id: 'notifications', labelKey: 'settings.tab.notifications', icon: Send },
  { id: 'stocks', labelKey: 'settings.tab.stocks', icon: Database },
];

interface SettingsViewProps {
  settings: UserSettings;
  connectors: ConnectorStatus[];
  presets: SavedFilterPreset[];
  onSaveSettings: (settings: Partial<UserSettings>) => Promise<void>;
  onRefreshHealth: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  connectors,
  presets,
  onSaveSettings,
  onRefreshHealth,
}) => {
  const { t } = useI18n();
  const [form, setForm] = useState<UserSettings>(settings);
  const [activeTab, setActiveTab] = useState<SettingsTab>('exchanges');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [, setIntegrationStatus] = useState<IntegrationStatus>({
    billing: false,
    telegram: false,
    email: false,
    webhook: false,
  });

  useEffect(() => {
    fetchIntegrationsStatus()
      .then(setIntegrationStatus)
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setSavedSuccess(false);
    try {
      await onSaveSettings(form);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const onChange = (patch: Partial<UserSettings>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const toggleExchange = (ex: ExchangeId) => {
    const list = form.enabledExchanges.includes(ex)
      ? form.enabledExchanges.filter((e) => e !== ex)
      : [...form.enabledExchanges, ex];
    onChange({ enabledExchanges: list });
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary select-none text-xs">
      <div className="flex-none">
        <PageHeader
          icon={<Settings size={18} />}
          title={t('settings.title')}
          subtitle={t('settings.subtitle')}
          actions={
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="h-8 px-3.5 rounded-lg flex items-center gap-1.5 font-semibold text-xs transition-colors cursor-pointer bg-accent hover:bg-accent/90 text-white shadow-sm disabled:opacity-80"
            >
              {saving ? (
                <Loader2 size={13} className="animate-spin" />
              ) : savedSuccess ? (
                <Check size={13} />
              ) : (
                <Save size={13} />
              )}
              <span>{saving ? t('settings.saving') : savedSuccess ? t('settings.saved') : t('settings.saveChanges')}</span>
            </button>
          }
        />

        <div className="px-4 sm:px-6 border-b border-divider bg-card flex items-center gap-1.5 overflow-x-auto">
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative h-12 px-4 flex items-center gap-2 text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-muted hover:text-main'
                }`}
              >
                <Icon size={15} className={isActive ? 'text-accent' : 'text-muted'} />
                <span>{t(tab.labelKey)}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-t-full bg-accent" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-auto min-h-0 p-5 sm:p-6">
        <div key={activeTab} className="animate-view-fade">
          {activeTab === 'exchanges' && (
            <ExchangeConnectorsTable
              connectors={connectors}
              enabledExchanges={form.enabledExchanges}
              onToggleExchange={toggleExchange}
              onRefreshHealth={onRefreshHealth}
            />
          )}

          {activeTab === 'walls' && (
            <WallEngineSettings form={form} onChange={onChange} />
          )}

          {activeTab === 'preferences' && (
            <UIPreferencesSection form={form} onChange={onChange} presets={presets} />
          )}

          {activeTab === 'notifications' && (
            <TelegramSection form={form} onChange={onChange} />
          )}

          {activeTab === 'stocks' && (
            <StockDataProviders form={form} onChange={onChange} />
          )}
        </div>
      </div>
    </div>
  );
};
