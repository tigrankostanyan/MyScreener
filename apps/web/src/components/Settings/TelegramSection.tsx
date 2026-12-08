import React, { useState, useEffect } from 'react';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Unlink,
  Check,
  Copy,
  Loader2,
  BellRing,
} from 'lucide-react';
import type { TelegramStatusResponse, UserSettings } from '@/types/index';
import { createTelegramLinkToken, disconnectTelegram, fetchTelegramStatus, sendTelegramTestAlert } from '@/lib/api';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Badge } from '@/components/ui/Badge';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/i18n';

const inputCls =
  'w-full h-9 bg-primary border border-divider rounded-lg px-3 text-white text-xs font-mono placeholder-muted/60 focus:border-accent focus:outline-none';

interface TelegramSectionProps {
  form: UserSettings;
  onChange: (patch: Partial<UserSettings>) => void;
}

export const TelegramSection: React.FC<TelegramSectionProps> = ({ form, onChange }) => {
  const { t } = useI18n();
  const [tgStatus, setTgStatus] = useState<TelegramStatusResponse | null>(null);
  const [tgLoading, setTgLoading] = useState(false);
  const [tgDeepLink, setTgDeepLink] = useState<string | null>(null);
  const [tgCopied, setTgCopied] = useState(false);
  const [tgTestMsg, setTgTestMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [tgTesting, setTgTesting] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const loadTelegramStatus = async () => {
    try {
      const status = await fetchTelegramStatus();
      setTgStatus(status);
      if (status.connected && status.telegramChatId) {
        onChange({ telegramChatId: status.telegramChatId });
      }
    } catch (e) {
    }
  };

  useEffect(() => {
    loadTelegramStatus();
  }, []);

  const handleGenerateTelegramLink = async () => {
    setTgLoading(true);
    setTgTestMsg(null);
    try {
      const tokenResp = await createTelegramLinkToken();
      setTgDeepLink(tokenResp.deepLink);
    } catch (err: any) {
      setTgTestMsg({ type: 'error', text: err.message || t('settings.tg.errToken') });
    } finally {
      setTgLoading(false);
    }
  };

  const handleDisconnectTelegram = async () => {
    setConfirmDisconnect(false);
    setTgLoading(true);
    try {
      await disconnectTelegram();
      setTgDeepLink(null);
      setTgTestMsg({ type: 'success', text: t('settings.tg.msgDisconnected') });
      await loadTelegramStatus();
    } catch (err: any) {
      setTgTestMsg({ type: 'error', text: err.message || t('settings.tg.errDisconnect') });
    } finally {
      setTgLoading(false);
    }
  };

  const handleSendTestAlert = async () => {
    setTgTesting(true);
    setTgTestMsg(null);
    try {
      const res = await sendTelegramTestAlert();
      if (res.success) {
        setTgTestMsg({
          type: 'success',
          text: t('settings.tg.msgTestSent', { id: res.messageId || 'OK' }),
        });
      } else {
        setTgTestMsg({ type: 'error', text: res.error || t('settings.tg.errTestDeliver') });
      }
    } catch (err: any) {
      setTgTestMsg({ type: 'error', text: err.message || t('settings.tg.errTestFailed') });
    } finally {
      setTgTesting(false);
    }
  };

  const handleCopyDeepLink = () => {
    if (!tgDeepLink) return;
    navigator.clipboard.writeText(tgDeepLink);
    setTgCopied(true);
    setTimeout(() => setTgCopied(false), 2000);
  };

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeader
        icon={<Send size={15} className="text-accent" />}
        title={t('settings.tg.title')}
        actions={
          tgStatus && (
            <Badge tone={tgStatus.connected ? 'green' : 'neutral'} bordered>
              {tgStatus.connected ? t('settings.tg.connectedBadge') : t('settings.tg.notLinkedBadge')}
            </Badge>
          )
        }
      />

      <div className="mb-6 p-5 rounded-xl bg-primary border border-divider">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white text-sm">{t('settings.tg.directLinking')}</span>
              {tgStatus?.connected && (
                <span className="text-[11px] bg-bid/15 text-bid px-2 py-0.5 rounded-md font-mono font-semibold">
                  {tgStatus.telegramUsername || `ID: ${tgStatus.telegramChatId}`}
                </span>
              )}
            </div>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              {tgStatus?.connected
                ? t('settings.tg.connectedDesc')
                : t('settings.tg.disconnectedDesc')}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {tgStatus?.connected ? (
              <>
                <button
                  type="button"
                  disabled={tgTesting}
                  onClick={handleSendTestAlert}
                  className="h-8 px-3.5 rounded-lg bg-accent/15 hover:bg-accent/25 text-accent border border-accent/40 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  {tgTesting ? <Loader2 size={13} className="animate-spin" /> : <BellRing size={13} />}
                  <span>{t('settings.tg.sendTest')}</span>
                </button>
                <button
                  type="button"
                  disabled={tgLoading}
                  onClick={() => setConfirmDisconnect(true)}
                  className="h-8 px-3.5 rounded-lg bg-ask/10 hover:bg-ask/20 text-ask border border-ask/35 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlink size={13} />
                  <span>{t('settings.tg.disconnect')}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={tgLoading}
                onClick={handleGenerateTelegramLink}
                className="h-8 px-4 rounded-lg bg-[#0088cc] hover:bg-[#0099e6] text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                {tgLoading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                <span>{t('settings.tg.connect')}</span>
              </button>
            )}
          </div>
        </div>

        {tgDeepLink && !tgStatus?.connected && (
          <div className="mt-4 pt-4 border-t border-divider space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-accent">{t('settings.tg.step1')}</span>
              <span className="text-[11px] text-muted">{t('settings.tg.expiresIn')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                value={tgDeepLink}
                className="flex-1 min-w-[200px] h-10 bg-card border border-divider rounded-lg px-3.5 text-xs text-main font-mono"
              />
              <button
                type="button"
                onClick={handleCopyDeepLink}
                className="h-10 px-4 rounded-lg bg-surface hover:bg-panel border border-divider text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                title={t('settings.tg.copyLink')}
              >
                {tgCopied ? <Check size={14} className="text-bid" /> : <Copy size={14} />}
                <span>{tgCopied ? t('settings.tg.copied') : t('settings.tg.copy')}</span>
              </button>
              <a
                href={tgDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-lg bg-[#0088cc] hover:bg-[#0099e6] text-white text-xs font-semibold transition flex items-center gap-1.5"
              >
                <span>{t('settings.tg.openBot')}</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        )}

        {tgTestMsg && (
          <MessageBanner type={tgTestMsg.type === 'success' ? 'success' : 'error'} className="mt-3 rounded-lg">
            <span className="flex items-center gap-2">
              {tgTestMsg.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              <span>{tgTestMsg.text}</span>
            </span>
          </MessageBanner>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField label={t('settings.tg.webhookLabel')}>
          <input
            type="url"
            placeholder="https://api.yourdomain.com/trading-alerts"
            value={form.webhookUrl || ''}
            onChange={(e) => onChange({ webhookUrl: e.target.value })}
            className={inputCls}
          />
        </FormField>

        <FormField label={t('settings.tg.chatIdLabel')}>
          <input
            type="text"
            placeholder="-1001234567890"
            value={form.telegramChatId || ''}
            onChange={(e) => onChange({ telegramChatId: e.target.value })}
            className={inputCls}
          />
        </FormField>
      </div>

      <Modal
        open={confirmDisconnect}
        onClose={() => setConfirmDisconnect(false)}
        title={t('settings.tg.modalTitle')}
        description={t('settings.tg.modalDesc')}
        footer={
          <>
            <button
              onClick={() => setConfirmDisconnect(false)}
              className="h-9 px-4 rounded-lg bg-surface hover:bg-panel border border-divider text-main text-xs font-semibold transition cursor-pointer"
            >
              {t('settings.tg.cancel')}
            </button>
            <button
              onClick={handleDisconnectTelegram}
              disabled={tgLoading}
              className="h-9 px-4 rounded-lg bg-ask hover:bg-ask/90 text-white text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              {tgLoading && <Loader2 size={13} className="animate-spin" />}
              <span>{t('settings.tg.disconnect')}</span>
            </button>
          </>
        }
      />
    </Card>
  );
};
