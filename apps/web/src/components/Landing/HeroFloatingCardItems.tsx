import React from 'react';
import { motion, type MotionValue } from 'motion/react';
import { useI18n } from '@/i18n';
import { CryptoCoinIcon, type CoinSymbol } from './CryptoCoinIcons';
import { SCANNER_CANDLES } from './heroFloatingCardsData';
import { HERO_TOP_GAINERS } from './landingData';

interface HeroScannerCardProps {
  y: MotionValue<number>;
  opacity: MotionValue<number>;
  inView: boolean;
}

export function HeroScannerCard({ y, opacity, inView }: HeroScannerCardProps) {
  const { tr } = useI18n();

  return (
    <motion.div
      className="hidden sm:block absolute top-[168px] left-4 lg:left-8 xl:left-10 w-[285px] xl:w-[305px] z-30"
      style={{
        y,
        opacity,
        z: 52,
        rotate: -4,
        willChange: 'transform, opacity',
      }}
    >
      <div className="ms-glass-card ms-float-c relative rounded-2xl p-5 overflow-hidden border border-emerald-400/20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/55 to-transparent"
        />

        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981] animate-pulse" />
            <span className="text-[11px] font-semibold tracking-wide text-white">
              {tr('Live Wall Scanner', 'Сканер стен L2')}
            </span>
          </div>
          <span className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 text-[9px] font-mono font-bold text-emerald-300 tracking-wider">
            {tr('BULLISH 72%', 'БЫЧИЙ 72%')}
          </span>
        </div>

        <div className="relative rounded-xl bg-[#040914]/80 border border-white/[0.06] px-2.5 pt-2.5 pb-2 overflow-hidden">
          <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 mb-1 px-0.5">
            <span className="flex items-center gap-1.5 text-slate-200 font-semibold">
              <CryptoCoinIcon symbol="ETH" className="w-3 h-3" />
              {tr('ETH/USDT · 1m', 'ETH/USDT · 1м')}
            </span>
            <span className="text-amber-300/90">
              {tr('BID WALL $4.18M', 'СТЕНА BID $4.18M')}
            </span>
          </div>

          <svg viewBox="0 0 218 92" className="w-full h-[86px] overflow-visible">
            <line x1="0" y1="22" x2="218" y2="22" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <line x1="0" y1="44" x2="218" y2="44" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />

            <line
              x1="0"
              y1="52"
              x2="218"
              y2="52"
              stroke="#F59E0B"
              strokeOpacity="0.65"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {SCANNER_CANDLES.map((c, idx) => (
              <rect
                key={`vol-${idx}`}
                x={c.x - 3.5}
                y={90 - c.vol * 0.65}
                width="7"
                height={c.vol * 0.65}
                rx="1"
                fill={c.up ? 'rgba(16,185,129,0.28)' : 'rgba(244,63,94,0.25)'}
              />
            ))}

            {SCANNER_CANDLES.map((c, idx) => {
              const top = Math.min(c.o, c.c);
              const bodyH = Math.max(4, Math.abs(c.c - c.o));
              const color = c.up ? '#10B981' : '#F43F5E';
              return (
                <g key={`c-${idx}`}>
                  <line
                    x1={c.x}
                    y1={c.h}
                    x2={c.x}
                    y2={c.l}
                    stroke={color}
                    strokeOpacity="0.75"
                    strokeWidth="1.2"
                  />
                  <rect
                    x={c.x - 3.5}
                    y={top}
                    width="7"
                    height={bodyH}
                    rx="1.2"
                    fill={color}
                  />
                </g>
              );
            })}

            <motion.line
              x1="8"
              x2="8"
              y1="2"
              y2="90"
              stroke="#24C4E8"
              strokeWidth="1.5"
              strokeOpacity="0.7"
              initial={{ x: 0 }}
              animate={inView ? { x: [0, 202, 0] } : { x: 0 }}
              transition={
                inView
                  ? { duration: 4.8, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.2 }
              }
            />
          </svg>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono">
          <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] py-1.5">
            <div className="text-[9px] text-slate-400">RSI 14</div>
            <div className="text-[11px] font-bold text-amber-300">64.2</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] py-1.5">
            <div className="text-[9px] text-slate-400">{tr('VOL', 'ОБЪЁМ')}</div>
            <div className="text-[11px] font-bold text-[#24C4E8]">3.8x</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] py-1.5">
            <div className="text-[9px] text-slate-400">{tr('BID IMB', 'ДИСБ. BID')}</div>
            <div className="text-[11px] font-bold text-emerald-400">+68%</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

interface HeroTopGainersCardProps {
  y: MotionValue<number>;
  opacity: MotionValue<number>;
}

export function HeroTopGainersCard({ y, opacity }: HeroTopGainersCardProps) {
  const { tr } = useI18n();

  return (
    <motion.div
      className="absolute bottom-1 right-0 sm:-right-3 lg:-right-6 w-[290px] sm:w-[340px] z-20"
      style={{
        y,
        opacity,
        z: 60,
        rotate: 1.5,
        willChange: 'transform, opacity',
      }}
    >
      <div className="ms-glass-card ms-float-b relative rounded-2xl p-5 sm:p-6 overflow-hidden border border-[#24C4E8]/18">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#24C4E8]/50 to-transparent"
        />

        <div className="flex items-center justify-between mb-3.5">
          <span className="text-xs font-semibold tracking-wide text-white">
            {tr('Top Gainers', 'Лидеры роста')}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            {tr('24h · Live', '24ч · Live')}
          </span>
        </div>

        <div className="space-y-3">
          {HERO_TOP_GAINERS.map((coin) => (
            <div
              key={coin.symbol}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center border"
                  style={{
                    backgroundColor: `${coin.color}1C`,
                    borderColor: `${coin.color}48`,
                    boxShadow: `0 0 12px ${coin.color}22`,
                  }}
                >
                  <CryptoCoinIcon
                    symbol={coin.symbol as CoinSymbol}
                    className="w-4 h-4"
                  />
                </span>
                <div>
                  <div className="font-semibold text-white leading-tight">
                    {coin.name}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    {coin.ticker}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="font-semibold text-slate-100">
                  $
                  {coin.price.toLocaleString('en-US', {
                    minimumFractionDigits: coin.price < 10 ? 3 : 2,
                    maximumFractionDigits: coin.price < 10 ? 3 : 2,
                  })}
                </div>
                <div className="text-[11px] font-medium text-emerald-400">
                  +{coin.change.toFixed(2)}%
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
