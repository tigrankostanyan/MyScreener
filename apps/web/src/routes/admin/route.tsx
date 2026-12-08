import React, { useEffect } from 'react';
import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router';
import { AppProviders, useApp } from '@/providers/AppProviders';
import { AdminShell } from '@/components/Admin/layout/AdminShell';
import { PageLoader } from '@/components/ui/PageLoader';
import { AppError, AppLoading, AppNotFound } from '../-route-boundaries';

export const Route = createFileRoute('/admin')({
  component: AdminRootLayout,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: AppNotFound,
});

function AdminGuard({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { user, isLoading } = useApp();
  const isAdmin = (user?.role ?? '').toUpperCase() === 'ADMIN';

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      navigate({ to: '/admin/login', replace: true });
    }
  }, [isLoading, isAdmin, navigate]);

  if (isLoading) {
    return <PageLoader fullScreen label="Loading admin console..." />;
  }

  if (!isAdmin) {
    return null;
  }

  return <AdminShell>{children}</AdminShell>;
}

function AdminRootLayout() {
  return (
    <AppProviders>
      <AdminGuard>
        <Outlet />
      </AdminGuard>
    </AppProviders>
  );
}
