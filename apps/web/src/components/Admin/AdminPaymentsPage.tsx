import React, { useEffect, useState } from 'react';
import { RotateCw, DollarSign, Clock, CheckCircle2 } from 'lucide-react';
import {
  fetchAdminPaymentProofs,
  adminActivateReceipt,
  adminRejectReceipt,
} from '@/lib/api-admin';
import type { AdminPaymentProofRow } from '@/lib/api-admin';
import { AdminReceiptsTab } from './AdminReceiptsTab';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';

export const AdminPaymentsPage: React.FC = () => {
  const [receipts, setReceipts] = useState<AdminPaymentProofRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setReceipts(await fetchAdminPaymentProofs());
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to load payment receipts.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && receipts.length === 0) {
    return <PageLoader label="Loading payments..." />;
  }

  const handleActivate = async (id: string) => {
    try {
      await adminActivateReceipt(id);
      setMessage({ text: 'Receipt approved and user subscription activated.', type: 'success' });
      load();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to activate receipt.', type: 'error' });
    }
  };

  const handleReject = async (id: string) => {
    try {
      await adminRejectReceipt(id);
      setMessage({ text: 'Receipt rejected.', type: 'success' });
      load();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to reject receipt.', type: 'error' });
    }
  };

  const approvedRevenue = receipts
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + Number(r.amountUsd || 0), 0);
  const pendingCount = receipts.filter((r) => r.status === 'pending').length;
  const approvedCount = receipts.filter((r) => r.status === 'approved').length;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight">Payments & Receipt Verification</h2>
          <p className="text-sm text-slate-400 mt-1">
            Track approved revenue and approve or reject incoming subscription payment proofs.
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-card border border-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-slate-400">Approved Revenue</span>
            <span className="w-8 h-8 rounded-lg bg-bid/10 flex items-center justify-center text-bid/90">
              <DollarSign size={16} />
            </span>
          </div>
          <div className="mt-4 text-3xl font-semibold tracking-tight font-mono tabular-nums text-bid">
            ${approvedRevenue.toLocaleString()}
          </div>
        </div>
        <div className="p-6 rounded-xl bg-card border border-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-slate-400">Pending Verification</span>
            <span className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400/90">
              <Clock size={16} />
            </span>
          </div>
          <div className="mt-4 text-3xl font-semibold tracking-tight font-mono tabular-nums text-amber-400">{pendingCount}</div>
        </div>
        <div className="p-6 rounded-xl bg-card border border-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-slate-400">Approved Receipts</span>
            <span className="w-8 h-8 rounded-lg bg-[#24C4E8]/10 flex items-center justify-center text-[#24C4E8]/90">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <div className="mt-4 text-3xl font-semibold tracking-tight font-mono tabular-nums text-slate-100">{approvedCount}</div>
        </div>
      </div>

      <AdminReceiptsTab
        receipts={receipts}
        onActivate={handleActivate}
        onReject={handleReject}
      />
    </div>
  );
};
