import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

interface MessageBannerProps {
  type: 'success' | 'error' | 'info';
  children: React.ReactNode;
  onDismiss?: () => void;
  variant?: 'toast' | 'inline';
  autoDismissMs?: number;
  className?: string;
}

const INLINE_TONES = {
  success: 'bg-bid/12 text-bid border border-[#0ECB81]/25 rounded-lg',
  error: 'bg-ask/12 text-ask border border-[#F6465D]/25 rounded-lg',
  info: 'bg-accent/12 text-[#24C4E8] border border-[#24C4E8]/25 rounded-lg',
} as const;

const TOAST_TONES = {
  success: {
    label: 'Success',
    border: 'border-[#0ECB81]/30',
    iconRing: 'bg-[#0ECB81]/15 text-[#0ECB81] ring-1 ring-[#0ECB81]/30',
    glow: 'from-[#0ECB81]/14 via-[#0ECB81]/4 to-transparent',
    bar: 'bg-gradient-to-r from-[#0ECB81] to-[#34D399]',
    titleColor: 'text-[#34D399]',
    Icon: CheckCircle2,
  },
  error: {
    label: 'Error',
    border: 'border-[#F6465D]/35',
    iconRing: 'bg-[#F6465D]/15 text-[#F6465D] ring-1 ring-[#F6465D]/30',
    glow: 'from-[#F6465D]/16 via-[#F6465D]/4 to-transparent',
    bar: 'bg-gradient-to-r from-[#F6465D] to-[#FB7185]',
    titleColor: 'text-[#FB7185]',
    Icon: AlertCircle,
  },
  info: {
    label: 'Notice',
    border: 'border-[#24C4E8]/30',
    iconRing: 'bg-[#24C4E8]/15 text-[#24C4E8] ring-1 ring-[#24C4E8]/30',
    glow: 'from-[#24C4E8]/14 via-[#24C4E8]/4 to-transparent',
    bar: 'bg-gradient-to-r from-[#168FD6] to-[#24C4E8]',
    titleColor: 'text-[#38BDF8]',
    Icon: Info,
  },
} as const;

export function MessageBanner({
  type,
  children,
  onDismiss,
  variant,
  autoDismissMs = 4500,
  className = '',
}: MessageBannerProps) {
  const mode = variant ?? (onDismiss ? 'toast' : 'inline');
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(autoDismissMs);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    remainingRef.current = autoDismissMs;
    startedAtRef.current = Date.now();
  }, [children, type, autoDismissMs]);

  useEffect(() => {
    if (mode !== 'toast' || !onDismiss || autoDismissMs <= 0) return;
    if (paused) return;

    startedAtRef.current = Date.now();
    const id = window.setTimeout(onDismiss, Math.max(0, remainingRef.current));
    return () => {
      window.clearTimeout(id);
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [mode, onDismiss, autoDismissMs, paused, children, type]);

  if (mode === 'toast') {
    if (typeof document === 'undefined') return null;

    const tone = TOAST_TONES[type];
    const Icon = tone.Icon;

    return createPortal(
      <div
        role={type === 'error' ? 'alert' : 'status'}
        aria-live={type === 'error' ? 'assertive' : 'polite'}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className={`fixed bottom-5 left-5 z-[9998] w-[calc(100vw-2.5rem)] max-w-[360px] rounded-2xl bg-[#0D1422]/95 backdrop-blur-xl border ${tone.border} ring-1 ring-inset ring-white/[0.06] shadow-[0_20px_50px_rgba(0,0,0,0.65),0_4px_16px_rgba(0,0,0,0.4)] overflow-hidden animate-toast-in ${className}`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tone.glow}`}
        />

        <div className="relative flex items-start gap-3 px-4 py-3.5">
          <span
            className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${tone.iconRing}`}
          >
            <Icon size={16} strokeWidth={2.1} />
          </span>

          <div className="flex-1 min-w-0 pt-0.5">
            <div className={`text-[11px] font-semibold uppercase tracking-wider leading-none mb-1 ${tone.titleColor}`}>
              {tone.label}
            </div>
            <div className="text-[13px] leading-snug text-slate-100 break-words">
              {children}
            </div>
          </div>

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="p-1 -mr-1 -mt-0.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {onDismiss && autoDismissMs > 0 && (
          <div className="relative h-[2.5px] w-full bg-white/[0.05] overflow-hidden">
            <div
              key={`${type}-${String(children)}-${autoDismissMs}`}
              className={`h-full w-full origin-left ${tone.bar}`}
              style={{
                animation: `toastProgress ${autoDismissMs}ms linear forwards`,
                animationPlayState: paused ? 'paused' : 'running',
              }}
            />
          </div>
        )}
      </div>,
      document.body,
    );
  }

  return (
    <div className={`px-3.5 py-2.5 text-xs flex justify-between items-center gap-2 ${INLINE_TONES[type]} ${className}`}>
      <span>{children}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="p-0.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
