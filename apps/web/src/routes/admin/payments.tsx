import { createFileRoute } from '@tanstack/react-router';
import { AdminPaymentsPage } from '@/components/Admin/AdminPaymentsPage';

export const Route = createFileRoute('/admin/payments')({
  component: AdminPaymentsPage,
});
