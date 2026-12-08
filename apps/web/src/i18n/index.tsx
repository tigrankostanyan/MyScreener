import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { interpolate, LOCALE_STORAGE_KEY, type Locale, type TranslationParams } from './types';
import { translations, type TranslationKey } from './translations';

export type { Locale, TranslationParams, TranslationKey };

export interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  tr: (en: string, ru: string, params?: TranslationParams) => string;
}

function resolveKey(locale: Locale, key: TranslationKey, params?: TranslationParams): string {
  const dict = translations[locale] as Record<string, string>;
  const fallback = translations.en as Record<string, string>;
  const template = dict[key] ?? fallback[key] ?? String(key);
  return interpolate(template, params);
}

const DEFAULT_CONTEXT: I18nContextValue = {
  locale: 'en',
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key, params) => resolveKey('en', key, params),
  tr: (en, _ru, params) => interpolate(en, params),
};

const I18nContext = createContext<I18nContextValue>(DEFAULT_CONTEXT);

function readStoredLocale(): Locale | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'ru') return saved;
  } catch {
  }
  return null;
}

function persistLocale(locale: Locale) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
  }
  try {
    document.cookie = `${LOCALE_STORAGE_KEY}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    const stored = readStoredLocale();
    if (stored) {
      setLocaleState(stored);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = stored;
      }
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCALE_STORAGE_KEY && (e.newValue === 'en' || e.newValue === 'ru')) {
        setLocaleState(e.newValue);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = e.newValue;
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      document.title =
        locale === 'ru'
          ? 'MyScreener — Институциональный скринер стакана ордеров L2'
          : 'MyScreener — Institutional L2 Order Book Screener';
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    persistLocale(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === 'en' ? 'ru' : 'en';
      persistLocale(next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => resolveKey(locale, key, params),
    [locale],
  );

  const tr = useCallback(
    (en: string, ru: string, params?: TranslationParams) =>
      interpolate(locale === 'ru' ? ru : en, params),
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, toggleLocale, t, tr }),
    [locale, setLocale, toggleLocale, t, tr],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

interface LanguageSwitcherProps {
  variant?: 'pill' | 'compact' | 'segmented';
  align?: 'left' | 'right';
  className?: string;
}

const LANGUAGE_OPTIONS: ReadonlyArray<{ code: Locale; short: string; label: string }> = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'ru', short: 'RU', label: 'Русский' },
];

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  variant = 'compact',
  align = 'right',
  className = '',
}) => {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (variant === 'segmented') {
    return (
      <div
        role="group"
        aria-label={locale === 'ru' ? 'Выбор языка' : 'Language selector'}
        className={`grid grid-cols-2 gap-2.5 ${className}`}
      >
        {(
          [
            { code: 'en', label: 'English (EN)' },
            { code: 'ru', label: 'Русский (RU)' },
          ] as const
        ).map((item) => {
          const active = locale === item.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => setLocale(item.code)}
              className={`h-9 px-3.5 rounded-lg border font-semibold text-xs transition-colors cursor-pointer ${
                active
                  ? 'bg-accent text-white border-accent shadow-sm'
                  : 'bg-primary text-muted border-divider hover:text-white hover:border-accent/40'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    );
  }

  const current = LANGUAGE_OPTIONS.find((opt) => opt.code === locale) ?? LANGUAGE_OPTIONS[0];
  const ariaLabel = locale === 'ru' ? 'Выбор языка' : 'Language selector';
  const alignClass = align === 'left' ? 'left-0' : 'right-0';
  const displayClass = /\b(hidden|flex|inline-flex|block|inline-block|grid)\b/.test(className)
    ? ''
    : 'inline-flex';
  const isPill = variant === 'pill';

  return (
    <div ref={containerRef} className={`relative ${displayClass} ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={
          isPill
            ? 'inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/25 backdrop-blur-md text-[11px] font-semibold tracking-wider uppercase text-slate-200 hover:text-white transition-all cursor-pointer'
            : 'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-divider bg-surface hover:bg-panel hover:border-accent/40 text-[11px] font-mono font-semibold uppercase text-main hover:text-white transition-colors cursor-pointer'
        }
      >
        <Globe size={13} className={isPill ? 'text-slate-400 shrink-0' : 'text-muted shrink-0'} />
        <span>{current.short}</span>
        <ChevronDown
          size={12}
          className={`${isPill ? 'text-slate-400' : 'text-muted'} shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={
            isPill
              ? `absolute ${alignClass} top-full mt-2 min-w-[136px] rounded-2xl border border-white/[0.12] bg-[#070D19]/95 backdrop-blur-xl shadow-[0_18px_48px_rgba(0,0,0,0.72)] p-1.5 z-50 animate-dropdown-in`
              : `absolute ${alignClass} top-full mt-1.5 min-w-[136px] rounded-xl border border-divider bg-card shadow-2xl p-1 z-[9999] animate-dropdown-in`
          }
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = locale === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLocale(opt.code);
                  setOpen(false);
                }}
                className={
                  isPill
                    ? `w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/20 text-white font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                      }`
                    : `w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent/15 text-accent font-semibold'
                          : 'text-main hover:bg-surface hover:text-white'
                      }`
                }
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider opacity-70">
                    {opt.short}
                  </span>
                  <span>{opt.label}</span>
                </span>
                {active && (
                  <Check size={13} className={isPill ? 'text-sky-400 shrink-0' : 'text-accent shrink-0'} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
