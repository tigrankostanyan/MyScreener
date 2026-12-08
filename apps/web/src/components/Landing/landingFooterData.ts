export type DockIconId = 'walls' | 'screener' | 'focus' | 'alerts' | 'terminal';

export interface DockMode {
  id: DockIconId;
  label: string;
  labelRu: string;
  badge: string;
  badgeRu: string;
  titleTop: string;
  titleTopRu: string;
  titleBottom: string;
  titleBottomRu: string;
  subtitle: string;
  subtitleRu: string;
  accent: string;
  secondaryAccent: string;
  points: number[];
}

export const DOCK_MODES: DockMode[] = [
  {
    id: 'walls',
    label: 'Walls',
    labelRu: 'Стены',
    badge: 'Institutional Wall Engine',
    badgeRu: 'Движок стен ликвидности',
    titleTop: 'The Fastest Institutional',
    titleTopRu: 'Самый быстрый сканер',
    titleBottom: 'Liquidity Screener',
    titleBottomRu: 'стен ликвидности',
    subtitle:
      'Detect forming and confirmed bid/ask walls across 10+ global exchanges in 250ms—before price breaks.',
    subtitleRu:
      'Находите формирующиеся и подтверждённые стены bid/ask на 10+ мировых биржах за 250 мс — до импульса цены.',
    accent: '#24C4E8',
    secondaryAccent: '#168FD6',
    points: [0.32, 0.24, 0.56, 0.44, 0.54, 0.48, 0.68, 0.46, 0.28, 0.42, 0.36, 0.58, 0.22, 0.64, 0.48, 0.78, 0.52, 0.68, 0.42, 0.82, 0.62, 0.34, 0.50],
  },
  {
    id: 'screener',
    label: 'Screener',
    labelRu: 'Скринер',
    badge: 'Multi-Venue Scanner',
    badgeRu: 'Мультибиржевой сканер',
    titleTop: 'Scan 5,240+ Markets',
    titleTopRu: 'Скрининг 5 240+ рынков',
    titleBottom: 'In One Live Stream',
    titleBottomRu: 'в одном живом потоке',
    subtitle:
      'Filter spot, perpetuals, and US equities simultaneously by volume spikes, funding rate, and open interest.',
    subtitleRu:
      'Фильтруйте спот, бессрочные фьючерсы и акции США одновременно по всплескам объёма, фандингу и открытому интересу.',
    accent: '#24C4E8',
    secondaryAccent: '#1171B2',
    points: [0.22, 0.34, 0.28, 0.48, 0.42, 0.62, 0.50, 0.72, 0.60, 0.52, 0.68, 0.76, 0.64, 0.80, 0.70, 0.58, 0.74, 0.86, 0.72, 0.64, 0.78, 0.84, 0.76],
  },
  {
    id: 'focus',
    label: 'L2 Focus',
    labelRu: 'L2 Фокус',
    badge: 'Depth Precision',
    badgeRu: 'Точность стакана L2',
    titleTop: 'Real-Time L2 Depth',
    titleTopRu: 'Глубина стакана L2',
    titleBottom: 'And Whale Telemetry',
    titleBottomRu: 'и телеметрия китов',
    subtitle:
      'Inspect live order book imbalance, bid/ask pressure ladders, and institutional block prints in real time.',
    subtitleRu:
      'Анализируйте дисбаланс стакана, давление bid/ask и крупные институциональные принты в реальном времени.',
    accent: '#24C4E8',
    secondaryAccent: '#168FD6',
    points: [0.46, 0.52, 0.38, 0.64, 0.58, 0.34, 0.52, 0.74, 0.40, 0.58, 0.66, 0.44, 0.78, 0.54, 0.36, 0.68, 0.72, 0.48, 0.62, 0.84, 0.56, 0.42, 0.64],
  },
  {
    id: 'alerts',
    label: 'Alerts',
    labelRu: 'Алерты',
    badge: 'Sub-50ms Dispatch',
    badgeRu: 'Доставка <50 мс',
    titleTop: 'Instant Telegram &',
    titleTopRu: 'Мгновенный Telegram',
    titleBottom: 'Webhook Automation',
    titleBottomRu: 'и вебхук-автоматизация',
    subtitle:
      'Route custom breakout, funding anomaly, and wall-formation triggers directly to Telegram or HMAC webhooks.',
    subtitleRu:
      'Отправляйте сигналы пробоев, аномалий фандинга и появления стен напрямую в Telegram или HMAC-вебхуки.',
    accent: '#24C4E8',
    secondaryAccent: '#168FD6',
    points: [0.26, 0.28, 0.62, 0.30, 0.34, 0.74, 0.32, 0.36, 0.68, 0.28, 0.40, 0.82, 0.38, 0.32, 0.72, 0.44, 0.36, 0.78, 0.46, 0.34, 0.66, 0.38, 0.54],
  },
  {
    id: 'terminal',
    label: 'Terminal',
    labelRu: 'Терминал',
    badge: 'Zero-Lag Execution',
    badgeRu: 'Без задержек',
    titleTop: 'Stop Trading Blind.',
    titleTopRu: 'Хватит торговать вслепую.',
    titleBottom: 'Spot The Walls First',
    titleBottomRu: 'Видьте стены первыми',
    subtitle:
      'Sign in with Google in one click and unlock institutional order book intelligence across crypto and equities.',
    subtitleRu:
      'Войдите через Google в один клик и получите институциональную аналитику стакана по крипте и акциям.',
    accent: '#BCEFFF',
    secondaryAccent: '#168FD6',
    points: [0.30, 0.44, 0.38, 0.54, 0.64, 0.48, 0.60, 0.70, 0.54, 0.44, 0.62, 0.72, 0.58, 0.68, 0.80, 0.66, 0.76, 0.84, 0.70, 0.86, 0.74, 0.62, 0.78],
  },
];
