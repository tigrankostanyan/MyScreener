import React, { useState, useEffect } from 'react';
import type {
  AlertCondition,
  AlertConditionType,
  AlertRule,
  ExchangeId,
  MarketType,
  Timeframe,
} from '@/types/index';
import { fetchIntegrationsStatus } from '@/lib/api';
import { Badge } from '@/components/ui/Badge';
import { FormField } from '@/components/ui/FormField';
import { useI18n, type TranslationKey } from '@/i18n';
import { AlertConditionFields } from './AlertConditionFields';

const formInputCls =
  'w-full bg-primary border border-divider rounded px-3 py-2 text-main focus:border-[#168FD6] focus:outline-none';

const CHANNEL_KEYS: Record<'IN_APP' | 'TELEGRAM' | 'EMAIL' | 'WEBHOOK', TranslationKey> = {
  IN_APP: 'alerts.channel.IN_APP',
  TELEGRAM: 'alerts.channel.TELEGRAM',
  EMAIL: 'alerts.channel.EMAIL',
  WEBHOOK: 'alerts.channel.WEBHOOK',
};

interface AlertCreateFormProps {
  onClose: () => void;
  onSave: (rule: Partial<AlertRule>) => Promise<void>;
}

export const AlertCreateForm: React.FC<AlertCreateFormProps> = ({ onClose, onSave }) => {
  const { t } = useI18n();
  const [integrationStatus, setIntegrationStatus] = useState({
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

  const [name, setName] = useState('');
  const [symbolsInput, setSymbolsInput] = useState('BTCUSDT, ETHUSDT');
  const [selectedExchanges] = useState<ExchangeId[]>(['BINANCE', 'BYBIT']);
  const [selectedMarketTypes] = useState<MarketType[]>(['SPOT', 'FUTURES']);
  const [logic] = useState<'AND' | 'OR'>('AND');
  const [cooldownSeconds, setCooldownSeconds] = useState(180);
  const [channels, setChannels] = useState<('IN_APP' | 'TELEGRAM' | 'EMAIL' | 'WEBHOOK')[]>(['IN_APP']);

  const [condType, setCondType] = useState<AlertConditionType>('WALL_DETECTED');
  const [targetPrice, setTargetPrice] = useState<number>(100000);
  const [percentageThreshold, setPercentageThreshold] = useState<number>(3.0);
  const [timeframe, setTimeframe] = useState<Timeframe>('1h');
  const [minWallVolumeUsd, setMinWallVolumeUsd] = useState<number>(500000);
  const [maxWallDistancePercent, setMaxWallDistancePercent] = useState<number>(2.5);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const symbols = symbolsInput.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);

    const condition: AlertCondition = {
      id: `c_${Date.now()}`,
      type: condType,
      params: {
        targetPrice,
        percentageThreshold,
        timeframe,
        minWallVolumeUsd,
        maxWallDistancePercent,
      },
    };

    const newRule: Partial<AlertRule> = {
      name,
      enabled: true,
      symbols: symbols.length > 0 ? symbols : ['ALL'],
      exchanges: selectedExchanges,
      marketTypes: selectedMarketTypes,
      logic,
      conditions: [condition],
      cooldownSeconds,
      notifyChannels: channels,
    };

    await onSave(newRule);
    onClose();
    setName('');
  };

  return (
    <div className="mb-6 bg-card border border-[#168FD6]/40 rounded-xl p-5 shadow-2xl text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-divider mb-4">
        <span className="font-bold text-white text-sm">{t('alerts.form.title')}</span>
        <button onClick={onClose} className="text-muted hover:text-white">
          ✕
        </button>
      </div>

      <form onSubmit={handleCreateRule} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label={t('alerts.form.ruleName')}>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('alerts.form.ruleNamePlaceholder')}
              className={formInputCls}
            />
          </FormField>

          <FormField label={t('alerts.form.targetSymbols')}>
            <input
              type="text"
              value={symbolsInput}
              onChange={(e) => setSymbolsInput(e.target.value)}
              placeholder="BTCUSDT, ETHUSDT, SOLUSDT"
              className={formInputCls}
            />
          </FormField>
        </div>

        <AlertConditionFields
          condType={condType}
          onChangeCondType={setCondType}
          targetPrice={targetPrice}
          onChangeTargetPrice={setTargetPrice}
          percentageThreshold={percentageThreshold}
          onChangePercentageThreshold={setPercentageThreshold}
          timeframe={timeframe}
          onChangeTimeframe={setTimeframe}
          minWallVolumeUsd={minWallVolumeUsd}
          onChangeMinWallVolumeUsd={setMinWallVolumeUsd}
          maxWallDistancePercent={maxWallDistancePercent}
          onChangeMaxWallDistancePercent={setMaxWallDistancePercent}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label={t('alerts.form.cooldown')}>
            <input
              type="number"
              value={cooldownSeconds}
              onChange={(e) => setCooldownSeconds(Number(e.target.value))}
              className={formInputCls}
            />
          </FormField>

          <FormField label={t('alerts.form.deliveryChannels')}>
            <div className="flex flex-wrap gap-2 pt-1">
              {(['IN_APP', 'TELEGRAM', 'EMAIL', 'WEBHOOK'] as const).map((ch) => {
                const isUnconfigured =
                  (ch === 'TELEGRAM' && !integrationStatus.telegram) ||
                  (ch === 'EMAIL' && !integrationStatus.email) ||
                  (ch === 'WEBHOOK' && !integrationStatus.webhook);

                return (
                  <button
                    type="button"
                    key={ch}
                    onClick={() => {
                      if (channels.includes(ch)) {
                        if (channels.length > 1) setChannels(channels.filter((c) => c !== ch));
                      } else {
                        setChannels([...channels, ch]);
                      }
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold border transition flex items-center space-x-1.5 ${
                      channels.includes(ch)
                        ? 'bg-accent/20 text-[#24C4E8] border-[#24C4E8]/50'
                        : 'bg-primary text-muted border-divider hover:text-white'
                    }`}
                  >
                    <span>{t(CHANNEL_KEYS[ch])}</span>
                    {isUnconfigured && <Badge tone="neutral">{t('alerts.form.channelUnset')}</Badge>}
                  </button>
                );
              })}
            </div>
            {(!integrationStatus.telegram || !integrationStatus.email || !integrationStatus.webhook) && (
              <p className="text-[10px] text-muted mt-1.5 font-sans">
                {t('alerts.form.channelNote')}
              </p>
            )}
          </FormField>
        </div>

        <div className="flex items-center justify-end space-x-2 pt-3 border-t border-divider">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-panel hover:bg-panel text-main font-semibold"
          >
            {t('alerts.form.cancel')}
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#168FD6] hover:bg-[#1C9AE5] text-white font-bold shadow-md shadow-[#168FD6]/20 cursor-pointer active:scale-95"
          >
            {t('alerts.form.saveEnable')}
          </button>
        </div>
      </form>
    </div>
  );
};
