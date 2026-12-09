import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchPublicContent } from '@/lib/api-admin';
import type {
  HeroSettingsData,
  ManagedPlan,
  ReviewRecord,
  SiteSettingsData,
  StepsSectionData,
} from '@/lib/api-admin';

interface SiteBrandingContextValue {
  site: SiteSettingsData | null;
  hero: HeroSettingsData | null;
  plans: ManagedPlan[];
  reviews: ReviewRecord[];
  stepsSection: StepsSectionData | null;
  loading: boolean;
  setSite: (next: SiteSettingsData | null) => void;
  setHero: (next: HeroSettingsData | null) => void;
  refreshBranding: () => Promise<void>;
}

const SiteBrandingContext = createContext<SiteBrandingContextValue>({
  site: null,
  hero: null,
  plans: [],
  reviews: [],
  stepsSection: null,
  loading: false,
  setSite: () => {},
  setHero: () => {},
  refreshBranding: async () => {},
});

const BRANDING_CHANNEL = 'myscreener-site-branding';
const BRANDING_STORAGE_KEY = 'myscreener:site-branding-sync';

function inferIconMimeType(url: string): string | null {
  const clean = url.split(/[?#]/)[0]?.toLowerCase() ?? '';
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  if (clean.endsWith('.gif')) return 'image/gif';
  if (clean.endsWith('.ico')) return 'image/x-icon';
  return null;
}

function withCacheBuster(url: string, version?: number | null): string {
  if (!version || url.startsWith('data:') || url.startsWith('blob:')) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=${version}`;
}

function applyFavicon(nextSite: SiteSettingsData | null): void {
  if (typeof document === 'undefined' || !document.head) return;

  const logoUrl = nextSite?.logoUrl?.trim() || null;
  const existingIcons = Array.from(
    document.head.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]',
    ),
  );

  if (!logoUrl) {
    // Remove any dynamically appended icon links and restore default static favicons.
    const staticIcons: HTMLLinkElement[] = [];
    for (const link of existingIcons) {
      if (link.dataset.dynamicFavicon === 'true') {
        link.remove();
      } else {
        staticIcons.push(link);
      }
    }

    const defaults = [
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'icon', href: '/favicon.png', type: 'image/png' },
    ];
    staticIcons.forEach((link, idx) => {
      const def = defaults[idx] ?? defaults[0];
      link.rel = def.rel;
      link.href = def.href;
      link.type = def.type;
    });
    return;
  }

  const href = withCacheBuster(logoUrl, nextSite?.updatedAt);
  const mimeType = inferIconMimeType(logoUrl);

  let hasIcon = false;
  let hasShortcutIcon = false;
  let hasAppleTouchIcon = false;

  for (const link of existingIcons) {
    const rel = link.rel.toLowerCase();
    link.href = href;
    if (rel === 'apple-touch-icon') {
      hasAppleTouchIcon = true;
      link.removeAttribute('type');
    } else {
      if (rel === 'shortcut icon') hasShortcutIcon = true;
      if (rel === 'icon') hasIcon = true;
      if (mimeType) {
        link.type = mimeType;
      } else {
        link.removeAttribute('type');
      }
    }
  }

  const ensureLink = (rel: string, includeType: boolean) => {
    const link = document.createElement('link');
    link.rel = rel;
    link.href = href;
    if (includeType && mimeType) {
      link.type = mimeType;
    }
    link.dataset.dynamicFavicon = 'true';
    document.head.appendChild(link);
  };

  if (!hasIcon) ensureLink('icon', true);
  if (!hasShortcutIcon) ensureLink('shortcut icon', true);
  if (!hasAppleTouchIcon) ensureLink('apple-touch-icon', false);
}

function broadcastSiteUpdate(nextSite: SiteSettingsData | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(BRANDING_CHANNEL);
      channel.postMessage({ type: 'site-updated', site: nextSite });
      channel.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts.
  }
  try {
    window.localStorage.setItem(
      BRANDING_STORAGE_KEY,
      JSON.stringify({ ts: Date.now(), site: nextSite }),
    );
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export const SiteBrandingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [site, setSiteState] = useState<SiteSettingsData | null>(null);
  const [hero, setHeroState] = useState<HeroSettingsData | null>(null);
  const [plans, setPlans] = useState<ManagedPlan[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [stepsSection, setStepsSection] = useState<StepsSectionData | null>(null);
  const [loading, setLoading] = useState(true);

  const applyDocumentBranding = useCallback((nextSite: SiteSettingsData | null) => {
    if (typeof document !== 'undefined' && nextSite?.siteName) {
      document.title = nextSite.siteName;
    }
    applyFavicon(nextSite);
  }, []);

  const setSite = useCallback(
    (next: SiteSettingsData | null) => {
      setSiteState(next);
      applyDocumentBranding(next);
      broadcastSiteUpdate(next);
    },
    [applyDocumentBranding],
  );

  const setHero = useCallback((next: HeroSettingsData | null) => {
    setHeroState(next);
  }, []);

  const loadBranding = useCallback(
    async (broadcast: boolean) => {
      try {
        const data = await fetchPublicContent();
        if (data?.site) {
          setSiteState(data.site);
          applyDocumentBranding(data.site);
          if (broadcast) {
            broadcastSiteUpdate(data.site);
          }
        }
        if (data?.hero) {
          setHeroState(data.hero);
        }
        if (Array.isArray(data?.plans)) {
          setPlans(data.plans);
        }
        if (Array.isArray(data?.reviews)) {
          setReviews(data.reviews);
        }
        if (data?.stepsSection) {
          setStepsSection(data.stepsSection);
        }
      } catch {
        // Backend unreachable or not ready yet; UI shows clean placeholder state.
      } finally {
        setLoading(false);
      }
    },
    [applyDocumentBranding],
  );

  const refreshBranding = useCallback(async () => {
    await loadBranding(true);
  }, [loadBranding]);

  useEffect(() => {
    loadBranding(false);
  }, [loadBranding]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const applyIncoming = (incoming: SiteSettingsData | null) => {
      setSiteState(incoming);
      applyDocumentBranding(incoming);
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(BRANDING_CHANNEL);
        channel.onmessage = (event: MessageEvent) => {
          if (event.data?.type === 'site-updated') {
            applyIncoming(event.data.site ?? null);
          }
        };
      }
    } catch {
      channel = null;
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== BRANDING_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed && 'site' in parsed) {
          applyIncoming(parsed.site ?? null);
        }
      } catch {
        // Ignore malformed payloads.
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      if (channel) {
        try {
          channel.close();
        } catch {
          // Ignore close errors.
        }
      }
    };
  }, [applyDocumentBranding]);

  return (
    <SiteBrandingContext.Provider
      value={{ site, hero, plans, reviews, stepsSection, loading, setSite, setHero, refreshBranding }}
    >
      {children}
    </SiteBrandingContext.Provider>
  );
};

export function useSiteBranding(): SiteBrandingContextValue {
  return useContext(SiteBrandingContext);
}
