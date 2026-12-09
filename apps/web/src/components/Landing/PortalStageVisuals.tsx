import React from 'react';
import { motion, type MotionValue } from 'motion/react';

export const PORTAL_STARS = [
  { x: 14, y: 12, size: 2, delay: '0s' },
  { x: 78, y: 18, size: 1.5, delay: '0.6s' },
  { x: 38, y: 26, size: 2, delay: '1.2s' },
  { x: 64, y: 34, size: 1.5, delay: '1.9s' },
  { x: 22, y: 44, size: 2.5, delay: '0.4s' },
  { x: 84, y: 50, size: 1.5, delay: '1.5s' },
  { x: 48, y: 58, size: 2, delay: '2.1s' },
  { x: 28, y: 68, size: 1.5, delay: '0.9s' },
  { x: 72, y: 74, size: 2, delay: '1.7s' },
  { x: 52, y: 84, size: 1.5, delay: '0.3s' },
  { x: 18, y: 88, size: 2, delay: '1.1s' },
  { x: 86, y: 28, size: 2, delay: '2.4s' },
  { x: 56, y: 14, size: 1.5, delay: '0.8s' },
  { x: 32, y: 80, size: 2, delay: '1.6s' },
];

interface PortalStageVisualsProps {
  innerBackdropOpacity: MotionValue<number>;
  portalScale: MotionValue<number>;
  portalFrameOpacity: MotionValue<number>;
  portalFrameVisibility: MotionValue<'visible' | 'hidden'>;
  portalAuraScale: MotionValue<number>;
  portalAuraOpacity: MotionValue<number>;
  ribbonsOpacity: MotionValue<number>;
  ribbonsScale: MotionValue<number>;
}

export function PortalStageVisuals({
  innerBackdropOpacity,
  portalScale,
  portalFrameOpacity,
  portalFrameVisibility,
  portalAuraScale,
  portalAuraOpacity,
  ribbonsOpacity,
  ribbonsScale,
}: PortalStageVisualsProps) {
  return (
    <>
      <motion.div
        aria-hidden="true"
        style={{ opacity: innerBackdropOpacity }}
        className="pointer-events-none absolute inset-0 bg-[#03060E]"
      >
        {PORTAL_STARS.map((star, idx) => (
          <span
            key={`world-star-${idx}`}
            className="ms-portal-star absolute rounded-full bg-[#BCEFFF]"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
            }}
          />
        ))}
      </motion.div>

      <motion.div
        aria-hidden="true"
        style={{
          scale: portalAuraScale,
          opacity: portalAuraOpacity,
          visibility: portalFrameVisibility,
        }}
        className="pointer-events-none absolute z-[5] w-[420px] sm:w-[480px] h-[540px] sm:h-[620px] rounded-[56px]"
      >
        <div
          className="w-full h-full rounded-[56px]"
          style={{
            background:
              'radial-gradient(ellipse 52% 52% at 50% 56%, rgba(36,196,232,0.42) 0%, rgba(22,143,214,0.18) 38%, rgba(22,143,214,0.04) 58%, transparent 74%)',
          }}
        />
      </motion.div>

      <motion.div
        aria-hidden="true"
        style={{
          scale: portalScale,
          opacity: portalFrameOpacity,
          visibility: portalFrameVisibility,
        }}
        className="pointer-events-none relative z-10 w-[230px] sm:w-[270px] h-[350px] sm:h-[420px] rounded-[22px]"
      >
        <div
          className="relative w-full h-full rounded-[22px] p-[2px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(188,239,255,0.95) 0%, rgba(36,196,232,0.9) 52%, rgba(22,143,214,0.96) 100%)',
          }}
        >
          <div className="relative w-full h-full rounded-[20px] bg-[#030711] overflow-hidden">
            {PORTAL_STARS.slice(0, 10).map((star, idx) => (
              <span
                key={`door-star-${idx}`}
                className="ms-portal-star absolute rounded-full bg-[#BCEFFF]"
                style={{
                  left: `${star.x}%`,
                  top: `${star.y}%`,
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  animationDelay: star.delay,
                }}
              />
            ))}

            <div
              className="absolute inset-x-0 bottom-0 h-44"
              style={{
                background:
                  'radial-gradient(ellipse 90% 70% at 50% 100%, rgba(36,196,232,0.72) 0%, rgba(22,143,214,0.28) 48%, transparent 78%)',
              }}
            />
          </div>
        </div>
      </motion.div>

      <motion.div
        aria-hidden="true"
        style={{
          opacity: ribbonsOpacity,
          scale: ribbonsScale,
          willChange: 'transform, opacity',
        }}
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 520"
          fill="none"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="msRibbonMain" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#173D9A" stopOpacity="0" />
              <stop offset="22%" stopColor="#168FD6" stopOpacity="0.65" />
              <stop offset="52%" stopColor="#24C4E8" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#BCEFFF" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#168FD6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="msRibbonSoft" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#168FD6" stopOpacity="0" />
              <stop offset="35%" stopColor="#24C4E8" stopOpacity="0.42" />
              <stop offset="70%" stopColor="#168FD6" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#173D9A" stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            d="M -60 260 C 220 305, 420 395, 740 275 C 1030 166, 1210 180, 1500 118"
            stroke="url(#msRibbonMain)"
            strokeWidth="44"
            opacity="0.09"
          />
          <path
            d="M -60 260 C 220 305, 420 395, 740 275 C 1030 166, 1210 180, 1500 118"
            stroke="url(#msRibbonMain)"
            strokeWidth="18"
            opacity="0.18"
          />
          <path
            d="M -60 260 C 220 305, 420 395, 740 275 C 1030 166, 1210 180, 1500 118"
            stroke="url(#msRibbonMain)"
            strokeWidth="2.5"
          />
          <path
            d="M -60 292 C 260 338, 460 430, 790 300 C 1070 190, 1240 205, 1500 148"
            stroke="url(#msRibbonSoft)"
            strokeWidth="1.6"
          />
          <path
            d="M -40 355 C 320 230, 560 210, 910 295 C 1140 350, 1300 260, 1480 215"
            stroke="url(#msRibbonSoft)"
            strokeWidth="1.2"
          />
        </svg>

        <span className="hidden md:block absolute top-[22%] left-[12%] font-mono text-xs text-slate-400/75">
          ▲ +10.24%
        </span>
        <span className="hidden md:block absolute top-[26%] right-[24%] font-mono text-xs text-[#24C4E8]/65">
          ▲ +13.44%
        </span>
        <span className="hidden md:block absolute top-[20%] right-[10%] font-mono text-sm font-semibold text-[#BCEFFF]/75">
          ▲ +25.4%
        </span>
        <span className="hidden md:block absolute bottom-[22%] left-[22%] font-mono text-sm text-slate-400/70">
          ▲ +10.15%
        </span>
        <span className="hidden md:block absolute bottom-[26%] right-[16%] font-mono text-xs text-slate-400/65">
          $6.42M BID
        </span>
      </motion.div>
    </>
  );
}
