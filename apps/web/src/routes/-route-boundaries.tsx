import './globals.css';
import { useEffect } from 'react';
import { HeadContent, Link, Scripts } from '@tanstack/react-router';
import type { ErrorComponentProps } from '@tanstack/react-router';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useI18n } from '@/i18n';

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function useLogAppError(error: unknown) {
  useEffect(() => {
    console.error('[AppError]', error);
  }, [error]);
}

export function RootLoading() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex items-center justify-center bg-primary">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 rounded-full border-2 border-divider border-t-brand animate-spin" />
        <p className="text-[10px] font-mono uppercase tracking-widest text-muted">
          {t('boundary.loading')}
        </p>
      </div>
    </div>
  );
}

export function AppLoading() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-7 w-7 rounded-full border-2 border-[#1A3654] border-t-[#24C4E8] animate-spin" />
        <p className="text-[10px] font-mono uppercase tracking-widest text-muted">
          {t('boundary.loadingData')}
        </p>
      </div>
    </div>
  );
}

export function AppError({ error, reset }: ErrorComponentProps) {
  useLogAppError(error);
  const { t } = useI18n();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-primary px-6 text-center">
      <div className="text-[64px] leading-none font-bold text-brand-gradient">500</div>
      <h1 className="mt-4 text-lg font-bold text-main">{t('boundary.errorTitle')}</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        {getErrorMessage(error, t('boundary.errorFallback'))}
      </p>
      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent"
        >
          {t('boundary.tryAgain')}
        </button>
        <Link
          to="/screener"
          className="inline-flex items-center gap-2 rounded-md border border-divider px-4 py-2 text-sm font-semibold text-muted transition hover:text-main"
        >
          {t('boundary.backToScreener')}
        </Link>
      </div>
    </div>
  );
}

export function GlobalError({ error, reset }: ErrorComponentProps) {
  useLogAppError(error);
  const { locale, t } = useI18n();

  return (
    <html lang={locale} className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="bg-primary text-main antialiased">
        <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
          <div className="text-[64px] leading-none font-bold text-brand-gradient">500</div>
          <h1 className="mt-4 text-lg font-bold text-main">{t('boundary.globalErrorTitle')}</h1>
          <p className="mt-2 max-w-md text-sm text-muted">
            {getErrorMessage(error, t('boundary.globalErrorFallback'))}
          </p>
          <button
            onClick={reset}
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent"
          >
            {t('boundary.reload')}
          </button>
        </div>
        <Scripts />
      </body>
    </html>
  );
}

export function AppNotFound() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-primary px-6 text-center">
      <BrandLogo lockup="horizontal" theme="dark" size={32} />
      <div className="mt-10 text-[84px] leading-none font-bold text-brand-gradient">404</div>
      <h1 className="mt-4 text-lg font-bold text-main">{t('boundary.notFoundTitle')}</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        {t('boundary.notFoundDesc')}
      </p>
      <Link
        to="/screener"
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent"
      >
        {t('boundary.backToScreener')}
      </Link>
    </div>
  );
}
