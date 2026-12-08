import { createFileRoute } from '@tanstack/react-router';
import { AdminMediaLibraryPage } from '@/components/Admin/AdminMediaLibraryPage';

export const Route = createFileRoute('/admin/media')({
  component: AdminMediaLibraryPage,
});
