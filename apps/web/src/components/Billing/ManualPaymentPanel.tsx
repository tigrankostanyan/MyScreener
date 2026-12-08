import React, { useRef, useState } from 'react';
import { Check, Copy, FileImage, Loader2, QrCode, ShieldCheck, UploadCloud } from 'lucide-react';
import type { ManualPaymentConfig, PaymentReceiptRow } from '@/lib/api';
import type { SubscriptionPlanId } from '@/types/index';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { useI18n } from '@/i18n';
import { formatAmount, type PlanCardMeta } from './planCardsData';

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

interface ManualPaymentPanelProps {
  panelRef: React.RefObject<HTMLDivElement | null>;
  selectedPlan: SubscriptionPlanId;
  panelPlan: PlanCardMeta;
  panelPrice: number;
  interval: 'monthly' | 'yearly';
  manualConfig: ManualPaymentConfig | null;
  activeReceipt?: PaymentReceiptRow;
  onClose: () => void;
  onError: (msg: string | null) => void;
  onSubmitReceipt: (payload: {
    plan: SubscriptionPlanId;
    interval: 'monthly' | 'yearly';
    imageData: string;
    mimeType: string;
    note?: string;
  }) => Promise<boolean>;
}

export const ManualPaymentPanel: React.FC<ManualPaymentPanelProps> = ({
  panelRef,
  selectedPlan,
  panelPlan,
  panelPrice,
  interval,
  manualConfig,
  activeReceipt,
  onClose,
  onError,
  onSubmitReceipt,
}) => {
  const { locale, t } = useI18n();
  const [file, setFile] = useState<{ name: string; mime: string; dataUrl: string } | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ackReceiptId, setAckReceiptId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const qrImageSrc = (() => {
    if (!manualConfig?.enabled) return null;
    if (manualConfig.method === 'static_image' && manualConfig.qrImageUrl) return manualConfig.qrImageUrl;
    if (manualConfig.qrValue) {
      return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=12&data=${encodeURIComponent(manualConfig.qrValue)}`;
    }
    return null;
  })();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(f.type)) {
      onError(t('billing.page.invalidImageType'));
      return;
    }
    if (f.size > MAX_IMAGE_BYTES) {
      onError(t('billing.page.imageTooLarge'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFile({ name: f.name, mime: f.type || 'image/png', dataUrl: reader.result as string });
      onError(null);
    };
    reader.onerror = () => onError(t('billing.page.fileReadError'));
    reader.readAsDataURL(f);
  };

  const handleCopyQrValue = async () => {
    if (!manualConfig?.qrValue) return;
    try {
      await navigator.clipboard.writeText(manualConfig.qrValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  const handleSubmit = async () => {
    if (!file || !manualConfig?.enabled) return;
    setSubmitting(true);
    try {
      const ok = await onSubmitReceipt({
        plan: selectedPlan,
        interval,
        imageData: file.dataUrl,
        mimeType: file.mime,
        note: note.trim() || undefined,
      });
      if (ok) {
        setFile(null);
        setNote('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={panelRef} className="scroll-mt-6 bg-card/95 border border-accent/35 rounded-2xl p-6 space-y-5 shadow-[0_12px_36px_rgba(0,0,0,0.3)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-divider/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand/15 border border-[#24C4E8]/30 flex items-center justify-center">
            <QrCode size={18} className="text-[#24C4E8]" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">{t('billing.page.payFor', { plan: panelPlan.name })}</div>
            <div className="text-[11px] text-muted">
              {interval === 'yearly' ? t('billing.page.annualBilling') : t('billing.page.monthlyBilling')} ·{' '}
              <span className="text-main font-mono font-semibold">{formatAmount(panelPrice)} {manualConfig?.currency || 'USD'}</span>
            </div>
          </div>
        </div>
        <button type="button" onClick={onClose} className="px-3.5 py-1.5 rounded-lg bg-surface hover:bg-panel border border-divider text-xs text-main hover:text-white font-semibold transition cursor-pointer">
          {t('billing.page.chooseAnother')}
        </button>
      </div>

      {!manualConfig?.enabled ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 px-4 py-3.5 flex items-center gap-3 text-xs text-amber-200/90">
          <ShieldCheck size={16} className="text-amber-400 shrink-0" />
          <span>{t('billing.page.paymentNotConfigured')}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex flex-col items-center rounded-xl border border-divider bg-primary p-5 text-center">
              <div className="text-[11px] text-muted uppercase tracking-wider font-semibold mb-3">
                {t('billing.page.scanToPay', { amount: formatAmount(panelPrice) })}
              </div>
              {qrImageSrc ? (
                <img src={qrImageSrc} alt={t('billing.page.qrAlt', { plan: panelPlan.name })} width={240} height={240} className="rounded-lg bg-white p-2 select-none" />
              ) : (
                <div className="w-60 h-60 rounded-lg bg-surface border border-divider flex flex-col items-center justify-center text-muted space-y-2">
                  <FileImage size={28} />
                  <span className="text-[11px]">{t('billing.page.qrUnavailable')}</span>
                </div>
              )}

              {manualConfig.recipientName && (
                <div className="mt-3 text-xs text-white">
                  {t('billing.page.beneficiary')} <span className="font-bold">{manualConfig.recipientName}</span>
                </div>
              )}
              {manualConfig.qrValue && (
                <button onClick={handleCopyQrValue} className="mt-2 max-w-full inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-panel hover:bg-panel text-[11px] text-main font-mono transition cursor-pointer">
                  <span className="truncate max-w-[220px]">{manualConfig.qrValue}</span>
                  {copied ? <Check size={12} className="text-bid" /> : <Copy size={12} />}
                </button>
              )}
            </div>

            <ol className="space-y-2 text-xs text-[#C5D8EA]">
              {manualConfig.instructions.map((inst, i) => (
                <li key={i} className="flex items-start space-x-2">
                  <span className="w-5 h-5 shrink-0 rounded-full bg-brand/15 border border-[#24C4E8]/30 text-[#24C4E8] flex items-center justify-center text-[10px] font-bold">{i + 1}</span>
                  <span className="leading-relaxed">{inst}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-4">
            <div className="text-xs font-bold text-white flex items-center space-x-2">
              <UploadCloud size={14} className="text-[#24C4E8]" />
              <span>{t('billing.page.attachProofTitle')}</span>
            </div>

            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={handleFileChange} />
            {file ? (
              <div className="rounded-xl border border-divider bg-primary p-4 flex items-center space-x-3">
                <img src={file.dataUrl} alt={t('billing.page.receiptPreviewAlt')} width={64} height={64} className="rounded-lg object-cover border border-divider" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white font-semibold truncate">{file.name}</div>
                  <div className="text-[10px] text-muted">{t('billing.page.readyToSubmit', { kb: (file.dataUrl.length * 0.75 / 1024).toFixed(0) })}</div>
                </div>
                <button onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} className="text-[10px] text-ask hover:underline font-semibold cursor-pointer">
                  {t('billing.page.removeFile')}
                </button>
              </div>
            ) : (
              <button onClick={() => fileInputRef.current?.click()} className="w-full rounded-xl border-2 border-dashed border-divider bg-primary hover:border-[#168FD6] hover:bg-[#0D1B2A] transition p-6 flex flex-col items-center justify-center space-y-2 cursor-pointer">
                <UploadCloud size={22} className="text-brand" />
                <span className="text-xs text-white font-semibold">{t('billing.page.uploadPrompt')}</span>
                <span className="text-[10px] text-muted">{t('billing.page.uploadHint')}</span>
              </button>
            )}

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder={t('billing.page.notePlaceholder')}
              className="w-full bg-primary border border-divider rounded-lg px-3 py-2 text-xs text-white placeholder-muted/60 focus:outline-none focus:border-[#168FD6] resize-none"
            />

            <button
              onClick={handleSubmit}
              disabled={!file || submitting}
              className={`w-full py-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer ${
                !file || submitting ? 'bg-panel text-muted cursor-not-allowed' : 'bg-[#168FD6] hover:bg-[#1C9AE5] text-white font-bold shadow-md shadow-[#168FD6]/20'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>{t('billing.page.submitting')}</span>
                </>
              ) : (
                <span>{t('billing.page.submitVerification')}</span>
              )}
            </button>

            <p className="text-[11px] text-muted leading-relaxed">
              {locale === 'ru' ? (
                <>Быстрая активация — переводы обычно проверяются в течение <strong className="text-main">5–15 минут</strong>, после чего тариф {panelPlan.name} активируется автоматически.</>
              ) : (
                <>Fast activation — transfers are typically verified within <strong className="text-main">5–15 minutes</strong>, and your {panelPlan.name} plan activates automatically.</>
              )}
            </p>
          </div>
        </div>
      )}

      {activeReceipt && activeReceipt.id !== ackReceiptId && (
        <MessageBanner type="info" onDismiss={() => setAckReceiptId(activeReceipt.id)}>
          {t('billing.page.pendingReceiptBanner', {
            plan: activeReceipt.plan,
            interval: activeReceipt.interval === 'monthly' || activeReceipt.interval === 'yearly' ? t(`billing.page.interval.${activeReceipt.interval}` as const) : activeReceipt.interval,
          })}
        </MessageBanner>
      )}
    </div>
  );
};
