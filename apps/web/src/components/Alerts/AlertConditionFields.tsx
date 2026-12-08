import React from 'react';
import type { AlertConditionType, Timeframe } from '@/types/index';
import { TIMEFRAMES } from '@/lib/constants';
import { FormField } from '@/components/ui/FormField';
import { Select } from '@/components/ui/Select';
import { useI18n, type TranslationKey } from '@/i18n';

const condInputCls =
  'w-full bg-card border border-divider rounded px-2.5 py-1.5 text-main font-mono';

const TIMEFRAME_KEYS: Record<Timeframe, TranslationKey> = {
  '5s': 'alerts.tf.5s',
  '15s': 'alerts.tf.15s',
  '30s': 'alerts.tf.30s',
  '1m': 'alerts.tf.1m',
  '5m': 'alerts.tf.5m',
  '15m': 'alerts.tf.15m',
  '30m': 'alerts.tf.30m',
  '1h': 'alerts.tf.1h',
  '4h': 'alerts.tf.4h',
  '1d': 'alerts.tf.1d',
};

const CONDITION_TYPES: { type: AlertConditionType; labelKey: TranslationKey; descKey: TranslationKey }[] = [
  { type: 'WALL_DETECTED', labelKey: 'alerts.cond.WALL_DETECTED.label', descKey: 'alerts.cond.WALL_DETECTED.desc' },
  { type: 'PRICE_ABOVE', labelKey: 'alerts.cond.PRICE_ABOVE.label', descKey: 'alerts.cond.PRICE_ABOVE.desc' },
  { type: 'PRICE_BELOW', labelKey: 'alerts.cond.PRICE_BELOW.label', descKey: 'alerts.cond.PRICE_BELOW.desc' },
  { type: 'PERCENTAGE_CHANGE', labelKey: 'alerts.cond.PERCENTAGE_CHANGE.label', descKey: 'alerts.cond.PERCENTAGE_CHANGE.desc' },
  { type: 'VOLUME_SPIKE', labelKey: 'alerts.cond.VOLUME_SPIKE.label', descKey: 'alerts.cond.VOLUME_SPIKE.desc' },
  { type: 'FUNDING_RATE_ANOMALY', labelKey: 'alerts.cond.FUNDING_RATE_ANOMALY.label', descKey: 'alerts.cond.FUNDING_RATE_ANOMALY.desc' },
];

interface AlertConditionFieldsProps {
  condType: AlertConditionType;
  onChangeCondType: (type: AlertConditionType) => void;
  targetPrice: number;
  onChangeTargetPrice: (val: number) => void;
  percentageThreshold: number;
  onChangePercentageThreshold: (val: number) => void;
  timeframe: Timeframe;
  onChangeTimeframe: (tf: Timeframe) => void;
  minWallVolumeUsd: number;
  onChangeMinWallVolumeUsd: (val: number) => void;
  maxWallDistancePercent: number;
  onChangeMaxWallDistancePercent: (val: number) => void;
}

export const AlertConditionFields: React.FC<AlertConditionFieldsProps> = ({
  condType,
  onChangeCondType,
  targetPrice,
  onChangeTargetPrice,
  percentageThreshold,
  onChangePercentageThreshold,
  timeframe,
  onChangeTimeframe,
  minWallVolumeUsd,
  onChangeMinWallVolumeUsd,
  maxWallDistancePercent,
  onChangeMaxWallDistancePercent,
}) => {
  const { t } = useI18n();

  const match = CONDITION_TYPES.find((c) => c.type === condType);
  const activeCondLabel = match ? t(match.labelKey) : condType;

  return (
    <>
      <FormField label={t('alerts.form.conditionTrigger')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {CONDITION_TYPES.map((c) => (
            <button
              type="button"
              key={c.type}
              onClick={() => onChangeCondType(c.type)}
              className={`p-2.5 rounded-lg border text-left transition ${
                condType === c.type
                  ? 'bg-accent/15 border-[#24C4E8] text-[#24C4E8]'
                  : 'bg-surface border-divider text-main hover:border-[#168FD6]/50'
              }`}
            >
              <div className="font-bold text-xs">{t(c.labelKey)}</div>
              <div className="text-[10px] text-muted mt-0.5">{t(c.descKey)}</div>
            </button>
          ))}
        </div>
      </FormField>

      <div className="p-4 rounded-lg bg-primary border border-divider space-y-3">
        <span className="text-[11px] font-bold text-accent uppercase tracking-wider block">
          {t('alerts.form.conditionParams', { type: activeCondLabel })}
        </span>

        {condType === 'WALL_DETECTED' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-muted mb-1">{t('alerts.form.minWallLiquidity')}</label>
              <input
                type="number"
                value={minWallVolumeUsd}
                onChange={(e) => onChangeMinWallVolumeUsd(Number(e.target.value))}
                className={condInputCls}
              />
            </div>
            <div>
              <label className="block text-muted mb-1">{t('alerts.form.maxWallDistance')}</label>
              <input
                type="number"
                step="0.1"
                value={maxWallDistancePercent}
                onChange={(e) => onChangeMaxWallDistancePercent(Number(e.target.value))}
                className={condInputCls}
              />
            </div>
          </div>
        )}

        {(condType === 'PRICE_ABOVE' || condType === 'PRICE_BELOW') && (
          <div>
            <label className="block text-muted mb-1">{t('alerts.form.targetPrice')}</label>
            <input
              type="number"
              value={targetPrice}
              onChange={(e) => onChangeTargetPrice(Number(e.target.value))}
              className={condInputCls}
            />
          </div>
        )}

        {condType === 'PERCENTAGE_CHANGE' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-muted mb-1">{t('alerts.form.percentageThreshold')}</label>
              <input
                type="number"
                step="0.5"
                value={percentageThreshold}
                onChange={(e) => onChangePercentageThreshold(Number(e.target.value))}
                className={condInputCls}
              />
            </div>
            <div>
              <label className="block text-muted mb-1">{t('alerts.form.evaluationTimeframe')}</label>
              <Select
                value={timeframe}
                onChange={(val) => onChangeTimeframe(val as Timeframe)}
                options={TIMEFRAMES.map((tf) => ({ value: tf, label: t(TIMEFRAME_KEYS[tf]) }))}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
};
