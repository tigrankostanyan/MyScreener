import React from 'react';

export type BadgeTone = 'green' | 'red' | 'yellow' | 'blue' | 'neutral' | 'purple' | 'sky' | 'cyan';

export const BADGE_TONES: Record<BadgeTone, { bg: string; text: string; border: string }> = {
  green: { bg: 'bg-bid/12', text: 'text-bid', border: 'border-bid/20' },
  red: { bg: 'bg-ask/12', text: 'text-ask', border: 'border-ask/20' },
  yellow: { bg: 'bg-amber-500/12', text: 'text-amber-400', border: 'border-amber-500/20' },
  blue: { bg: 'bg-accent/12', text: 'text-accent', border: 'border-accent/25' },
  cyan: { bg: 'bg-cyan/12', text: 'text-cyan', border: 'border-cyan/25' },
  purple: { bg: 'bg-purple-500/12', text: 'text-purple-300', border: 'border-purple-500/20' },
  sky: { bg: 'bg-sky-500/12', text: 'text-sky-300', border: 'border-sky-500/20' },
  neutral: { bg: 'bg-white/[0.05]', text: 'text-slate-400', border: 'border-white/[0.08]' },
};

interface BadgeProps {
  tone?: BadgeTone;
  mono?: boolean;
  bordered?: boolean;
  size?: 'sm' | 'md';
  title?: string;
  className?: string;
  children: React.ReactNode;
}

export function Badge({
  tone = 'neutral',
  mono = true,
  bordered = false,
  size = 'sm',
  title,
  className = '',
  children,
}: BadgeProps) {
  const t = BADGE_TONES[tone];
  const padding = size === 'md' ? 'px-2.5 py-0.5 text-xs' : 'px-1.5 py-0.5 text-[11px]';
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded ${padding} ${mono ? 'font-mono' : ''} font-semibold leading-tight ${t.bg} ${t.text} ${
        bordered ? `border ${t.border}` : ''
      } ${className}`}
    >
      {children}
    </span>
  );
}
