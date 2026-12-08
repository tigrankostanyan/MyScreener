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
      name: isRu ? 'FREE Старт' : 'FREE Starter',
      description: isRu ? 'Базовый скрининг для частных трейдеров.' : 'Essential screening for retail traders.',
      icon: <ShieldCheck size={16} className="text-muted" />,
      features: [
        { label: isRu ? <>До <strong>10 инструментов в избранном</strong></> : <>Up to <strong>10 Watchlist Items</strong></>, included: true },
        { label: isRu ? <>До <strong>3 активных правил алертов</strong></> : <>Up to <strong>3 Active Alert Rules</strong></>, included: true },
        { label: isRu ? 'Уведомления об алертах в приложении' : 'In-App alert notifications', included: true },
        { label: isRu ? 'Потоки Binance Спот и Фьючерсы' : 'Binance Spot & Futures feeds', included: true },
        { label: isRu ? 'Алерты в Telegram и через вебхуки' : 'Telegram & Webhook alerts', included: false },
        { label: isRu ? 'Межбиржевая агрегация стен ликвидности' : 'Cross-exchange wall aggregation', included: false },
      ],
      accentColor: '#24C4E8',
    },
    PRO: {
      name: isRu ? 'PRO Трейдер' : 'PRO Trader',
      description: isRu ? 'Для активных трейдеров на пробоях и импульсах.' : 'For active breakout & momentum traders.',
      icon: <Zap size={16} className="text-[#24C4E8]" />,
      features: [
        { label: isRu ? <>До <strong>50 инструментов в избранном</strong></> : <>Up to <strong>50 Watchlist Items</strong></>, included: true },
        { label: isRu ? <>До <strong>20 активных правил алертов</strong></> : <>Up to <strong>20 Active Alert Rules</strong></>, included: true },
        { label: isRu ? <>Прямая отправка в <strong>Telegram и на Email</strong></> : <><strong>Telegram & Email</strong> direct dispatch</>, included: true },
        { label: isRu ? <>История стен ликвидности за <strong>30 дней</strong></> : <><strong>30-Day</strong> Historical wall lookbacks</>, included: true },
        { label: isRu ? 'Все 10 мировых бирж и потоки акций' : 'All 10 global exchanges & stock feeds', included: true },
        { label: isRu ? 'Пользовательские вебхуки для торговых ботов' : 'Custom Trading Bot Webhooks', included: false },
      ],
      badgeLabel: isRu ? 'ПОПУЛЯРНЫЙ' : 'MOST POPULAR',
      accentColor: '#168FD6',
      buttonTextColor: 'text-white',
    },
    ADVANCED: {
      name: isRu ? 'ADVANCED Квант' : 'ADVANCED Quant',
      description: isRu ? 'Для алгофондов, квантов и профессиональных трейдеров.' : 'For algorithmic funds, quants, and power users.',
      icon: <Sparkles size={16} className="text-[#3B82F6]" />,
      features: [
        { label: isRu ? <><strong>250</strong> инструментов в избранном</> : <><strong>250</strong> Watchlist Items</>, included: true },
        { label: isRu ? <><strong>100</strong> активных правил алертов</> : <><strong>100</strong> Active Alert Rules</>, included: true },
        { label: isRu ? <><strong>Пользовательские вебхуки</strong> (с подписью HMAC)</> : <><strong>Custom Webhooks</strong> (HMAC signed)</>, included: true },
        { label: isRu ? <><strong>Межбиржевая</strong> агрегация стен ликвидности</> : <><strong>Cross-Exchange</strong> Wall Aggregation</>, included: true },
        { label: isRu ? <>История глубины и жизни стен за <strong>90 дней</strong></> : <><strong>90-Day</strong> Depth History & Lifecycle Timeline</>, included: true },
        { label: isRu ? '15 одновременных SSE-потоков и устройств' : '15 concurrent realtime SSE / multi-device feeds', included: true },
      ],
      accentColor: '#3B82F6',
    },
  };
}
