import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { TestSuiteView } from '@/components/Tests/TestSuiteView';

export const Route = createFileRoute('/_app/tests')({
  component: TestsPage,
});

function TestsPage() {
  return <TestSuiteView />;
}
