import { createFileRoute } from '@tanstack/react-router';
import { AdminPlansPage } from '@/components/Admin/AdminPlansPage';

export const Route = createFileRoute('/admin/plans')({
  component: AdminPlansPage,
});
