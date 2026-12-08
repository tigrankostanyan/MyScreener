import { createFileRoute } from '@tanstack/react-router';
import { AdminReviewsPage } from '@/components/Admin/AdminReviewsPage';

export const Route = createFileRoute('/admin/pages/reviews')({
  component: AdminReviewsPage,
});
