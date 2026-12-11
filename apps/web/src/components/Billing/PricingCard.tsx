import React from 'react';
import { Check, Minus, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { SubscriptionPlanId } from '@/types/index';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

export interface PricingFeature {
  label: React.ReactNode;
  included: boolean;
}

interface PricingCardProps {
  planId: SubscriptionPlanId;
  name: string;
  description: string;
  icon?: React.ReactNode;
  priceMonthly: number;
  priceYearly: number;
  freeForever?: boolean;
  features: PricingFeature[];
  isCurrent: boolean;
  isHighlighted: boolean;
  badgeLabel?: string;
  interval: 'monthly' | 'yearly';
  onPay: () => void;
  ctaLabel?: string;
  accentColor: string;
  buttonTextColor?: 'text-white';
}

export const PricingCard: React.FC<PricingCardProps> = ({
  name,
  description,
  icon,
  priceMonthly,
  priceYearly,
  freeForever,
  features,
  isCurrent,
  isHighlighted,
  badgeLabel,
  interval,
  onPay,
  ctaLabel,
  accentColor,
  buttonTextColor = 'text-white',
}) => {
  const { t } = useI18n();
  const isPayable = !isCurrent && !freeForever;
  const isPopular = Boolean(badgeLabel);

  const rawDisplayPrice = freeForever
    ? 0
    : interval === 'yearly'
      ? Math.round((priceYearly / 12) * 100) / 100
      : priceMonthly;
  const displayPrice = rawDisplayPrice.toLocaleString('en-US', {
    minimumFractionDigits: Math.abs(rawDisplayPrice - Math.round(rawDisplayPrice)) > 0.001 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  const formattedYearly = priceYearly.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const monthlySavingsPct =
    !freeForever && priceMonthly > 0 && priceYearly > 0
      ? Math.round((1 - priceYearly / (priceMonthly * 12)) * 100)
      : 0;

  let buttonContent: React.ReactNode;
  if (isCurrent) {
    buttonContent = (
      <>
        <CheckCircle2 size={14} className="text-bid" />
        <span>{t('billing.card.activePlan')}</span>
      </>
    );
  } else if (freeForever) {
    buttonContent = ctaLabel ?? t('billing.card.freePlan');
  } else {
    buttonContent = (
      <>
        <span>{ctaLabel ?? t('billing.card.upgradeTo', { plan: name.split(' ')[0] })}</span>
        <ArrowRight size={14} />
      </>
    );
  }

  return (
    <div
      className={`group rounded-2xl border p-6 flex flex-col justify-between relative transition-all duration-200 ease-out ${
        isPopular
          ? 'bg-gradient-to-b from-[#131D2D] via-card to-card shadow-[0_12px_40px_rgba(22,143,214,0.14)]'
          : isHighlighted
            ? 'bg-gradient-to-b from-surface/95 to-card shadow-[0_8px_30px_rgba(0,0,0,0.3)]'
            : 'border-divider/90 bg-card/90 hover:border-accent/40 hover:bg-surface/60 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(0,0,0,0.28)]'
      }`}
      style={
        isHighlighted || isPopular
          ? { borderColor: isPopular ? accentColor : `${accentColor}AA` }
          : undefined
      }
    >
      {(isPopular || isHighlighted) && (
        <div
          className="absolute inset-x-6 top-0 h-[2px] rounded-full opacity-80"
          style={{ background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)` }}
        />
      )}

      {badgeLabel && (
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 text-white font-extrabold text-[10px] rounded-full uppercase tracking-wider shadow-md whitespace-nowrap"
          style={{ background: 'linear-gradient(90deg, #168FD6, #24C4E8)' }}
        >
          {badgeLabel}
        </div>
      )}

      <div>
        <div className="flex justify-between items-center gap-2 mb-1.5">
          <h3 className="font-bold text-white text-base tracking-tight flex items-center gap-2">
            {icon && (
              <span className="w-7 h-7 rounded-lg bg-primary/80 border border-divider/80 flex items-center justify-center shrink-0">
                {icon}
              </span>
            )}
            <span>{name}</span>
          </h3>
          {isCurrent && (
            <Badge tone="cyan" size="sm">{t('billing.card.current')}</Badge>
          )}
        </div>
        <p className="text-xs text-muted leading-relaxed mb-5 min-h-[2rem]">{description}</p>

        <div className="pb-5 mb-5 border-b border-divider/70">
          <div className="flex items-baseline gap-1.5">
            <span className="text-4xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              ${displayPrice}
            </span>
            <span className="text-xs text-muted font-medium">
              / {freeForever ? t('billing.card.perForever') : t('billing.card.perMonth')}
            </span>
          </div>
          <div className="h-4 mt-1.5 flex items-center gap-2">
            {!freeForever && interval === 'yearly' ? (
              <>
                <span className="text-[11px] text-bid font-mono tabular-nums font-medium">
                  {t('billing.card.billedYearly', { price: formattedYearly })}
                </span>
                {monthlySavingsPct > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-bid/15 text-bid font-mono font-bold">
                    -{monthlySavingsPct}%
                  </span>
                )}
              </>
            ) : (
              <span className="text-[11px] text-muted/70">
                {freeForever ? t('billing.card.noCard') : t('billing.card.flexibleMonthly')}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3 text-xs">
          {features.map((f, i) => (
            <div key={i} className="flex items-start gap-2.5">
              {f.included ? (
                <span className="w-4 h-4 mt-0.5 rounded-full bg-bid/15 text-bid flex items-center justify-center shrink-0">
                  <Check size={10} strokeWidth={3} />
                </span>
              ) : (
                <span className="w-4 h-4 mt-0.5 rounded-full bg-panel/60 text-muted/45 flex items-center justify-center shrink-0">
                  <Minus size={10} strokeWidth={2.5} />
                </span>
              )}
              <span className={f.included ? 'text-main/95 leading-snug' : 'text-muted/55 leading-snug'}>
                {f.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-7 pt-2">
        <button
          type="button"
          onClick={onPay}
          disabled={!isPayable}
          className={`w-full h-9 px-4 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
            isPayable
              ? `${buttonTextColor} shadow-lg hover:brightness-110 hover:shadow-xl cursor-pointer`
              : isCurrent
                ? 'bg-panel/80 border border-divider text-main cursor-default'
                : 'bg-panel/60 border border-divider/60 text-muted cursor-not-allowed'
          }`}
          style={
            isPayable
              ? {
                  background: isPopular
                    ? 'linear-gradient(90deg, #168FD6 0%, #24C4E8 100%)'
                    : accentColor,
                  boxShadow: `0 6px 20px ${accentColor}33`,
                }
              : undefined
          }
        >
          {buttonContent}
        </button>
      </div>
    </div>
  );
};
