export interface ReviewItem {
  name: string;
  initials: string;
  avatarBg: string;
  meta: string;
  metaRu: string;
  rating: number;
  title: string;
  titleRu: string;
  body: string;
  bodyRu: string;
}

export const REVIEWS_ROW_1: ReviewItem[] = [
  {
    name: 'Alex M.',
    initials: 'AM',
    avatarBg: 'from-[#24C4E8]/30 to-[#168FD6]/20 text-[#BCEFFF]',
    meta: '2 days ago · US',
    metaRu: '2 дня назад · США',
    rating: 5,
    title: 'Caught a $6M BTC wall before the bounce',
    titleRu: 'Поймал стену $6M по BTC до отскока',
    body: 'The 250ms L2 wall detection is genuinely faster than anything else I have used. Spotted an institutional bid wall on Binance Perp and caught the entire reversal cleanly.',
    bodyRu:
      'Детекция стен L2 за 250 мс реально быстрее всего, чем я пользовался. Заметил крупную плотность на покупку на Binance Perp и чисто забрал весь разворот.',
  },
  {
    name: 'Marcus K.',
    initials: 'MK',
    avatarBg: 'from-[#168FD6]/30 to-[#173D9A]/20 text-[#BCEFFF]',
    meta: '5 days ago · UK',
    metaRu: '5 дней назад · Великобритания',
    rating: 5,
    title: 'Zero lag across 10+ exchanges',
    titleRu: 'Ноль задержек по 10+ биржам',
    body: 'Running multi-venue funding and open interest filters used to require three different tabs. MyScreener puts Binance, Bybit, OKX, and US equities in one crisp terminal.',
    bodyRu:
      'Раньше для фильтров по фандингу и открытому интересу приходилось держать три вкладки. MyScreener объединяет Binance, Bybit, OKX и акции США в одном терминале.',
  },
  {
    name: 'Elena V.',
    initials: 'EV',
    avatarBg: 'from-[#2455C3]/30 to-[#168FD6]/20 text-[#BCEFFF]',
    meta: '1 week ago · DE',
    metaRu: '1 неделю назад · Германия',
    rating: 5,
    title: 'Telegram wall alerts are instant',
    titleRu: 'Алерты в Telegram приходят мгновенно',
    body: 'Configured HMAC webhooks and Telegram alerts for confirmed walls above $2M. Delivery is literally sub-second and completely eliminated staring at charts all day.',
    bodyRu:
      'Настроила HMAC-вебхуки и алерты в Telegram на подтверждённые стены от $2M. Доставка занимает доли секунды — больше не нужно сидеть у графиков весь день.',
  },
  {
    name: 'Daniel R.',
    initials: 'DR',
    avatarBg: 'from-[#168FD6]/30 to-[#173D9A]/20 text-[#BCEFFF]',
    meta: '2 weeks ago · CA',
    metaRu: '2 недели назад · Канада',
    rating: 5,
    title: 'Best L2 order flow UI in crypto',
    titleRu: 'Лучший интерфейс анализа стакана L2',
    body: 'Most order book tools look like 2005 spreadsheets. This feels like a modern institutional workstation—clean imbalance bars, crisp depth ladders, and zero clutter.',
    bodyRu:
      'Большинство инструментов для стакана выглядят как таблицы из 2005 года. Здесь — современный институциональный терминал: чёткий дисбаланс, читаемый стакан и никакого шума.',
  },
  {
    name: 'Sophia T.',
    initials: 'ST',
    avatarBg: 'from-[#168FD6]/30 to-[#173D9A]/20 text-[#BCEFFF]',
    meta: '3 weeks ago · SG',
    metaRu: '3 недели назад · Сингапур',
    rating: 5,
    title: 'Spoofing filter saved me multiple times',
    titleRu: 'Фильтр спуфинга выручал не раз',
    body: 'Distinguishing between Forming and Confirmed walls with live duration tracking makes a massive difference. No more chasing fake liquidity sweeps.',
    bodyRu:
      'Разделение на формирующиеся и подтверждённые плотности с таймером жизни стены кардинально меняет дело. Больше не попадаюсь на фейковые подставления.',
  },
];

export const REVIEWS_ROW_2: ReviewItem[] = [
  {
    name: 'DavidFx',
    initials: 'DF',
    avatarBg: 'from-[#173D9A]/35 to-[#2455C3]/25 text-[#BCEFFF]',
    meta: '4 days ago · NL',
    metaRu: '4 дня назад · Нидерланды',
    rating: 5,
    title: 'Smooth experience from day one',
    titleRu: 'Удобно с первого дня работы',
    body: 'Quick response every time I reach out to support. The screener presets and custom watchlists make morning prep take 2 minutes instead of 40.',
    bodyRu:
      'Поддержка отвечает оперативно. Пресеты скринера и собственные вотчлисты сократили утренний отбор монет с 40 минут до пары минут.',
  },
  {
    name: 'Liam H.',
    initials: 'LH',
    avatarBg: 'from-[#168FD6]/30 to-[#24C4E8]/20 text-[#BCEFFF]',
    meta: '1 week ago · AU',
    metaRu: '1 неделю назад · Австралия',
    rating: 5,
    title: 'Finally real institutional order flow',
    titleRu: 'Наконец-то настоящий поток ордеров',
    body: 'Having volume spike detection right next to live bid/ask wall distance % gives me an immediate edge on SOL and ETH perpetual breakouts.',
    bodyRu:
      'Детекция всплесков объёма рядом с дистанцией до стен bid/ask в % даёт ощутимое преимущество на пробоях фьючерсов SOL и ETH.',
  },
  {
    name: 'Kenji N.',
    initials: 'KN',
    avatarBg: 'from-[#24C4E8]/30 to-[#173D9A]/20 text-[#BCEFFF]',
    meta: '2 weeks ago · JP',
    metaRu: '2 недели назад · Япония',
    rating: 5,
    title: 'Rock-solid during high volatility',
    titleRu: 'Стабильная работа на высокой волатильности',
    body: 'Even during CPI spikes when other web terminals freeze up, MyScreener keeps streaming 250ms order book updates without dropping a single frame.',
    bodyRu:
      'Даже на выходе CPI, когда другие веб-терминалы зависают, MyScreener продолжает транслировать стакан с шагом 250 мс без единого фриза.',
  },
  {
    name: 'Arman S.',
    initials: 'AS',
    avatarBg: 'from-[#168FD6]/25 to-[#173D9A]/20 text-[#BCEFFF]',
    meta: '3 weeks ago · AM',
    metaRu: '3 недели назад · Армения',
    rating: 5,
    title: 'Worth every cent for active scalpers',
    titleRu: 'Окупается в первую неделю для скальперов',
    body: 'Paid for my annual subscription on the very first week just by tracking NVDA and BTC liquidity clusters. Cleanest trading workflow I have ever used.',
    bodyRu:
      'Годовая подписка окупилась в первую же неделю на кластерах ликвидности по NVDA и BTC. Самый чистый и быстрый рабочий процесс.',
  },
  {
    name: 'Chloe B.',
    initials: 'CB',
    avatarBg: 'from-[#2455C3]/30 to-[#2455C3]/20 text-[#BCEFFF]',
    meta: '1 month ago · CH',
    metaRu: '1 месяц назад · Швейцария',
    rating: 5,
    title: 'All-in-one workstation that actually delivers',
    titleRu: 'Универсальный терминал, который реально работает',
    body: 'Replaced two paid data feeds with MyScreener. The L2 Focus view with whale tracer events and depth chart is ridiculously accurate.',
    bodyRu:
      'Заменила два платных фида данных одним MyScreener. Режим L2 Фокус с трекером крупных ордеров и графиком глубины работает безупречно.',
  },
];
