import { createFileRoute } from '@tanstack/react-router';
import { AdminStepsPage } from '@/components/Admin/AdminStepsPage';

export const Route = createFileRoute('/admin/pages/steps')({
  component: AdminStepsPage,
});
