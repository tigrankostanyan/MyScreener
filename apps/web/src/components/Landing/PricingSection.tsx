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

  const tiers = [
    {
      id: 'STARTER' as const,
      name: tr('Starter', 'Стартовый'),
      desc: tr(
        'Essential L2 screening for active retail traders.',
        'Базовый скрининг стакана L2 для частных трейдеров.'
      ),
      price: getTierPrice(19, billingInterval),
      popular: false,
      features: [
        tr('Up to 30 Watchlist Items', 'До 30 инструментов в вотчлисте'),
        tr('Up to 10 Active Alert Rules', 'До 10 активных правил алертов'),
        tr('In-App & Telegram alert notifications', 'Уведомления в терминале и Telegram'),
        tr('Binance, Bybit & OKX Spot + Futures', 'Binance, Bybit и OKX Спот + Фьючерсы'),
      ],
      cta: t('landing.pricing.cta'),
      to: isSignedIn ? '/pricing' : primaryCtaTo,
    },
    {
      id: 'PRO' as const,
      name: tr('Pro Trader', 'Pro Трейдер'),
      desc:
        billingInterval === 'yearly'
          ? tr(
              'Best value — save up to 20% per year.',
              'Оптимальный выбор — экономия до 20% в год.'
            )
          : tr(
              'For active breakout, scalping & momentum traders.',
              'Для активной торговли пробоев, скальпинга и импульсов.'
            ),
      price: getTierPrice(44, billingInterval),
      popular: true,
      features: [
        tr('Up to 100 Watchlist Items', 'До 100 инструментов в вотчлисте'),
        tr('Up to 40 Active Alert Rules', 'До 40 активных правил алертов'),
        tr('Priority 250ms Whale & Spoof Radar', 'Приоритетный радар китов и спуфинга 250 мс'),
        tr('All 10 global exchanges & US equities', 'Все 10 мировых бирж и акции США'),
        tr('30-Day historical wall lookbacks', 'История стен ликвидности за 30 дней'),
      ],
      cta: t('landing.pricing.cta'),
      to: isSignedIn ? '/pricing' : '/login',
    },
    {
      id: 'INSTITUTIONAL' as const,
      name: tr('Institutional', 'Институциональный'),
      desc: tr(
        'Full depth history, webhooks & multi-desk streams.',
        'Полная история стакана, вебхуки и потоки для десков.'
      ),
      price: getTierPrice(89, billingInterval),
      popular: false,
      features: [
        tr('250 Watchlist Items & 100 Alert Rules', '250 инструментов и 100 правил алертов'),
        tr('Custom HMAC-signed Webhooks', 'Кастомные вебхуки с HMAC-подписью'),
        tr('Cross-Exchange Wall Aggregation', 'Агрегация стен по всем биржам'),
        tr('90-Day Depth History & Timeline', '90-дневная история глубины и таймлайн'),
        tr('15 concurrent multi-device SSE feeds', '15 одновременных SSE-потоков на устройствах'),
      ],
      cta: t('landing.pricing.cta'),
      to: isSignedIn ? '/pricing' : '/login',
    },
  ];

  return (
    <section
      id="pricing"
      className="relative z-10 bg-transparent py-28 sm:py-36"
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
                -20%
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
                  willChange: 'transform, opacity',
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
                      {tier.price.display.toLocaleString('en-US')}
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
