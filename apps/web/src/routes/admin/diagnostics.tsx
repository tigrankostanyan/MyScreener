import { createFileRoute } from '@tanstack/react-router';
import { TestSuiteView } from '@/components/Tests/TestSuiteView';

export const Route = createFileRoute('/admin/diagnostics')({
  component: TestSuiteView,
});
