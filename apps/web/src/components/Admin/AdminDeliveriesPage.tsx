import React, { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { fetchAdminDeliveries, retryDelivery } from '@/lib/api-admin';
import type { DeliveryLogRow } from '@/lib/api-admin';
import { AdminDeliveriesTab } from './AdminDeliveriesTab';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';

export const AdminDeliveriesPage: React.FC = () => {
  const [deliveries, setDeliveries] = useState<DeliveryLogRow[]>([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setDeliveries(await fetchAdminDeliveries(filterStatus || undefined));
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to load deliveries.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filterStatus]);

  if (loading && deliveries.length === 0) {
    return <PageLoader label="Loading deliveries..." />;
  }

  const handleRetry = async (id: string) => {
    try {
      await retryDelivery(id);
      setMessage({ text: 'Delivery re-queued for dispatch.', type: 'success' });
      load();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to retry delivery.', type: 'error' });
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight">Alert Notification Deliveries</h2>
          <p className="text-sm text-slate-400 mt-1">
            Inspect outbound alert notifications across Telegram, Email, and Webhooks, and retry failed deliveries.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[13px] font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RotateCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {message && (
        <MessageBanner type={message.type} onDismiss={() => setMessage(null)}>
          {message.text}
        </MessageBanner>
      )}

      <AdminDeliveriesTab
        deliveries={deliveries}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        onRetryDelivery={handleRetry}
      />
    </div>
  );
};
