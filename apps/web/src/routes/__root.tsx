import { useEffect } from 'react';
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from '@tanstack/react-router';
import {
  AppNotFound,
  GlobalError,
  RootLoading,
} from './-route-boundaries';
import { I18nProvider } from '@/i18n';
import { SiteBrandingProvider } from '@/providers/SiteBrandingProvider';
import '@fontsource-variable/manrope';
import './globals.css';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'MyScreener — Institutional L2 Order Book Screener' },
      {
        name: 'description',
        content:
          'Precision is the visual language. Intelligence, made visible. Real-time multi-exchange order book screener and liquidity wall alerts.',
      },
    ],
    links: [
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'icon', href: '/favicon.png', type: 'image/png' },
    ],
  }),
  component: RootComponent,
  pendingComponent: RootLoading,
  errorComponent: GlobalError,
  notFoundComponent: AppNotFound,
});

const TRIMMABLE_INPUT_TYPES = new Set(['', 'text', 'email', 'password', 'search', 'url', 'tel']);

function RootComponent() {
  useEffect(() => {
    const handleFocusOut = (event: FocusEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement) {
        if (target.readOnly || target.disabled) return;
        const type = (target.getAttribute('type') || 'text').toLowerCase();
        if (!TRIMMABLE_INPUT_TYPES.has(type)) return;
        const trimmed = target.value.trim();
        if (trimmed === target.value) return;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        if (setter) {
          setter.call(target, trimmed);
          target.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } else if (target instanceof HTMLTextAreaElement) {
        if (target.readOnly || target.disabled) return;
        const trimmed = target.value.trim();
        if (trimmed === target.value) return;
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
        if (setter) {
          setter.call(target, trimmed);
          target.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    };

    document.addEventListener('focusout', handleFocusOut, true);
    return () => document.removeEventListener('focusout', handleFocusOut, true);
  }, []);

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="bg-primary text-main antialiased font-sans">
        <I18nProvider>
          <SiteBrandingProvider>
            <Outlet />
          </SiteBrandingProvider>
        </I18nProvider>
        <Scripts />
      </body>
    </html>
  );
}
