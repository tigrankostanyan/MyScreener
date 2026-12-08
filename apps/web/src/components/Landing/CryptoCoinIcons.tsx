import React from 'react';

export type CoinSymbol =
  | 'BTC'
  | 'ETH'
  | 'USDT'
  | 'SOL'
  | 'BNB'
  | 'XRP'
  | 'SUI'
  | 'AVAX'
  | 'ADA'
  | 'LINK'
  | 'TON'
  | 'DOGE';

export interface CoinMeta {
  symbol: CoinSymbol;
  name: string;
  color: string;
  rgb: string;
}

export const COIN_META: Record<CoinSymbol, CoinMeta> = {
  BTC: { symbol: 'BTC', name: 'Bitcoin', color: '#F7931A', rgb: '247, 147, 26' },
  ETH: { symbol: 'ETH', name: 'Ethereum', color: '#7B93FF', rgb: '123, 147, 255' },
  USDT: { symbol: 'USDT', name: 'Tether', color: '#26A17B', rgb: '38, 161, 123' },
  SOL: { symbol: 'SOL', name: 'Solana', color: '#14F195', rgb: '118, 168, 255' },
  BNB: { symbol: 'BNB', name: 'BNB', color: '#F3BA2F', rgb: '243, 186, 47' },
  XRP: { symbol: 'XRP', name: 'XRP', color: '#C4D7E8', rgb: '196, 215, 232' },
  SUI: { symbol: 'SUI', name: 'Sui', color: '#4DA2FF', rgb: '77, 162, 255' },
  AVAX: { symbol: 'AVAX', name: 'Avalanche', color: '#E84142', rgb: '232, 65, 66' },
  ADA: { symbol: 'ADA', name: 'Cardano', color: '#3B82F6', rgb: '59, 130, 246' },
  LINK: { symbol: 'LINK', name: 'Chainlink', color: '#4B7BF5', rgb: '75, 123, 245' },
  TON: { symbol: 'TON', name: 'Toncoin', color: '#0098EA', rgb: '0, 152, 234' },
  DOGE: { symbol: 'DOGE', name: 'Dogecoin', color: '#D4B44A', rgb: '212, 180, 74' },
};

interface CryptoCoinIconProps {
  symbol: CoinSymbol;
  className?: string;
}

export function CryptoCoinIcon({ symbol, className = 'w-6 h-6 sm:w-7 sm:h-7' }: CryptoCoinIconProps) {
  const { color } = COIN_META[symbol];

  switch (symbol) {
    case 'BTC':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M22.5 14.1c.35-2.34-1.43-3.6-3.87-4.44l.79-3.17-1.93-.48-.77 3.09c-.51-.13-1.03-.25-1.55-.37l.78-3.11-1.93-.48-.79 3.17c-.42-.1-.83-.19-1.23-.29l-2.66-.66-.51 2.06s1.43.33 1.4.35c.78.19.92.71.9 1.12l-.9 3.62c.05.01.12.03.2.06l-.2-.05-1.26 5.07c-.1.24-.34.6-.88.46.02.03-1.4-.35-1.4-.35l-.96 2.21 2.51.63c.47.12.93.24 1.38.35l-.8 3.21 1.93.48.79-3.17c.53.14 1.04.27 1.54.4l-.79 3.15 1.93.48.8-3.2c3.29.62 5.76.37 6.8-2.6.84-2.39-.04-3.77-1.77-4.67 1.26-.29 2.21-1.12 2.46-2.83zm-4.4 6.17c-.6 2.39-4.63 1.1-5.94.77l1.06-4.25c1.31.33 5.5.97 4.88 3.48zm.6-6.21c-.54 2.18-3.9 1.07-4.99.8l.96-3.86c1.09.27 4.59.78 4.03 3.06z"
            fill={color}
          />
        </svg>
      );

    case 'ETH':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4L9.2 15.85L16 19.9L22.8 15.85L16 4Z" fill={color} fillOpacity="0.92" />
          <path d="M16 4L9.2 15.85L16 19.9V4Z" fill="#FFFFFF" fillOpacity="0.22" />
          <path d="M16 21.35L9.2 17.3L16 28L22.8 17.3L16 21.35Z" fill={color} fillOpacity="0.78" />
          <path d="M16 21.35L9.2 17.3L16 28V21.35Z" fill="#FFFFFF" fillOpacity="0.16" />
        </svg>
      );

    case 'USDT':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M17.85 17.28v-.01c-.12.01-.74.05-2.12.05-1.1 0-1.87-.03-2.15-.05v.01c-4.24-.19-7.4-.93-7.4-1.82 0-.89 3.16-1.63 7.4-1.82v2.9c.28.02 1.07.07 2.17.07 1.32 0 1.98-.06 2.1-.07v-2.9c4.23.19 7.38.93 7.38 1.82 0 .89-3.15 1.63-7.38 1.82zm0-3.94v-2.6h5.87V7H8.28v3.74h5.87v2.6c-4.78.22-8.38 1.18-8.38 2.33 0 1.15 3.6 2.11 8.38 2.33V26h3.7v-8c4.77-.22 8.36-1.18 8.36-2.33 0-1.15-3.59-2.11-8.36-2.33z"
            fill={color}
          />
        </svg>
      );

    case 'SOL':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ms-sol-grad" x1="6" y1="26" x2="26" y2="6" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9945FF" />
              <stop offset="52%" stopColor="#4F9CF9" />
              <stop offset="100%" stopColor="#14F195" />
            </linearGradient>
          </defs>
          <path
            d="M8.4 21.4a.9.9 0 0 1 .64-.26h15.72c.4 0 .6.49.32.77l-2.66 2.66a.9.9 0 0 1-.64.26H6.06c-.4 0-.6-.49-.32-.77l2.66-2.66z"
            fill="url(#ms-sol-grad)"
          />
          <path
            d="M8.4 7.43a.9.9 0 0 1 .64-.26h15.72c.4 0 .6.49.32.77l-2.66 2.66a.9.9 0 0 1-.64.26H6.06c-.4 0-.6-.49-.32-.77L8.4 7.43z"
            fill="url(#ms-sol-grad)"
          />
          <path
            d="M22.42 14.37a.9.9 0 0 0-.64-.26H6.06c-.4 0-.6.49-.32.77l2.66 2.66a.9.9 0 0 0 .64.26h15.72c.4 0 .6-.49.32-.77l-2.66-2.66z"
            fill="url(#ms-sol-grad)"
          />
        </svg>
      );

    case 'BNB':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 5.5l4.4 4.4-2.2 2.2L16 9.9l-2.2 2.2-2.2-2.2L16 5.5zm0 21l4.4-4.4-2.2-2.2-2.2 2.2-2.2-2.2-2.2 2.2L16 26.5zM5.5 16l2.2-2.2 2.2 2.2-2.2 2.2L5.5 16zm21 0l-2.2-2.2-2.2 2.2 2.2 2.2 2.2-2.2zM16 13.3l2.7 2.7-2.7 2.7-2.7-2.7 2.7-2.7z"
            fill={color}
          />
        </svg>
      );

    case 'XRP':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M23.1 7h2.7l-6.2 6.1a5.1 5.1 0 0 1-7.2 0L6.2 7h2.7l4.85 4.78a3.2 3.2 0 0 0 4.5 0L23.1 7zm-14.2 18H6.2l6.2-6.1a5.1 5.1 0 0 1 7.2 0L25.8 25h-2.7l-4.85-4.78a3.2 3.2 0 0 0-4.5 0L8.9 25z"
            fill={color}
          />
        </svg>
      );

    case 'SUI':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 5.2c-.35 0-.68.18-.87.48C13.1 8.85 9 14.3 9 18.6c0 4.1 3.13 7.2 7 7.2s7-3.1 7-7.2c0-4.3-4.1-9.75-6.13-12.92-.19-.3-.52-.48-.87-.48zm-3.2 16.95c-1.1-.95-1.75-2.32-1.75-3.8 0-1.22.48-2.65 1.32-4.18.18-.32.65-.25.73.11.42 1.88 1.56 3.04 3.16 3.92 1.48.82 2.4 1.66 2.58 3.08.05.38-.23.73-.61.78-.5.07-1.05.1-1.63.1-1.42 0-2.78-.01-3.8-.01z"
            fill={color}
          />
        </svg>
      );

    case 'AVAX':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M15.1 8.2c.4-.7 1.4-.7 1.8 0l2.4 4.2c.25.43.25.97 0 1.4l-4.9 8.6c-.25.43-.72.7-1.22.7H8.4c-.8 0-1.3-.87-.9-1.56L15.1 8.2zm5.5 9.1c.4-.7 1.4-.7 1.8 0l2.2 3.85c.4.7-.1 1.55-.9 1.55h-4.4c-.8 0-1.3-.85-.9-1.55l2.2-3.85z"
            fill={color}
          />
        </svg>
      );

    case 'ADA':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="11.2" r="1.75" fill={color} />
          <circle cx="20.15" cy="13.6" r="1.75" fill={color} />
          <circle cx="20.15" cy="18.4" r="1.75" fill={color} />
          <circle cx="16" cy="20.8" r="1.75" fill={color} />
          <circle cx="11.85" cy="18.4" r="1.75" fill={color} />
          <circle cx="11.85" cy="13.6" r="1.75" fill={color} />
          <circle cx="16" cy="6.8" r="1.15" fill={color} fillOpacity="0.85" />
          <circle cx="23.95" cy="11.4" r="1.15" fill={color} fillOpacity="0.85" />
          <circle cx="23.95" cy="20.6" r="1.15" fill={color} fillOpacity="0.85" />
          <circle cx="16" cy="25.2" r="1.15" fill={color} fillOpacity="0.85" />
          <circle cx="8.05" cy="20.6" r="1.15" fill={color} fillOpacity="0.85" />
          <circle cx="8.05" cy="11.4" r="1.15" fill={color} fillOpacity="0.85" />
          <circle cx="20.5" cy="8.2" r="0.8" fill={color} fillOpacity="0.6" />
          <circle cx="25" cy="16" r="0.8" fill={color} fillOpacity="0.6" />
          <circle cx="20.5" cy="23.8" r="0.8" fill={color} fillOpacity="0.6" />
          <circle cx="11.5" cy="23.8" r="0.8" fill={color} fillOpacity="0.6" />
          <circle cx="7" cy="16" r="0.8" fill={color} fillOpacity="0.6" />
          <circle cx="11.5" cy="8.2" r="0.8" fill={color} fillOpacity="0.6" />
        </svg>
      );

    case 'LINK':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 5.5L7 10.7v10.6l9 5.2 9-5.2V10.7L16 5.5zm5.2 13.6L16 22.1l-5.2-3v-6.2l5.2-3 5.2 3v6.2z"
            fill={color}
          />
        </svg>
      );

    case 'TON':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M10.1 8.5h11.8c2.1 0 3.4 2.3 2.35 4.1L16.95 25c-.42.72-1.48.72-1.9 0L7.75 12.6C6.7 10.8 8 8.5 10.1 8.5zm4.95 11.7V11H10.1c-.48 0-.77.52-.53.93l5.48 8.27zm1.9 0l5.48-8.27c.24-.41-.05-.93-.53-.93h-4.95v9.2z"
            fill={color}
          />
        </svg>
      );

    case 'DOGE':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M11 8h5.2c4.7 0 7.8 3.2 7.8 8s-3.1 8-7.8 8H11v-6.6H8.8v-2.8H11V8zm3.2 2.9v3.7h4.2v2.8h-4.2v3.7h1.9c2.9 0 4.6-2 4.6-5.1s-1.7-5.1-4.6-5.1h-1.9z"
            fill={color}
          />
        </svg>
      );
  }
}
