'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BellRing, X } from 'lucide-react';
import { useApp, useAlertTriggers } from '@/providers/AppProviders';
import type { AlertTrigger } from '@/types/index';
import { formatUsdPrice } from '@/lib/format';
import { useI18n } from '@/i18n';

interface ToastItem {
  uid: string;
  trigger: AlertTrigger;
}

const TOAST_DURATION = 5000;

export function AlertToastContainer() {
  const { openSymbolFocus, handleMarkAlertRead } = useApp();
  const { t } = useI18n();
  const alertTriggers = useAlertTriggers();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const lastCountRef = useRef(alertTriggers.length);

  useEffect(() => {
    const prev = lastCountRef.current;
    const next = alertTriggers.length;
    lastCountRef.current = next;
    if (next <= prev) return;

    const fresh = alertTriggers.slice(0, next - prev).reverse();
    const items: ToastItem[] = fresh.map((tr) => ({
      uid: `${tr.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      trigger: tr,
    }));
    setToasts((existing) => [...existing, ...items].slice(-4));

    for (const item of items) {
      window.setTimeout(() => {
        setToasts((existing) => existing.filter((tr) => tr.uid !== item.uid));
      }, TOAST_DURATION);
    }
  }, [alertTriggers]);

  const dismiss = (uid: string) => {
    setToasts((existing) => existing.filter((tr) => tr.uid !== uid));
  };

  const open = (toast: ToastItem) => {
    dismiss(toast.uid);
    handleMarkAlertRead(toast.trigger.id);
    openSymbolFocus(toast.trigger.symbol, toast.trigger.exchange, toast.trigger.marketType);
  };

  if (toasts.length === 0 || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed bottom-5 left-5 z-[9999] flex flex-col-reverse items-start gap-2.5 w-[calc(100vw-2.5rem)] max-w-[360px] pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.uid}
          className="pointer-events-auto relative w-full rounded-2xl bg-[#0D1422]/95 backdrop-blur-xl border border-[#24C4E8]/30 ring-1 ring-inset ring-white/[0.06] shadow-[0_20px_50px_rgba(0,0,0,0.65),0_4px_16px_rgba(0,0,0,0.4)] overflow-hidden animate-toast-in"
          role="status"
          aria-live="polite"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#24C4E8]/14 via-[#24C4E8]/4 to-transparent"
          />

          <div className="relative flex items-start justify-between gap-2 px-4 pt-3.5 pb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#24C4E8]/15 text-[#24C4E8] ring-1 ring-[#24C4E8]/30 shrink-0">
                <BellRing size={15} />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#38BDF8] text-xs tracking-tight">{toast.trigger.symbol}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/[0.05] text-slate-300 border border-white/[0.08] font-mono">
                    {toast.trigger.exchange}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                  {new Date(toast.trigger.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismiss(toast.uid);
              }}
              className="p-1 -mr-1 -mt-0.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
              title={t('toast.dismiss')}
              aria-label={t('toast.dismiss')}
            >
              <X size={14} />
            </button>
          </div>

          <div
            onClick={() => open(toast)}
            className="relative px-4 pb-3.5 pt-0.5 cursor-pointer group"
            title={t('toast.openAnalysisTitle')}
          >
            <div className="text-slate-100 text-[13px] leading-snug mb-2 group-hover:text-white transition-colors">
              {toast.trigger.message}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="truncate max-w-[190px]">{t('controls.rulePrefix', { name: toast.trigger.ruleName })}</span>
              {toast.trigger.triggerPrice > 0 && (
                <span className="font-mono text-[#38BDF8] font-semibold">
                  {formatUsdPrice(toast.trigger.triggerPrice)}
                </span>
              )}
            </div>
          </div>

          <div className="relative h-[2.5px] w-full bg-white/[0.05] overflow-hidden">
            <div
              className="h-full w-full origin-left bg-gradient-to-r from-[#168FD6] to-[#24C4E8]"
              style={{
                animation: `toastProgress ${TOAST_DURATION}ms linear forwards`,
              }}
            />
          </div>
        </div>
      ))}
    </div>,
    document.body,
  );
}
