'use client';

import React from 'react';
import { Sparkles, ArrowRight, Check } from 'lucide-react';
import { useI18n } from '@/i18n';

interface SubscriptionPaywallProps {
  onUpgrade: () => void;
  title?: string;
  description?: string;
  buttonText?: string;
}

export const SubscriptionPaywall: React.FC<SubscriptionPaywallProps> = ({
  onUpgrade,
  title,
  description,
  buttonText,
}) => {
  const { t } = useI18n();
  const resolvedTitle = title ?? t('billing.paywall.title');
  const resolvedDescription = description ?? t('billing.paywall.desc');
  const resolvedButtonText = buttonText ?? t('billing.paywall.button');
  const highlights = [
    t('billing.paywall.highlight1'),
    t('billing.paywall.highlight2'),
    t('billing.paywall.highlight3'),
  ];

  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-primary/80 backdrop-blur-[3px] p-4 select-none">
      <div className="w-full max-w-md rounded-2xl border border-accent/35 bg-card p-7 shadow-2xl flex flex-col items-center relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-brand-gradient" />

        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-accent/30 bg-accent/15">
          <Sparkles size={22} className="text-accent" />
        </div>

        <h2 className="text-lg font-bold tracking-tight text-white text-center">
          {resolvedTitle}
        </h2>

        <p className="mt-2 text-xs text-muted leading-relaxed text-center max-w-sm">
          {resolvedDescription}
        </p>

        <ul className="mt-5 w-full space-y-2.5 rounded-xl bg-surface/80 border border-divider p-4 text-left text-xs text-main">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <span className="w-4 h-4 mt-0.5 rounded-full bg-bid/15 text-bid flex items-center justify-center shrink-0">
                <Check size={10} strokeWidth={3} />
              </span>
              <span className="leading-snug">{item}</span>
            </li>
          ))}
        </ul>

        <button
          onClick={onUpgrade}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent/90 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition-all cursor-pointer"
        >
          <span>{resolvedButtonText}</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
};
