import { createFileRoute } from '@tanstack/react-router';
import { AdminUsersPage } from '@/components/Admin/AdminUsersPage';

export const Route = createFileRoute('/admin/users')({
  component: AdminUsersPage,
});
