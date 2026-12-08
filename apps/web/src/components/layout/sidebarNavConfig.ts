import type React from 'react';
import {
  TrendingUp,
  ShieldAlert,
  Layers,
  Eye,
  History,
  Ban,
  Settings,
  CheckCircle2,
  SlidersHorizontal,
  ShieldCheck,
  User,
  Percent,
  ArrowLeftRight,
  Zap,
  Radar,
} from 'lucide-react';
import type { TranslationKey } from '@/i18n';

export type NavTab =
  | 'screener'
  | 'funding-oi'
  | 'arbitrage'
  | 'spikes'
  | 'whales'
  | 'walls'
  | 'alerts'
  | 'trading'
  | 'focus'
  | 'watchlists'
  | 'history'
  | 'blacklist'
  | 'profile'
  | 'settings'
  | 'admin'
  | 'tests';

export const TAB_ROUTES: Record<NavTab, string> = {
  screener: '/screener',
  'funding-oi': '/funding-oi',
  arbitrage: '/arbitrage',
  spikes: '/spikes',
  whales: '/whales',
  walls: '/walls',
  alerts: '/alerts',
  trading: '/trading',
  focus: '/focus',
  watchlists: '/watchlists',
  history: '/history',
  blacklist: '/blacklist',
  profile: '/profile',
  admin: '/admin',
  settings: '/settings',
  tests: '/tests',
};

export interface NavItem {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: 'WALLS_BADGE' | 'ALERTS_BADGE' | string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const PREMIUM_ROUTES = new Set<NavTab>([
  'screener',
  'funding-oi',
  'arbitrage',
  'spikes',
  'whales',
  'alerts',
  'watchlists',
]);

export function buildNavSections(
  isAdmin: boolean,
  t: (key: TranslationKey) => string,
): NavSection[] {
  return [
    {
      title: t('nav.section.markets'),
      items: [
        { id: 'screener', label: t('nav.screener'), icon: TrendingUp },
        { id: 'funding-oi', label: t('nav.fundingOi'), icon: Percent },
        { id: 'arbitrage', label: t('nav.arbitrage'), icon: ArrowLeftRight },
        { id: 'spikes', label: t('nav.spikes'), icon: Zap },
        { id: 'whales', label: t('nav.whaleFlows'), icon: Radar },
        { id: 'walls', label: t('nav.walls'), icon: Layers, badge: 'WALLS_BADGE' },
        { id: 'focus', label: t('nav.focus'), icon: SlidersHorizontal },
      ],
    },
    {
      title: t('nav.section.monitoring'),
      items: [
        { id: 'alerts', label: t('nav.alerts'), icon: ShieldAlert, badge: 'ALERTS_BADGE' },
        { id: 'watchlists', label: t('nav.watchlists'), icon: Eye },
        { id: 'history', label: t('nav.history'), icon: History },
        { id: 'blacklist', label: t('nav.blacklist'), icon: Ban },
      ],
    },
    {
      title: t('nav.section.account'),
      items: [
        { id: 'profile', label: t('nav.profile'), icon: User },
        { id: 'settings', label: t('nav.settings'), icon: Settings },
      ],
    },
    ...(isAdmin
      ? [
          {
            title: t('nav.section.admin'),
            items: [
              { id: 'admin' as NavTab, label: t('nav.admin'), icon: ShieldCheck },
              { id: 'tests' as NavTab, label: t('nav.tests'), icon: CheckCircle2 },
            ],
          },
        ]
      : []),
  ];
}
