import { createFileRoute } from '@tanstack/react-router';
import { AdminOverviewPage } from '@/components/Admin/AdminOverviewPage';

export const Route = createFileRoute('/admin/')({
  component: AdminOverviewPage,
});
