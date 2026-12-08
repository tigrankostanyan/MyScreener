import React, { useEffect } from 'react';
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
  success: 'bg-bid/15 text-bid border-b border-[#0ECB81]/30',
  error: 'bg-ask/15 text-ask border-b border-[#F6465D]/30',
  info: 'bg-accent/15 text-[#24C4E8] border-b border-[#168FD6]/40',
} as const;

const TOAST_TONES = {
  success: {
    border: 'border-[#0ECB81]/35',
    iconBg: 'bg-[#0ECB81]/15 text-[#0ECB81]',
    accent: 'bg-[#0ECB81]',
    shadow: 'shadow-[0_14px_40px_rgba(0,0,0,0.65),0_0_24px_rgba(14,203,129,0.12)]',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-[#F6465D]/40',
    iconBg: 'bg-[#F6465D]/15 text-[#F6465D]',
    accent: 'bg-[#F6465D]',
    shadow: 'shadow-[0_14px_40px_rgba(0,0,0,0.65),0_0_24px_rgba(246,70,93,0.14)]',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-[#24C4E8]/35',
    iconBg: 'bg-[#24C4E8]/15 text-[#24C4E8]',
    accent: 'bg-[#24C4E8]',
    shadow: 'shadow-[0_14px_40px_rgba(0,0,0,0.65),0_0_24px_rgba(36,196,232,0.12)]',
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

  useEffect(() => {
    if (mode !== 'toast' || !onDismiss || autoDismissMs <= 0) return;
    const id = window.setTimeout(onDismiss, autoDismissMs);
    return () => window.clearTimeout(id);
  }, [mode, onDismiss, autoDismissMs, children, type]);

  if (mode === 'toast') {
    const tone = TOAST_TONES[type];
    const Icon = tone.Icon;
    return (
      <div
        role={type === 'error' ? 'alert' : 'status'}
        className={`fixed bottom-5 right-5 z-[9998] max-w-[360px] min-w-[240px] rounded-xl bg-[#0B1220]/95 backdrop-blur-md border ${tone.border} ${tone.shadow} overflow-hidden animate-toast-in ${className}`}
      >
        <div className="relative flex items-start gap-2.5 px-3.5 py-2.5">
          <span
            aria-hidden="true"
            className={`absolute left-0 top-0 bottom-0 w-[3px] ${tone.accent}`}
          />
          <span
            className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${tone.iconBg}`}
          >
            <Icon size={13} strokeWidth={2.2} />
          </span>
          <span className="flex-1 text-xs leading-relaxed text-slate-100 break-words pr-1">
            {children}
          </span>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="mt-0.5 p-0.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`p-2.5 text-xs flex justify-between items-center ${INLINE_TONES[type]} ${className}`}>
      <span>{children}</span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="font-bold cursor-pointer">
          ×
        </button>
      )}
    </div>
  );
}
