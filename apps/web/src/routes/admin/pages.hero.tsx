import { createFileRoute } from '@tanstack/react-router';
import { AdminHeroSettingsPage } from '@/components/Admin/AdminHeroSettingsPage';

export const Route = createFileRoute('/admin/pages/hero')({
  component: AdminHeroSettingsPage,
});
