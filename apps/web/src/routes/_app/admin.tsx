import React, { useEffect } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { AdminPanelView } from '@/components/Admin/AdminPanelView';
import { useApp } from '@/providers/AppProviders';

export const Route = createFileRoute('/_app/admin')({
  component: AdminPage,
});

function AdminPage() {
  const navigate = useNavigate();
  const { user, isLoading } = useApp();
  const isAdmin = (user?.role ?? '').toUpperCase() === 'ADMIN';

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      navigate({ to: '/admin/login', replace: true });
    }
  }, [isLoading, isAdmin, navigate]);

  if (isLoading || !isAdmin) {
    return null;
  }

  return <AdminPanelView />;
}
