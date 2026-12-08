export type Locale = 'en' | 'ru';

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'ru'] as const;

export const LOCALE_STORAGE_KEY = 'myscreener_locale';

export type TranslationParams = Record<string, string | number | undefined>;

export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const val = params[key];
    return val === undefined ? `{${key}}` : String(val);
  });
}
