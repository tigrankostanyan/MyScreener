import { useEffect, useRef } from 'react';
import type { MarketTicker } from '@/types/index';

export function useScreenerSoundAlert(
  tickers: MarketTicker[],
  soundAlert: boolean | undefined,
  ignoreTickerEnabled: boolean | undefined,
  ignoreTickerSec: number | undefined,
) {
  const prevVisibleKeysRef = useRef<Set<string> | null>(null);
  const lastAlertedAtRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const currentKeys = new Set(
      tickers.map((t) => `${t.exchange}:${t.marketType}:${t.symbol}`),
    );
    const prevKeys = prevVisibleKeysRef.current;
    prevVisibleKeysRef.current = currentKeys;
    if (!prevKeys || !soundAlert) return;

    const cooldownMs = (ignoreTickerEnabled ?? true) ? (ignoreTickerSec ?? 10) * 1000 : 0;
    const now = Date.now();
    let shouldBeep = false;
    for (const key of currentKeys) {
      if (!prevKeys.has(key)) {
        const last = lastAlertedAtRef.current.get(key) ?? 0;
        if (now - last >= cooldownMs) {
          lastAlertedAtRef.current.set(key, now);
          shouldBeep = true;
        }
      }
    }
    if (shouldBeep && typeof window !== 'undefined') {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 880;
          gain.gain.setValueAtTime(0.06, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.15);
          window.setTimeout(() => void ctx.close().catch(() => {}), 250);
        }
      } catch {
      }
    }
  }, [tickers, soundAlert, ignoreTickerEnabled, ignoreTickerSec]);
}
