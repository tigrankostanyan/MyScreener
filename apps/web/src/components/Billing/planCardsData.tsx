import React from 'react';
import { ShieldCheck, Sparkles, Zap } from 'lucide-react';
import type { SubscriptionPlanId } from '@/types/index';
import type { Locale } from '@/i18n';

export interface PlanCardMeta {
  name: string;
  description: string;
  icon?: React.ReactNode;
  features: { label: React.ReactNode; included: boolean }[];
  badgeLabel?: string;
  accentColor: string;
  buttonTextColor?: 'text-white';
}

export const PLAN_ORDER: SubscriptionPlanId[] = ['FREE', 'PRO', 'ADVANCED'];

export function formatAmount(n: number): string {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function formatDate(locale: Locale, ts?: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString(locale === 'ru' ? 'ru-RU' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getPlanCards(locale: Locale): Record<SubscriptionPlanId, PlanCardMeta> {
  const isRu = locale === 'ru';
  return {
    FREE: {
      name: isRu ? 'Starter' : 'Starter',
      description: isRu
        ? 'Для старта — базовый скрининг по всем рынкам.'
        : 'Getting started — core screening across all markets.',
      icon: <ShieldCheck size={16} className="text-emerald-400" />,
      features: [
        { label: isRu ? 'Все 12 криптобирж + акции США' : 'All 12 crypto exchanges + US stocks', included: true },
        { label: isRu ? <>До <strong>30 инструментов в вотчлисте</strong></> : <>Up to <strong>30 watchlist items</strong></>, included: true },
        { label: isRu ? <>До <strong>10 правил алертов</strong></> : <>Up to <strong>10 alert rules</strong></>, included: true },
        { label: isRu ? 'Скринер, Focus View и Чёрный список' : 'Screener, Focus View & Blacklist', included: true },
        { label: isRu ? <>Радар стен и спуфинга (<strong>Standard</strong>)</> : <>Wall & Spoof Radar (<strong>Standard</strong>)</>, included: true },
        { label: isRu ? 'Киты, всплески, фандинг и OI' : 'Whales, Spikes, Funding & OI', included: true },
        { label: isRu ? 'Алерты в терминале, Telegram и Email' : 'In-app, Telegram & Email alerts', included: true },
        { label: isRu ? <>История: <strong>24 часа</strong></> : <>History: <strong>24 hours</strong></>, included: true },
        { label: isRu ? 'Арбитраж и Трейдинг' : 'Arbitrage & Trading', included: false },
        { label: isRu ? 'Webhook-алерты и объединённый просмотр стен' : 'Webhook alerts & Combined wall view', included: false },
      ],
      accentColor: '#10B981',
    },
    PRO: {
      name: isRu ? 'Pro Trader' : 'Pro Trader',
      description: isRu
        ? 'Для активных трейдеров — быстрый радар 250 мс, арбитраж и 30 дней истории.'
        : 'Active traders — fast 250ms radar, arbitrage & 30-day history.',
      icon: <Zap size={16} className="text-[#24C4E8]" />,
      features: [
        { label: isRu ? 'Все 12 криптобирж + акции США' : 'All 12 crypto exchanges + US stocks', included: true },
        { label: isRu ? <>До <strong>100 инструментов в вотчлисте</strong></> : <>Up to <strong>100 watchlist items</strong></>, included: true },
        { label: isRu ? <>До <strong>40 правил алертов</strong></> : <>Up to <strong>40 alert rules</strong></>, included: true },
        { label: isRu ? 'Скринер, Focus View и Чёрный список' : 'Screener, Focus View & Blacklist', included: true },
        { label: isRu ? <>Радар стен и спуфинга — <strong>Fast (250 мс)</strong></> : <>Wall & Spoof Radar — <strong>Fast (250ms)</strong></>, included: true },
        { label: isRu ? 'Киты, всплески, фандинг и OI' : 'Whales, Spikes, Funding & OI', included: true },
        { label: isRu ? 'Алерты в терминале, Telegram и Email' : 'In-app, Telegram & Email alerts', included: true },
        { label: isRu ? <><strong>Арбитраж и Трейдинг</strong></> : <><strong>Arbitrage & Trading</strong></>, included: true },
        { label: isRu ? <>История: <strong>30 дней</strong></> : <>History: <strong>30 days</strong></>, included: true },
        { label: isRu ? 'Webhook-алерты и объединённый просмотр стен' : 'Webhook alerts & Combined wall view', included: false },
      ],
      badgeLabel: isRu ? 'ПОПУЛЯРНЫЙ' : 'MOST POPULAR',
      accentColor: '#168FD6',
      buttonTextColor: 'text-white',
    },
    ADVANCED: {
      name: isRu ? 'Institutional' : 'Institutional',
      description: isRu
        ? 'Для десков и команд — автоматизация, объединённый просмотр стен и 90 дней истории.'
        : 'Desks and teams — automation, combined wall view & 90-day history.',
      icon: <Sparkles size={16} className="text-[#F59E0B]" />,
      features: [
        { label: isRu ? 'Все 12 криптобирж + акции США' : 'All 12 crypto exchanges + US stocks', included: true },
        { label: isRu ? <>До <strong>250 инструментов в вотчлисте</strong></> : <>Up to <strong>250 watchlist items</strong></>, included: true },
        { label: isRu ? <>До <strong>100 правил алертов</strong></> : <>Up to <strong>100 alert rules</strong></>, included: true },
        { label: isRu ? 'Скринер, Focus View и Чёрный список' : 'Screener, Focus View & Blacklist', included: true },
        { label: isRu ? <>Радар стен и спуфинга — <strong>Fast (250 мс)</strong></> : <>Wall & Spoof Radar — <strong>Fast (250ms)</strong></>, included: true },
        { label: isRu ? 'Киты, всплески, фандинг и OI' : 'Whales, Spikes, Funding & OI', included: true },
        { label: isRu ? 'Алерты в терминале, Telegram и Email' : 'In-app, Telegram & Email alerts', included: true },
        { label: isRu ? <><strong>Арбитраж и Трейдинг</strong></> : <><strong>Arbitrage & Trading</strong></>, included: true },
        { label: isRu ? <><strong>Webhook-алерты</strong></> : <><strong>Webhook alerts</strong></>, included: true },
        { label: isRu ? <><strong>Объединённый просмотр стен</strong></> : <><strong>Combined wall view</strong></>, included: true },
        { label: isRu ? <>История: <strong>90 дней</strong></> : <>History: <strong>90 days</strong></>, included: true },
      ],
      accentColor: '#3B82F6',
    },
  };
}
