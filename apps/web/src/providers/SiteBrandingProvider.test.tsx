import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, act } from '@testing-library/react';
import { SiteBrandingProvider, useSiteBranding } from './SiteBrandingProvider';
import type { SiteSettingsData } from '@/lib/api-admin';

const mockFetchPublicContent = vi.fn();

vi.mock('@/lib/api-admin', () => ({
  fetchPublicContent: (...args: unknown[]) => mockFetchPublicContent(...args),
}));

function makeSite(overrides: Partial<SiteSettingsData> = {}): SiteSettingsData {
  return {
    id: 'site_1',
    siteName: 'MyScreener',
    tagline: 'Order book screener',
    supportEmail: 'support@myscreener.io',
    logoUrl: null,
    announcementEnabled: false,
    announcementText: '',
    footerText: '',
    maintenanceMode: false,
    updatedAt: 1700000000000,
    ...overrides,
  };
}

let latestCtx: ReturnType<typeof useSiteBranding> | null = null;

function Probe() {
  latestCtx = useSiteBranding();
  return <div data-testid="logo-url">{latestCtx.site?.logoUrl ?? 'none'}</div>;
}

describe('SiteBrandingProvider favicon & cross-tab sync', () => {
  beforeEach(() => {
    latestCtx = null;
    mockFetchPublicContent.mockReset();
    document.head.innerHTML = [
      '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
      '<link rel="icon" href="/favicon.png" type="image/png">',
    ].join('');
  });

  afterEach(() => {
    document.head.innerHTML = '';
    localStorage.clear();
  });

  it('updates all head favicon links when a custom logo is loaded', async () => {
    mockFetchPublicContent.mockResolvedValue({
      site: makeSite({
        logoUrl: '/images/site_settings/large/custom-qr.webp',
        updatedAt: 1700000001234,
      }),
    });

    render(
      <SiteBrandingProvider>
        <Probe />
      </SiteBrandingProvider>,
    );

    await waitFor(() => {
      const icons = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'));
      expect(icons.length).toBeGreaterThanOrEqual(2);
      for (const icon of icons) {
        expect(icon.getAttribute('href')).toBe('/images/site_settings/large/custom-qr.webp?v=1700000001234');
        expect(icon.getAttribute('type')).toBe('image/webp');
      }
    });

    const shortcut = document.head.querySelector<HTMLLinkElement>('link[rel="shortcut icon"]');
    const apple = document.head.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    expect(shortcut?.getAttribute('href')).toBe('/images/site_settings/large/custom-qr.webp?v=1700000001234');
    expect(apple?.getAttribute('href')).toBe('/images/site_settings/large/custom-qr.webp?v=1700000001234');
  });

  it('updates favicons immediately on setSite and restores defaults when logo is removed', async () => {
    mockFetchPublicContent.mockResolvedValue({
      site: makeSite({ logoUrl: null }),
    });

    render(
      <SiteBrandingProvider>
        <Probe />
      </SiteBrandingProvider>,
    );

    await waitFor(() => expect(latestCtx?.loading).toBe(false));

    act(() => {
      latestCtx!.setSite(
        makeSite({
          logoUrl: '/images/site_settings/large/brand.svg',
          updatedAt: 1700000009999,
        }),
      );
    });

    const updatedIcons = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'));
    expect(updatedIcons[0].getAttribute('href')).toBe('/images/site_settings/large/brand.svg?v=1700000009999');
    expect(updatedIcons[0].getAttribute('type')).toBe('image/svg+xml');

    act(() => {
      latestCtx!.setSite(makeSite({ logoUrl: null, updatedAt: 1700000010000 }));
    });

    const restoredIcons = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'));
    expect(restoredIcons).toHaveLength(2);
    expect(restoredIcons[0].getAttribute('href')).toBe('/favicon.svg');
    expect(restoredIcons[0].getAttribute('type')).toBe('image/svg+xml');
    expect(restoredIcons[1].getAttribute('href')).toBe('/favicon.png');
    expect(restoredIcons[1].getAttribute('type')).toBe('image/png');
    expect(document.head.querySelector('link[data-dynamic-favicon="true"]')).toBeNull();
  });

  it('syncs logo and favicon across tabs via storage events', async () => {
    mockFetchPublicContent.mockResolvedValue({
      site: makeSite({ logoUrl: null }),
    });

    render(
      <SiteBrandingProvider>
        <Probe />
      </SiteBrandingProvider>,
    );

    await waitFor(() => expect(latestCtx?.loading).toBe(false));

    const incoming = makeSite({
      siteName: 'NewBrand',
      logoUrl: '/images/site_settings/large/synced.png',
      updatedAt: 1700000022222,
    });

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'myscreener:site-branding-sync',
          newValue: JSON.stringify({ ts: Date.now(), site: incoming }),
        }),
      );
    });

    expect(latestCtx?.site?.logoUrl).toBe('/images/site_settings/large/synced.png');
    expect(document.title).toBe('NewBrand');
    const icon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    expect(icon?.getAttribute('href')).toBe('/images/site_settings/large/synced.png?v=1700000022222');
    expect(icon?.getAttribute('type')).toBe('image/png');
  });
});
