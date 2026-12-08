import React, { useState } from 'react';
import { ShieldAlert, KeyRound } from 'lucide-react';
import type { CreateExchangeAccountInput, ExchangeId, TradingMode } from '@/types/index';
import { ALL_EXCHANGES, EXCHANGE_LABELS } from '@/lib/constants';
import { Modal } from '@/components/ui/Modal';
import { FormField } from '@/components/ui/FormField';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n';

interface AddTradingAccountModalProps {
  open: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onCreate: (input: CreateExchangeAccountInput) => Promise<boolean>;
}

const INPUT_CLS =
  'w-full bg-primary border border-divider rounded-lg px-3 py-1.5 text-main font-mono focus:border-[#168FD6] focus:outline-none';

const EMPTY_FORM = {
  exchange: 'BINANCE' as ExchangeId,
  mode: 'PAPER' as TradingMode,
  label: '',
  apiKey: '',
  apiSecret: '',
  passphrase: '',
};

export const AddTradingAccountModal: React.FC<AddTradingAccountModalProps> = ({
  open,
  isSubmitting,
  onClose,
  onCreate,
}) => {
  const { t } = useI18n();
  const [form, setForm] = useState(EMPTY_FORM);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onCreate({
      exchange: form.exchange,
      mode: form.mode,
      label: form.label.trim() || undefined,
      apiKey: form.apiKey.trim(),
      apiSecret: form.apiSecret.trim(),
      passphrase: form.passphrase.trim() || undefined,
    });
    if (ok) {
      setForm(EMPTY_FORM);
      onClose();
    }
  };

  const isHyperliquid = form.exchange === 'HYPERLIQUID';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('trading.accounts.modalTitle')}
      description={t('trading.accounts.modalDesc')}
      footer={
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-divider text-muted hover:text-main transition cursor-pointer"
          >
            {t('trading.accounts.cancel')}
          </button>
          <button
            form="trading-account-form"
            type="submit"
            disabled={isSubmitting || !form.apiKey.trim() || !form.apiSecret.trim()}
            className="px-3 py-1.5 rounded-lg bg-[#168FD6] hover:bg-[#1C9AE5] text-white font-bold transition disabled:opacity-40 cursor-pointer"
          >
            {isSubmitting ? t('trading.accounts.saving') : t('trading.accounts.saveAccount')}
          </button>
        </div>
      }
    >
      <form id="trading-account-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField label={t('trading.accounts.exchange')}>
            <Select
              value={form.exchange}
              onChange={(val) => setForm({ ...form, exchange: val as ExchangeId })}
              options={ALL_EXCHANGES.map((ex) => ({ value: ex, label: EXCHANGE_LABELS[ex] }))}
            />
          </FormField>

          <FormField label={t('trading.accounts.mode')}>
            <Select
              value={form.mode}
              onChange={(val) => setForm({ ...form, mode: val as TradingMode })}
              options={[
                { value: 'PAPER', label: t('trading.accounts.modePaper') },
                { value: 'LIVE', label: t('trading.accounts.modeLive') },
              ]}
            />
          </FormField>
        </div>

        {form.mode === 'LIVE' && (
          <div className="flex items-start space-x-2 p-2 rounded-lg bg-ask/15 border border-[#F6465D]/30 text-[11px] text-ask">
            <ShieldAlert size={14} className="shrink-0 mt-0.5" />
            <span>{t('trading.accounts.liveNotice')}</span>
          </div>
        )}

        <FormField label={t('trading.accounts.label')}>
          <input
            type="text"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            placeholder={t('trading.accounts.labelPlaceholder')}
            className={INPUT_CLS}
          />
        </FormField>

        <FormField
          label={isHyperliquid ? t('trading.accounts.walletAddress') : t('trading.accounts.apiKey')}
          hint={isHyperliquid ? t('trading.accounts.walletHint') : t('trading.accounts.apiKeyHint')}
        >
          <input
            type="text"
            value={form.apiKey}
            onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
            autoComplete="off"
            className={INPUT_CLS}
          />
        </FormField>

        <FormField
          label={isHyperliquid ? t('trading.accounts.apiWalletKey') : t('trading.accounts.apiSecret')}
          hint={isHyperliquid ? t('trading.accounts.apiWalletHint') : undefined}
        >
          <input
            type="password"
            value={form.apiSecret}
            onChange={(e) => setForm({ ...form, apiSecret: e.target.value })}
            autoComplete="new-password"
            className={INPUT_CLS}
          />
        </FormField>

        {!isHyperliquid && (
          <FormField label={t('trading.accounts.passphrase')} hint={t('trading.accounts.passphraseHint')}>
            <input
              type="password"
              value={form.passphrase}
              onChange={(e) => setForm({ ...form, passphrase: e.target.value })}
              autoComplete="new-password"
              className={INPUT_CLS}
            />
          </FormField>
        )}

        <div className="flex items-center space-x-1.5 text-[11px] text-muted">
          <KeyRound size={12} />
          <span>{t('trading.accounts.encryptedNote')}</span>
        </div>
      </form>
    </Modal>
  );
};
