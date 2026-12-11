import React, { useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Check } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useI18n } from '@/i18n';
import type { PlanDefinition } from '@/types/index';
import { getTierPrice, TIER_THEMES } from './pricingData';
import { ScrollRevealRise } from './ScrollChoreo';

interface PricingSectionProps {
  isSignedIn: boolean;
  primaryCtaTo: string;
  plans?: PlanDefinition[];
}

export function PricingSection({
  isSignedIn,
  primaryCtaTo,
  plans,
}: PricingSectionProps) {
  const { t, tr } = useI18n();
  const [billingInterval, setBillingInterval] = useState<'monthly' | 'yearly'>('monthly');
  const cardsRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: cardsRef,
    offset: ['start 96%', 'start 26%'],
  });

  const card0Y = useTransform(scrollYProgress, [0.0, 0.42], [110, 0]);
  const card1Y = useTransform(scrollYProgress, [0.24, 0.7], [130, 0]);
  const card2Y = useTransform(scrollYProgress, [0.48, 0.96], [150, 0]);

  const card0Opacity = useTransform(scrollYProgress, [0.0, 0.36], [0, 1]);
  const card1Opacity = useTransform(scrollYProgress, [0.24, 0.64], [0, 1]);
  const card2Opacity = useTransform(scrollYProgress, [0.48, 0.9], [0, 1]);

  const card0Scale = useTransform(scrollYProgress, [0.0, 0.42], [0.94, 1]);
  const card1Scale = useTransform(scrollYProgress, [0.24, 0.7], [0.94, 1]);
  const card2Scale = useTransform(scrollYProgress, [0.48, 0.96], [0.94, 1]);

  const cardMotion = [
    { y: card0Y, opacity: card0Opacity, scale: card0Scale },
    { y: card1Y, opacity: card1Opacity, scale: card1Scale },
    { y: card2Y, opacity: card2Opacity, scale: card2Scale },
  ];

  const byId = new Map((plans ?? []).map((p) => [p.id, p]));
  const starterPlan = byId.get('FREE');
  const proPlan = byId.get('PRO');
  const instPlan = byId.get('ADVANCED');

  const starterMonthly = starterPlan?.priceMonthlyUsd && starterPlan.priceMonthlyUsd > 0 ? starterPlan.priceMonthlyUsd : 19;
  const starterYearly = starterPlan?.priceYearlyUsd && starterPlan.priceYearlyUsd > 0 ? starterPlan.priceYearlyUsd : 205.2;
  const proMonthly = proPlan?.priceMonthlyUsd && proPlan.priceMonthlyUsd > 0 ? proPlan.priceMonthlyUsd : 35;
  const proYearly = proPlan?.priceYearlyUsd && proPlan.priceYearlyUsd > 0 ? proPlan.priceYearlyUsd : 378;
  const instMonthly = instPlan?.priceMonthlyUsd && instPlan.priceMonthlyUsd > 0 ? instPlan.priceMonthlyUsd : 49;
  const instYearly = instPlan?.priceYearlyUsd && instPlan.priceYearlyUsd > 0 ? instPlan.priceYearlyUsd : 529.2;

  const tiers = [
    {
      id: 'STARTER' as const,
      name: tr('Starter', 'Стартовый'),
      desc: tr(
        'Getting started — core real-time screening across all markets.',
        'Для старта — базовый скрининг в реальном времени по всем рынкам.'
      ),
      price: getTierPrice(starterMonthly, billingInterval, starterYearly),
      popular: false,
      features: [
        tr('All 12 crypto exchanges + US stocks', 'Все 12 криптобирж + акции США'),
        tr('30 watchlist items & 10 alert rules', '30 инструментов в вотчлисте и 10 правил алертов'),
        tr('Screener, Focus View & Blacklist', 'Скринер, Focus View и Чёрный список'),
        tr('Wall & Spoof Radar (Standard)', 'Радар стен и спуфинга (Standard)'),
        tr('Whales, Spikes, Funding & OI', 'Киты, всплески, фандинг и OI'),
        tr('In-app, Telegram & Email alerts', 'Алерты в терминале, Telegram и Email'),
        tr('24-hour history', 'История за 24 часа'),
      ],
      cta: t('landing.pricing.cta'),
      to: isSignedIn ? '/pricing?plan=FREE' : primaryCtaTo,
    },
    {
      id: 'PRO' as const,
      name: tr('Pro Trader', 'Pro Трейдер'),
      desc:
        billingInterval === 'yearly'
          ? tr(
              'Active traders — save 10% with annual billing.',
              'Для активных трейдеров — экономия 10% при оплате за год.'
            )
          : tr(
              'Active traders — full market access, fast 250ms radar & arbitrage.',
              'Для активных трейдеров — быстрый радар 250 мс, арбитраж и 30 дней истории.'
            ),
      price: getTierPrice(proMonthly, billingInterval, proYearly),
      popular: true,
      features: [
        tr('All 12 crypto exchanges + US stocks', 'Все 12 криптобирж + акции США'),
        tr('100 watchlist items & 40 alert rules', '100 инструментов в вотчлисте и 40 правил алертов'),
        tr('Wall & Spoof Radar — Fast (250ms)', 'Радар стен и спуфинга — Fast (250 мс)'),
        tr('Screener, Focus View, Blacklist, Whales & Spikes', 'Скринер, Focus View, Чёрный список, Киты и Всплески'),
        tr('In-app, Telegram & Email alerts', 'Алерты в терминале, Telegram и Email'),
        tr('Arbitrage & Trading', 'Арбитраж и Трейдинг'),
        tr('30-day history', 'История за 30 дней'),
      ],
      cta: t('landing.pricing.cta'),
      to: isSignedIn ? '/pricing?plan=PRO' : '/login',
    },
    {
      id: 'INSTITUTIONAL' as const,
      name: tr('Institutional', 'Институциональный'),
      desc: tr(
        'Desks and teams — automation, combined wall view & 90-day history.',
        'Для десков и команд — автоматизация, объединённый просмотр стен и 90 дней истории.'
      ),
      price: getTierPrice(instMonthly, billingInterval, instYearly),
      popular: false,
      features: [
        tr('All 12 crypto exchanges + US stocks', 'Все 12 криптобирж + акции США'),
        tr('250 watchlist items & 100 alert rules', '250 инструментов в вотчлисте и 100 правил алертов'),
        tr('Wall & Spoof Radar — Fast (250ms)', 'Радар стен и спуфинга — Fast (250 мс)'),
        tr('Arbitrage & Trading', 'Арбитраж и Трейдинг'),
        tr('Webhook alerts + In-app, Telegram & Email', 'Webhook-алерты + терминал, Telegram и Email'),
        tr('Combined wall view', 'Объединённый просмотр стен (Combined wall view)'),
        tr('90-day history', 'История за 90 дней'),
      ],
      cta: t('landing.pricing.cta'),
      to: isSignedIn ? '/pricing?plan=ADVANCED' : '/login',
    },
  ];

  return (
    <section
      id="pricing"
      className="relative z-10 bg-transparent py-28 sm:py-36 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[520px]"
        style={{
          background:
            'radial-gradient(ellipse 50% 50% at 50% 45%, rgba(22,143,214,0.12) 0%, rgba(22,143,214,0.04) 45%, transparent 72%)',
        }}
      />

      <div className="landing-container relative z-10 px-6 sm:px-10 lg:px-14">
        <ScrollRevealRise distance={50} tilt={5} className="text-center max-w-5xl mx-auto mb-16">
          <h2 className="landing-display text-4xl sm:text-6xl lg:text-[68px] xl:text-[76px] text-white leading-[1.03]">
            <span className="block sm:whitespace-nowrap">{t('landing.pricing.titleLine1')}</span>
            <span className="block sm:whitespace-nowrap bg-gradient-to-r from-white via-[#BCEFFF] to-[#168FD6] bg-clip-text text-transparent">
              {t('landing.pricing.titleLine2')}
            </span>
          </h2>

          <div className="mt-8 inline-flex items-center gap-1 bg-white/[0.03] p-1 rounded-full border border-white/[0.09] text-xs">
            <button
              type="button"
              onClick={() => setBillingInterval('monthly')}
              className={`px-5 py-2 rounded-full font-medium transition-all cursor-pointer ${
                billingInterval === 'monthly'
                  ? 'ms-btn-primary font-semibold'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              {t('landing.pricing.monthly')}
            </button>
            <button
              type="button"
              onClick={() => setBillingInterval('yearly')}
              className={`px-5 py-2 rounded-full font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                billingInterval === 'yearly'
                  ? 'ms-btn-primary font-semibold'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <span>{t('landing.pricing.annual')}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                  billingInterval === 'yearly'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#168FD6]/15 text-[#24C4E8]'
                }`}
              >
                -10%
              </span>
            </button>
          </div>
        </ScrollRevealRise>

        <div
          ref={cardsRef}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto w-full items-stretch"
        >
          {tiers.map((tier, idx) => {
            const theme = TIER_THEMES[tier.id];
            return (
              <motion.div
                key={tier.id}
                className={`relative rounded-2xl p-6 sm:p-7 flex flex-col border transition-colors duration-300 ${theme.borderClass} ${theme.shadowClass}`}
                style={{
                  y: cardMotion[idx].y,
                  scale: cardMotion[idx].scale,
                  opacity: cardMotion[idx].opacity,
                  background: theme.bgGradient,
                }}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent ${theme.topLineClass} to-transparent`}
                />

                {tier.popular && (
                  <span
                    className="pointer-events-none absolute -top-3 right-5 z-20 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.14em] text-white whitespace-nowrap shadow-[0_6px_22px_rgba(36,196,232,0.45)]"
                    style={{
                      background: 'linear-gradient(90deg, #168FD6 0%, #24C4E8 100%)',
                    }}
                  >
                    {t('landing.pricing.mostPopular')}
                  </span>
                )}

                <div className="min-h-[72px]">
                  <h3 className="landing-display text-xl text-white">
                    {tier.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {tier.desc}
                  </p>
                </div>

                <div className="mt-6 mb-6">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-medium text-slate-300 self-start mt-1.5">
                      $
                    </span>
                    <span className="landing-display text-5xl text-white tabular-nums leading-none">
                      {tier.price.display}
                    </span>
                    <span className="text-xs text-slate-400 ml-1">
                      {t('landing.pricing.perMonth')}
                    </span>
                  </div>
                  <div className="mt-2.5 text-[11px] font-mono text-slate-400 h-4">
                    {tier.price.billed ? (
                      <span className={theme.billedTextClass}>
                        {t('landing.pricing.billedYearly', { amount: tier.price.billed })}
                      </span>
                    ) : (
                      t('landing.pricing.cancelAnytime')
                    )}
                  </div>
                </div>

                <Link
                  to={tier.to}
                  className={`w-full h-11 px-5 rounded-full text-sm font-semibold flex items-center justify-center transition-all duration-200 ${theme.ctaClass}`}
                >
                  {tier.cta}
                </Link>

                <ul className="mt-6 pt-5 border-t border-white/[0.07] space-y-2.5 text-xs text-slate-300/90 flex-1">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <span
                        className={`w-4 h-4 mt-0.5 rounded-full flex items-center justify-center shrink-0 ${theme.checkBgClass}`}
                      >
                        <Check size={10} strokeWidth={3} />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
