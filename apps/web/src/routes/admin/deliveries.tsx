import { createFileRoute } from '@tanstack/react-router';
import { AdminDeliveriesPage } from '@/components/Admin/AdminDeliveriesPage';

export const Route = createFileRoute('/admin/deliveries')({
  component: AdminDeliveriesPage,
});
