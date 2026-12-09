import { authFetch } from './api-core';
import type { PlanDefinition } from '@/types/index';

export interface AdminUserRow {
  id: string;
  email: string;
  name?: string;
  displayName: string;
  role: string;
  plan: string;
  status: 'active' | 'suspended';
  subscriptionStatus?: string;
  isOnline?: boolean;
  activeConnections?: number;
  lastActiveAt?: number;
  exchangeAccounts?: Array<{ exchange: string; mode: string; status: string }>;
  exchangeAccountsCount?: number;
  ordersCount?: number;
  totalPaidUsd?: number;
  createdAt: number | string;
}

export interface AdminStats {
  totalUsers: number;
  onlineUsersCount: number;
  activeLast24hCount: number;
  suspendedUsersCount: number;
  planDistribution: Record<string, number>;
  totalRevenueUsd: number;
  monthlyRecurringEstimateUsd: number;
  pendingReceiptsCount: number;
  approvedReceiptsCount: number;
  activeWsClients: number;
  failedDeliveriesCount: number;
}

export interface DeliveryLogRow {
  id: string;
  userId: string;
  email: string;
  channel: string;
  event: string;
  status: 'pending' | 'sent' | 'failed';
  attempts: number;
  error?: string;
  createdAt: string;
}

export interface AdminPaymentProofRow {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  plan: string;
  interval: 'monthly' | 'yearly';
  amountUsd: number;
  currency: string;
  imageData: string;
  mimeType: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: number;
  createdAt: number;
}

export interface ManagedPlan extends PlanDefinition {
  enabled: boolean;
  updatedAt?: number | null;
}

export interface SiteSettingsData {
  id: string;
  siteName: string;
  tagline: string;
  supportEmail: string;
  logoUrl: string | null;
  announcementEnabled: boolean;
  announcementText: string;
  footerText: string;
  maintenanceMode: boolean;
  updatedAt: number | null;
}

export interface HeroSettingsData {
  id: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2Prefix: string;
  titleLine2Accent: string;
  subtitle: string;
  primaryCtaText: string;
  secondaryCtaText: string;
  backgroundImageUrl: string | null;
  updatedAt: number | null;
}

export interface StoredMediaFile {
  id: string;
  tableName: string;
  rowId: string;
  nameOriginal: string;
  nameUsed: string;
  name: string;
  ext: string;
  type: string;
  url: string;
  title?: string | null;
  sizes: Record<string, any>;
  createdAt: number;
}

export interface ReviewRecord {
  id: string;
  authorName: string;
  authorMeta: string;
  rating: number;
  title: string;
  body: string;
  visible: boolean;
  sortOrder: number;
  createdAt: number;
}

export interface StepItemRecord {
  num: string;
  title: string;
  description: string;
}

export interface StepsSectionData {
  title: string;
  accentTitle: string;
  subtitle: string;
  items: StepItemRecord[];
  updatedAt: number | null;
}

export interface PublicContentResponse {
  site: SiteSettingsData;
  hero: HeroSettingsData;
  plans: ManagedPlan[];
  reviews?: ReviewRecord[];
  stepsSection?: StepsSectionData;
}

export async function fetchAdminUsers(): Promise<AdminUserRow[]> {
  return authFetch<AdminUserRow[]>('/api/admin/users');
}

export async function adminUpdateUserPlan(
  userId: string,
  plan: string,
  status = 'active',
): Promise<{ status: string }> {
  return authFetch<{ status: string }>(`/api/admin/users/${userId}/plan`, {
    method: 'POST',
    body: JSON.stringify({ plan, status }),
  });
}

export async function adminUpdateUserRole(
  userId: string,
  role: 'TRADER' | 'ADMIN' | 'USER',
): Promise<{ status: string }> {
  return authFetch<{ status: string }>(`/api/admin/users/${userId}/role`, {
    method: 'POST',
    body: JSON.stringify({ role }),
  });
}

export async function adminUpdateUserStatus(
  userId: string,
  status: 'active' | 'suspended',
): Promise<{ status: string; userStatus: 'active' | 'suspended' }> {
  return authFetch<{ status: string; userStatus: 'active' | 'suspended' }>(
    `/api/admin/users/${userId}/status`,
    {
      method: 'POST',
      body: JSON.stringify({ status }),
    },
  );
}

export async function adminDeleteUser(
  userId: string,
): Promise<{ status: string; deletedCount: number; deletedIds: string[]; skippedIds: string[] }> {
  return authFetch<{ status: string; deletedCount: number; deletedIds: string[]; skippedIds: string[] }>(
    `/api/admin/users/${encodeURIComponent(userId)}`,
    { method: 'DELETE' },
  );
}

export async function adminBulkDeleteUsers(
  userIds: string[],
): Promise<{ status: string; deletedCount: number; deletedIds: string[]; skippedIds: string[] }> {
  return authFetch<{ status: string; deletedCount: number; deletedIds: string[]; skippedIds: string[] }>(
    '/api/admin/users/bulk-delete',
    {
      method: 'POST',
      body: JSON.stringify({ userIds }),
    },
  );
}

export async function fetchAdminDeliveries(status?: string): Promise<DeliveryLogRow[]> {
  const params = status ? `?status=${status}` : '';
  const json = await authFetch<{ count: number; data: DeliveryLogRow[] }>(
    `/api/admin/notifications/deliveries${params}`,
  );
  return json.data || [];
}

export async function retryDelivery(id: string): Promise<void> {
  await authFetch(`/api/admin/notifications/${id}/retry`, { method: 'POST' });
}

export async function fetchAdminStats(): Promise<AdminStats> {
  return authFetch<AdminStats>('/api/admin/stats');
}

export async function fetchAdminPaymentProofs(): Promise<AdminPaymentProofRow[]> {
  return authFetch<AdminPaymentProofRow[]>('/api/admin/receipts');
}

export async function adminActivateReceipt(id: string): Promise<{ status: string }> {
  return authFetch<{ status: string }>(`/api/admin/receipts/${id}/activate`, { method: 'POST' });
}

export async function adminRejectReceipt(id: string): Promise<{ status: string }> {
  return authFetch<{ status: string }>(`/api/admin/receipts/${id}/reject`, { method: 'POST' });
}

export async function fetchAdminPlans(): Promise<ManagedPlan[]> {
  return authFetch<ManagedPlan[]>('/api/admin/plans');
}

export async function adminUpdatePlan(
  planId: string,
  payload: Partial<ManagedPlan>,
): Promise<{ status: string; plan: ManagedPlan }> {
  return authFetch<{ status: string; plan: ManagedPlan }>(`/api/admin/plans/${planId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminSiteSettings(): Promise<SiteSettingsData> {
  return authFetch<SiteSettingsData>('/api/admin/cms/site');
}

export async function adminUpdateSiteSettings(
  formData: FormData,
): Promise<{ status: string; data: SiteSettingsData }> {
  return authFetch<{ status: string; data: SiteSettingsData }>('/api/admin/cms/site', {
    method: 'PUT',
    body: formData,
  });
}

export async function adminDeleteSiteLogo(): Promise<{ status: string }> {
  return authFetch<{ status: string }>('/api/admin/cms/site/logo', { method: 'DELETE' });
}

export async function fetchAdminHeroSettings(): Promise<HeroSettingsData> {
  return authFetch<HeroSettingsData>('/api/admin/cms/hero');
}

export async function adminUpdateHeroSettings(
  formData: FormData,
): Promise<{ status: string; data: HeroSettingsData }> {
  return authFetch<{ status: string; data: HeroSettingsData }>('/api/admin/cms/hero', {
    method: 'PUT',
    body: formData,
  });
}

export async function adminDeleteHeroImage(): Promise<{ status: string }> {
  return authFetch<{ status: string }>('/api/admin/cms/hero/image', { method: 'DELETE' });
}

export async function fetchAdminMedia(): Promise<StoredMediaFile[]> {
  return authFetch<StoredMediaFile[]>('/api/admin/media');
}

export async function adminDeleteMedia(id: string): Promise<{ status: string }> {
  return authFetch<{ status: string }>(`/api/admin/media/${id}`, { method: 'DELETE' });
}

export async function fetchAdminReviews(): Promise<ReviewRecord[]> {
  return authFetch<ReviewRecord[]>('/api/admin/cms/reviews');
}

export async function adminCreateReview(
  payload: Partial<ReviewRecord>,
): Promise<{ status: string; review: ReviewRecord }> {
  return authFetch<{ status: string; review: ReviewRecord }>('/api/admin/cms/reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminSetReviewVisibility(
  id: string,
  visible: boolean,
): Promise<{ status: string; review: ReviewRecord }> {
  return authFetch<{ status: string; review: ReviewRecord }>(`/api/admin/cms/reviews/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ visible }),
  });
}

export async function adminDeleteReview(id: string): Promise<{ status: string }> {
  return authFetch<{ status: string }>(`/api/admin/cms/reviews/${id}`, { method: 'DELETE' });
}

export async function fetchAdminStepsSection(): Promise<StepsSectionData> {
  return authFetch<StepsSectionData>('/api/admin/cms/steps');
}

export async function adminUpdateStepsSection(
  payload: Partial<StepsSectionData>,
): Promise<{ status: string; data: StepsSectionData }> {
  return authFetch<{ status: string; data: StepsSectionData }>('/api/admin/cms/steps', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchPublicContent(): Promise<PublicContentResponse> {
  const res = await fetch('/api/content/public', {
    credentials: 'include',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch public content (${res.status})`);
  }
  return res.json();
}
