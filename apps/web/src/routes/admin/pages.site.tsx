import { createFileRoute } from '@tanstack/react-router';
import { AdminSiteSettingsPage } from '@/components/Admin/AdminSiteSettingsPage';

export const Route = createFileRoute('/admin/pages/site')({
  component: AdminSiteSettingsPage,
});
