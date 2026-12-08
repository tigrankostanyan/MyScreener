import React, { useCallback, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { COIN_META, CryptoCoinIcon } from './CryptoCoinIcons';
import {
  applyConstellationLighting,
  CONSTELLATION_ROWS,
  smoothstep01,
  type ConstellationLightState,
  type MedallionCenter,
  type MedallionEntry,
} from './numbersData';

interface CoinConstellationProps {
  inView: boolean;
}

export function CoinConstellation({ inView }: CoinConstellationProps) {
  const constellationRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const medallionElsRef = useRef<Map<string, MedallionEntry>>(new Map());
  const medallionCentersRef = useRef<Map<string, MedallionCenter>>(new Map());

  const lightStateRef = useRef<ConstellationLightState>({
    curX: 0,
    curY: 0,
    targetX: 0,
    targetY: 0,
    hover: 0,
    targetHover: 0,
    initialized: false,
    rafId: 0,
  });

  const measureMedallions = useCallback(() => {
    const container = constellationRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const scaleX = container.offsetWidth > 0 ? cRect.width / container.offsetWidth : 1;
    const scaleY = container.offsetHeight > 0 ? cRect.height / container.offsetHeight : 1;
    const centerX = (container.offsetWidth || cRect.width) / 2;
    const centerY = (container.offsetHeight || cRect.height) / 2;

    medallionCentersRef.current.clear();
    medallionElsRef.current.forEach(({ el }, key) => {
      const r = el.getBoundingClientRect();
      const cx = (r.left - cRect.left + r.width / 2) / scaleX;
      const cy = (r.top - cRect.top + r.height / 2) / scaleY;
      const distFromCenter = Math.hypot((cx - centerX) * 0.78, (cy - centerY) * 1.15);
      const idleIllum = smoothstep01(1 - distFromCenter / 330) * 0.56;
      medallionCentersRef.current.set(key, { cx, cy, idleIllum });
    });

    if (!lightStateRef.current.initialized) {
      lightStateRef.current.curX = centerX;
      lightStateRef.current.curY = centerY;
      lightStateRef.current.targetX = centerX;
      lightStateRef.current.targetY = centerY;
      lightStateRef.current.initialized = true;
    }
  }, []);

  const applyLightingFrame = useCallback(() => {
    const st = lightStateRef.current;
    if (!constellationRef.current) {
      st.rafId = 0;
      return;
    }
    const needsMore = applyConstellationLighting(
      st,
      spotlightRef.current,
      medallionElsRef.current,
      medallionCentersRef.current
    );
    st.rafId = needsMore ? window.requestAnimationFrame(applyLightingFrame) : 0;
  }, []);

  const scheduleLighting = useCallback(() => {
    const st = lightStateRef.current;
    if (!st.rafId) {
      st.rafId = window.requestAnimationFrame(applyLightingFrame);
    }
  }, [applyLightingFrame]);

  useEffect(() => {
    measureMedallions();
    applyLightingFrame();

    const handleResize = () => {
      const container = constellationRef.current;
      if (container && lightStateRef.current.targetHover === 0) {
        lightStateRef.current.targetX = container.offsetWidth / 2;
        lightStateRef.current.targetY = container.offsetHeight / 2;
      }
      measureMedallions();
      scheduleLighting();
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (lightStateRef.current.rafId) {
        window.cancelAnimationFrame(lightStateRef.current.rafId);
        lightStateRef.current.rafId = 0;
      }
    };
  }, [measureMedallions, applyLightingFrame, scheduleLighting]);

  const updatePointerTarget = useCallback(
    (clientX: number, clientY: number, forceMeasure = false) => {
      const container = constellationRef.current;
      if (!container) return;
      if (forceMeasure || lightStateRef.current.targetHover === 0 || medallionCentersRef.current.size === 0) {
        measureMedallions();
      }
      const rect = container.getBoundingClientRect();
      const scaleX = container.offsetWidth > 0 ? rect.width / container.offsetWidth : 1;
      const scaleY = container.offsetHeight > 0 ? rect.height / container.offsetHeight : 1;
      lightStateRef.current.targetX = (clientX - rect.left) / scaleX;
      lightStateRef.current.targetY = (clientY - rect.top) / scaleY;
      lightStateRef.current.targetHover = 1;
      scheduleLighting();
    },
    [measureMedallions, scheduleLighting]
  );

  const handlePointerEnter = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => updatePointerTarget(e.clientX, e.clientY, true),
    [updatePointerTarget]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => updatePointerTarget(e.clientX, e.clientY, false),
    [updatePointerTarget]
  );

  const handlePointerLeave = useCallback(() => {
    const container = constellationRef.current;
    if (container) {
      lightStateRef.current.targetX = container.offsetWidth / 2;
      lightStateRef.current.targetY = container.offsetHeight / 2;
    }
    lightStateRef.current.targetHover = 0;
    scheduleLighting();
  }, [scheduleLighting]);

  return (
    <div className="relative w-full mb-10 sm:mb-14 select-none">
      <div
        ref={constellationRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative py-4 sm:py-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[460px]"
          style={{
            background:
              'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(36,196,232,0.16) 0%, rgba(22,143,214,0.08) 34%, rgba(22,143,214,0.02) 56%, transparent 72%)',
          }}
        />

        <div
          ref={spotlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-[580px] h-[580px] will-change-transform"
          style={{
            opacity: 0.28,
            background:
              'radial-gradient(circle at center, rgba(56,210,245,0.22) 0%, rgba(22,143,214,0.11) 28%, rgba(22,143,214,0.03) 50%, transparent 68%)',
          }}
        />

        <div className="relative z-10 flex flex-col items-center gap-5 sm:gap-7">
          {CONSTELLATION_ROWS.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className={`flex items-center justify-center gap-5 sm:gap-7 lg:gap-9 ${
                rowIdx !== 1 ? 'translate-x-8 sm:translate-x-12' : ''
              }`}
            >
              {row.map((item, colIdx) => {
                const cellKey = `${rowIdx}-${colIdx}`;

                if (item.type === 'core') {
                  return (
                    <motion.div
                      key={cellKey}
                      animate={inView ? { y: [-6, 6, -6] } : { y: 0 }}
                      transition={
                        inView
                          ? { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
                          : { duration: 0.2 }
                      }
                      className="relative z-20 shrink-0 will-change-transform"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-3.5 rounded-full border border-[#24C4E8]/22 bg-[#24C4E8]/[0.03] shadow-[0_0_32px_rgba(36,196,232,0.22)]"
                      />
                      <div
                        className="relative w-[112px] h-[112px] sm:w-[136px] sm:h-[136px] lg:w-[148px] lg:h-[148px] rounded-full p-[2.5px]"
                        style={{
                          background:
                            'linear-gradient(145deg, rgba(255,255,255,0.92) 0%, #BCEFFF 24%, #24C4E8 60%, #168FD6 100%)',
                          boxShadow:
                            '0 0 28px rgba(36,196,232,0.42), 0 0 64px rgba(22,143,214,0.22), inset 0 1px 3px rgba(255,255,255,0.45)',
                        }}
                      >
                        <div className="relative w-full h-full rounded-full bg-gradient-to-b from-[#0A182E] via-[#061020] to-[#040914] flex items-center justify-center overflow-hidden shadow-[inset_0_0_24px_rgba(36,196,232,0.22)]">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-6 inset-x-4 h-12 rounded-full bg-[#BCEFFF]/15 blur-md"
                          />
                          <div className="relative z-10 drop-shadow-[0_0_14px_rgba(36,196,232,0.52)]">
                            <BrandLogo lockup="symbol" theme="dark" size={62} />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                }

                const coin = COIN_META[item.symbol];

                return (
                  <div
                    key={cellKey}
                    ref={(el) => {
                      if (el) {
                        medallionElsRef.current.set(cellKey, {
                          el,
                          iconEl: el.firstElementChild as HTMLDivElement | null,
                          rgb: coin.rgb,
                        });
                      } else {
                        medallionElsRef.current.delete(cellKey);
                      }
                    }}
                    title={coin.name}
                    className="w-16 h-16 sm:w-[82px] sm:h-[82px] lg:w-[90px] lg:h-[90px] rounded-full border border-transparent flex items-center justify-center shrink-0 will-change-transform"
                  >
                    <div className="flex items-center justify-center">
                      <CryptoCoinIcon
                        symbol={item.symbol}
                        className="w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
