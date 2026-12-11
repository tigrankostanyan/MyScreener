export type LandingTierId = 'STARTER' | 'PRO' | 'INSTITUTIONAL';

export interface TierTheme {
  borderClass: string;
  shadowClass: string;
  bgGradient: string;
  topLineClass: string;
  checkBgClass: string;
  billedTextClass: string;
  ctaClass: string;
}

export const TIER_THEMES: Record<LandingTierId, TierTheme> = {
  STARTER: {
    borderClass: 'border-emerald-400/28 hover:border-emerald-400/55',
    shadowClass: 'shadow-[0_20px_60px_rgba(0,0,0,0.65),0_0_32px_rgba(16,185,129,0.07)]',
    bgGradient:
      'radial-gradient(ellipse 95% 58% at 50% 0%, rgba(16,185,129,0.14) 0%, rgba(16,185,129,0.04) 44%, rgba(7,14,24,0.95) 78%)',
    topLineClass: 'via-emerald-400/55',
    checkBgClass: 'bg-emerald-500/16 text-emerald-400',
    billedTextClass: 'text-emerald-300/75',
    ctaClass:
      'bg-emerald-500/12 hover:bg-emerald-500/22 border border-emerald-400/30 hover:border-emerald-400/55 text-emerald-100 hover:text-white shadow-[0_6px_22px_rgba(16,185,129,0.12)]',
  },
  PRO: {
    borderClass: 'border-[#24C4E8]/55 hover:border-[#24C4E8]/75',
    shadowClass: 'shadow-[0_24px_80px_rgba(0,0,0,0.78),0_0_46px_rgba(22,143,214,0.22)]',
    bgGradient:
      'radial-gradient(ellipse 95% 60% at 50% 0%, rgba(36,196,232,0.21) 0%, rgba(22,143,214,0.09) 45%, rgba(7,14,24,0.96) 78%)',
    topLineClass: 'via-[#24C4E8]/75',
    checkBgClass: 'bg-[#168FD6]/22 text-[#24C4E8]',
    billedTextClass: 'text-[#BCEFFF]/85',
    ctaClass: 'ms-btn-primary',
  },
  INSTITUTIONAL: {
    borderClass: 'border-amber-400/30 hover:border-amber-400/55',
    shadowClass: 'shadow-[0_20px_60px_rgba(0,0,0,0.65),0_0_34px_rgba(245,158,11,0.08)]',
    bgGradient:
      'radial-gradient(ellipse 95% 58% at 50% 0%, rgba(245,158,11,0.15) 0%, rgba(217,119,6,0.04) 44%, rgba(7,14,24,0.95) 78%)',
    topLineClass: 'via-amber-400/55',
    checkBgClass: 'bg-amber-500/16 text-amber-300',
    billedTextClass: 'text-amber-200/80',
    ctaClass:
      'bg-amber-500/12 hover:bg-amber-500/22 border border-amber-400/30 hover:border-amber-400/55 text-amber-100 hover:text-white shadow-[0_6px_22px_rgba(245,158,11,0.14)]',
  },
};

export interface TierPrice {
  display: string;
  billed: string | null;
}

export function formatUsd(amount: number, alwaysDecimals = false): string {
  const rounded = Math.round(amount * 100) / 100;
  const hasDecimals = Math.abs(rounded - Math.round(rounded)) > 0.001;
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: alwaysDecimals || hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

export function getTierPrice(
  monthly: number,
  billingInterval: 'monthly' | 'yearly',
  yearlyOverride?: number,
): TierPrice {
  const yearly =
    typeof yearlyOverride === 'number' && yearlyOverride > 0
      ? Math.round(yearlyOverride * 100) / 100
      : Math.round(monthly * 12 * 0.9 * 100) / 100;
  return billingInterval === 'yearly'
    ? { display: formatUsd(yearly / 12), billed: formatUsd(yearly, true) }
    : { display: formatUsd(monthly), billed: null };
}
