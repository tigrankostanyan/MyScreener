import type { CoinSymbol } from './CryptoCoinIcons';

export interface StepItem {
  num: string;
  titleEn: string;
  titleRu: string;
  descriptionEn: string;
  descriptionRu: string;
}

export const ONBOARDING_STEPS: StepItem[] = [
  {
    num: '01',
    titleEn: 'Create Account.',
    titleRu: 'Создайте аккаунт.',
    descriptionEn:
      'Sign in with Google or email in seconds — instant access to live multi-venue order books with zero setup friction.',
    descriptionRu:
      'Войдите через Google или по email за пару секунд — мгновенный доступ к живым стаканам ордеров без сложной настройки.',
  },
  {
    num: '02',
    titleEn: 'Configure Wall Filters.',
    titleRu: 'Настройте фильтры стен.',
    descriptionEn:
      'Set your USD liquidity thresholds, volume spikes, funding anomalies, and sub-50ms Telegram or webhook alerts.',
    descriptionRu:
      'Задайте пороги ликвидности в USD, всплески объёма, аномалии ставки финансирования и алерты в Telegram или вебхуки быстрее 50 мс.',
  },
  {
    num: '03',
    titleEn: 'Start Screening.',
    titleRu: 'Запустите скрининг.',
    descriptionEn:
      'Track 5,240+ spot, perpetual, and US equity pairs across 10+ exchanges in 250ms with institutional-grade tools.',
    descriptionRu:
      'Отслеживайте 5 240+ пар на споте, фьючерсах и рынке акций США с 10+ бирж с обновлением 250 мс и инструментами институционального уровня.',
  },
];

export type ConstellationItem =
  | { type: 'coin'; symbol: CoinSymbol }
  | { type: 'core' };

export const CONSTELLATION_ROWS: ConstellationItem[][] = [
  [
    { type: 'coin', symbol: 'SUI' },
    { type: 'coin', symbol: 'BTC' },
    { type: 'coin', symbol: 'ETH' },
    { type: 'coin', symbol: 'BNB' },
    { type: 'coin', symbol: 'SOL' },
    { type: 'coin', symbol: 'USDT' },
    { type: 'coin', symbol: 'AVAX' },
    { type: 'coin', symbol: 'LINK' },
    { type: 'coin', symbol: 'XRP' },
    { type: 'coin', symbol: 'TON' },
    { type: 'coin', symbol: 'ADA' },
  ],
  [
    { type: 'coin', symbol: 'DOGE' },
    { type: 'coin', symbol: 'SOL' },
    { type: 'coin', symbol: 'BNB' },
    { type: 'coin', symbol: 'USDT' },
    { type: 'coin', symbol: 'BTC' },
    { type: 'core' },
    { type: 'coin', symbol: 'ETH' },
    { type: 'coin', symbol: 'USDT' },
    { type: 'coin', symbol: 'SOL' },
    { type: 'coin', symbol: 'LINK' },
    { type: 'coin', symbol: 'AVAX' },
  ],
  [
    { type: 'coin', symbol: 'BTC' },
    { type: 'coin', symbol: 'TON' },
    { type: 'coin', symbol: 'XRP' },
    { type: 'coin', symbol: 'ADA' },
    { type: 'coin', symbol: 'SUI' },
    { type: 'coin', symbol: 'ETH' },
    { type: 'coin', symbol: 'DOGE' },
    { type: 'coin', symbol: 'BNB' },
    { type: 'coin', symbol: 'USDT' },
    { type: 'coin', symbol: 'AVAX' },
    { type: 'coin', symbol: 'SOL' },
  ],
];

export function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export interface MedallionEntry {
  el: HTMLDivElement;
  iconEl: HTMLDivElement | null;
  rgb: string;
}

export interface MedallionCenter {
  cx: number;
  cy: number;
  idleIllum: number;
}

export interface ConstellationLightState {
  curX: number;
  curY: number;
  targetX: number;
  targetY: number;
  hover: number;
  targetHover: number;
  initialized: boolean;
  rafId: number;
}

export function applyConstellationLighting(
  st: ConstellationLightState,
  spotlightEl: HTMLDivElement | null,
  medallions: Map<string, MedallionEntry>,
  centers: Map<string, MedallionCenter>
): boolean {
  st.curX += (st.targetX - st.curX) * 0.18;
  st.curY += (st.targetY - st.curY) * 0.18;
  st.hover += (st.targetHover - st.hover) * 0.15;

  if (spotlightEl) {
    const radius = 290;
    spotlightEl.style.transform = `translate3d(${(st.curX - radius).toFixed(1)}px, ${(st.curY - radius).toFixed(1)}px, 0)`;
    spotlightEl.style.opacity = (0.24 + st.hover * 0.76).toFixed(3);
  }

  medallions.forEach(({ el, iconEl, rgb }, key) => {
    const info = centers.get(key);
    if (!info) return;
    const d = Math.hypot(info.cx - st.curX, info.cy - st.curY);
    const spotProx = smoothstep01(1 - d / 270) * st.hover;
    const idleComponent = info.idleIllum * (1 - st.hover * 0.35);
    const illum = Math.min(1, Math.max(idleComponent, spotProx + idleComponent * 0.25));

    el.style.opacity = (0.12 + illum * 0.88).toFixed(3);
    el.style.background = `radial-gradient(circle at 50% 30%, rgba(${rgb}, ${(0.02 + illum * 0.28).toFixed(3)}) 0%, rgba(8, 14, 26, 0.92) 74%)`;
    el.style.borderColor = `rgba(${rgb}, ${(0.07 + illum * 0.65).toFixed(3)})`;
    el.style.boxShadow = `0 0 ${(illum * 34).toFixed(1)}px rgba(${rgb}, ${(illum * 0.48).toFixed(3)}), inset 0 0 ${(illum * 18).toFixed(1)}px rgba(${rgb}, ${(illum * 0.22).toFixed(3)})`;
    el.style.transform = `scale(${(1 + spotProx * 0.12).toFixed(3)})`;

    if (iconEl) {
      iconEl.style.opacity = (0.32 + illum * 0.68).toFixed(3);
      iconEl.style.filter =
        spotProx > 0.04
          ? `drop-shadow(0 0 ${(spotProx * 12).toFixed(1)}px rgba(${rgb}, ${(spotProx * 0.88).toFixed(3)}))`
          : 'none';
    }
  });

  const dx = Math.abs(st.targetX - st.curX);
  const dy = Math.abs(st.targetY - st.curY);
  const dh = Math.abs(st.targetHover - st.hover);
  return dx > 0.35 || dy > 0.35 || dh > 0.004;
}
