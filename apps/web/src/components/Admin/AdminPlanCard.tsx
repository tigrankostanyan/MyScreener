import React from 'react';
import { Check, Pencil, Sparkles } from 'lucide-react';
import type { ManagedPlan } from '@/lib/api-admin';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';

interface AdminPlanCardProps {
  plan: ManagedPlan;
  billingView: 'monthly' | 'yearly';
  toggling: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  onEdit: () => void;
}

function getTierTheme(plan: ManagedPlan) {
  const id = (plan.id || '').toUpperCase();
  if (plan.popular || id === 'PRO') {
    return {
      border: 'border-[#24C4E8]/40 hover:border-[#24C4E8]/65',
      glow: 'from-[#24C4E8]/[0.11] via-[#168FD6]/[0.03] to-transparent',
      checkBg: 'bg-[#24C4E8]/15 text-[#24C4E8]',
      cta: 'bg-gradient-to-r from-[#168FD6] to-[#24C4E8] hover:brightness-110 text-white shadow-[0_6px_22px_rgba(22,143,214,0.28)] border border-[#24C4E8]/30',
      tag: 'text-[#24C4E8]',
    };
  }
  if (id === 'ADVANCED' || id === 'INSTITUTIONAL' || id === 'ENTERPRISE') {
    return {
      border: 'border-amber-400/20 hover:border-amber-400/40',
      glow: 'from-amber-500/[0.08] via-amber-500/[0.02] to-transparent',
      checkBg: 'bg-amber-400/15 text-amber-400',
      cta: 'bg-amber-500/[0.1] hover:bg-amber-500/[0.16] text-amber-100 border border-amber-400/25',
      tag: 'text-amber-400',
    };
  }
  return {
    border: 'border-emerald-400/20 hover:border-emerald-400/40',
    glow: 'from-emerald-500/[0.08] via-emerald-500/[0.02] to-transparent',
    checkBg: 'bg-emerald-400/15 text-emerald-400',
    cta: 'bg-emerald-500/[0.1] hover:bg-emerald-500/[0.16] text-emerald-100 border border-emerald-400/25',
    tag: 'text-emerald-400',
  };
}

export const AdminPlanCard: React.FC<AdminPlanCardProps> = ({
  plan,
  billingView,
  toggling,
  onToggleEnabled,
  onEdit,
}) => {
  const theme = getTierTheme(plan);
  const displayPrice = billingView === 'yearly' ? plan.priceYearlyUsd : plan.priceMonthlyUsd;
  const priceSuffix = billingView === 'yearly' ? 'per year' : 'per month';
  const altLabel =
    billingView === 'yearly'
      ? `$${plan.priceMonthlyUsd}/mo billed monthly`
      : `$${plan.priceYearlyUsd}/yr billed yearly`;

  return (
    <div
      className={`relative flex flex-col rounded-2xl bg-[#0D131F] bg-gradient-to-b ${theme.glow} border ${theme.border} transition-all duration-200 ${
        !plan.enabled ? 'opacity-60' : ''
      }`}
    >
      {plan.popular && (
        <div className="absolute -top-3 right-5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#168FD6] to-[#24C4E8] text-[10px] font-bold uppercase tracking-wider text-white shadow-[0_4px_16px_rgba(36,196,232,0.4)]">
          <Sparkles size={10} />
          <span>{plan.badge || 'Most Popular'}</span>
        </div>
      )}

      <div className="p-6 flex flex-col flex-1">
        {/* Top Row: Tier ID & Active Switch */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`text-[11px] font-mono font-semibold uppercase tracking-wider ${theme.tag}`}>
              {plan.id}
            </span>
            {!plan.popular && plan.badge && (
              <span className="px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-[10px] font-medium uppercase tracking-wide text-slate-400 truncate">
                {plan.badge}
              </span>
            )}
          </div>
          <ToggleSwitch
            size="sm"
            checked={plan.enabled}
            disabled={toggling}
            onChange={onToggleEnabled}
            label="Active"
          />
        </div>

        {/* Plan Name & Description */}
        <h3 className="text-xl font-semibold text-slate-100 tracking-tight">{plan.name}</h3>
        <p className="text-[13px] text-slate-400 mt-1.5 leading-relaxed min-h-[40px] line-clamp-2">
          {plan.description || 'No description set.'}
        </p>

        {/* Price */}
        <div className="mt-5 mb-5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-medium text-slate-400">$</span>
            <span className="text-4xl font-bold font-mono tabular-nums text-white tracking-tight">
              {displayPrice}
            </span>
            <span className="text-xs text-slate-400 ml-1">{priceSuffix}</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">{altLabel}</div>
        </div>

        {/* Primary Action: Edit Plan */}
        <button
          type="button"
          onClick={onEdit}
          className={`w-full h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${theme.cta}`}
        >
          <Pencil size={13} />
          <span>Edit Plan</span>
        </button>

        {/* Features List */}
        <ul className="mt-6 pt-5 border-t border-white/[0.06] space-y-2.5 flex-1">
          {plan.features.length > 0 ? (
            plan.features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-[13px] text-slate-300 leading-snug">
                <span className={`mt-0.5 w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 ${theme.checkBg}`}>
                  <Check size={10} strokeWidth={3} />
                </span>
                <span>{feat}</span>
              </li>
            ))
          ) : (
            <li className="text-xs text-slate-500 italic">No features listed yet.</li>
          )}
        </ul>

        {/* Compact Limits Footer */}
        <div className="mt-5 pt-3.5 border-t border-white/[0.05] flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-400">
          <span className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06]">
            {plan.limits.maxActiveAlerts} alerts
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06]">
            {plan.limits.maxWatchlistItems} watchlists
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06]">
            {plan.limits.maxConnectionsPerUser} conn
          </span>
        </div>
      </div>
    </div>
  );
};
