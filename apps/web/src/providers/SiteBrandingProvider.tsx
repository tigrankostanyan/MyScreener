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

export const SiteBrandingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [site, setSiteState] = useState<SiteSettingsData | null>(null);
  const [hero, setHeroState] = useState<HeroSettingsData | null>(null);
  const [plans, setPlans] = useState<ManagedPlan[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [stepsSection, setStepsSection] = useState<StepsSectionData | null>(null);
  const [loading, setLoading] = useState(true);

  const applyTitle = useCallback((nextSite: SiteSettingsData | null) => {
    if (typeof document !== 'undefined' && nextSite?.siteName) {
      document.title = nextSite.siteName;
    }
  }, []);

  const setSite = useCallback(
    (next: SiteSettingsData | null) => {
      setSiteState(next);
      applyTitle(next);
    },
    [applyTitle],
  );

  const setHero = useCallback((next: HeroSettingsData | null) => {
    setHeroState(next);
  }, []);

  const refreshBranding = useCallback(async () => {
    try {
      const data = await fetchPublicContent();
      if (data?.site) {
        setSiteState(data.site);
        applyTitle(data.site);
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
  }, [applyTitle]);

  useEffect(() => {
    refreshBranding();
  }, [refreshBranding]);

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
