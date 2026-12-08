import { createFileRoute, Outlet } from '@tanstack/react-router';
import { AppProviders } from '@/providers/AppProviders';
import { AppShell } from '@/components/layout/AppShell';
import { OnboardingFlow } from '@/components/Onboarding';
import { AppError, AppLoading, AppNotFound } from '../-route-boundaries';

export const Route = createFileRoute('/_app')({
  component: AppLayout,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});

function AppLayout() {
  return (
    <AppProviders>
      <OnboardingFlow />
      <AppShell>
        <Outlet />
      </AppShell>
    </AppProviders>
  );
}
