'use client';

import { useCallback, useEffect, useRef } from 'react';
import { playAlertSound, unlockAudio } from '@/lib/audio';

export function useAlertAudio(soundEnabled: boolean): () => void {
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return useCallback(() => {
    if (soundEnabledRef.current) playAlertSound();
  }, []);
}
