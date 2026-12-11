import { useEffect, useRef } from 'react';
import type { MarketTicker } from '@/types/index';

type AlertKind = 'new' | 'whale' | 'liquidation';

// Distinct tones so a scalper can tell the signal type without looking: 
// new in-play coin = single mid beep, whale flow = double high beep, liquidation cascade = low-high chirp.
function playTone(kind: AlertKind) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const steps: Array<{ f: number; at: number; dur: number }> =
      kind === 'whale'
        ? [
            { f: 1320, at: 0, dur: 0.1 },
            { f: 1320, at: 0.14, dur: 0.1 },
          ]
        : kind === 'liquidation'
          ? [
              { f: 440, at: 0, dur: 0.1 },
              { f: 990, at: 0.11, dur: 0.12 },
            ]
          : [{ f: 880, at: 0, dur: 0.14 }];
    for (const s of steps) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = s.f;
      const t0 = ctx.currentTime + s.at;
      gain.gain.setValueAtTime(0.06, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + s.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + s.dur + 0.01);
    }
    window.setTimeout(() => void ctx.close().catch(() => {}), 600);
  } catch {
    // audio unavailable: ignore
  }
}

const KIND_PRIORITY: Record<AlertKind, number> = { new: 0, liquidation: 1, whale: 2 };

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

    // A sudden mass change (filter edit, preset switch, reconnect) is not a signal: skip the beep storm.
    let added = 0;
    for (const key of currentKeys) if (!prevKeys.has(key)) added++;
    if (added > Math.max(8, prevKeys.size * 0.5)) return;

    const cooldownMs = (ignoreTickerEnabled ?? true) ? (ignoreTickerSec ?? 10) * 1000 : 0;
    const now = Date.now();
    let best: AlertKind | null = null;
    for (const t of tickers) {
      const key = `${t.exchange}:${t.marketType}:${t.symbol}`;
      if (prevKeys.has(key)) continue;
      const last = lastAlertedAtRef.current.get(key) ?? 0;
      if (now - last < cooldownMs) continue;
      lastAlertedAtRef.current.set(key, now);
      const kind: AlertKind = t.whaleActivity
        ? 'whale'
        : (t.liquidationVol5mUsd ?? 0) >= 25_000
          ? 'liquidation'
          : 'new';
      if (best === null || KIND_PRIORITY[kind] > KIND_PRIORITY[best]) best = kind;
    }
    if (best) playTone(best);
  }, [tickers, soundAlert, ignoreTickerEnabled, ignoreTickerSec]);
}
