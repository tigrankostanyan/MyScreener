import React from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { ProfileView } from '@/components/Profile/ProfileView';

export const Route = createFileRoute('/_app/profile')({
  component: ProfilePage,
});

function ProfilePage() {
  return <ProfileView />;
}
