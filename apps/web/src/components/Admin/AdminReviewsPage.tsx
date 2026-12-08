import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquareQuote,
  Plus,
  Star,
  Trash2,
  X,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import {
  fetchAdminReviews,
  adminCreateReview,
  adminSetReviewVisibility,
  adminDeleteReview,
} from '@/lib/api-admin';
import type { ReviewRecord } from '@/lib/api-admin';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';

const EMPTY_DRAFT = { authorName: '', authorMeta: 'Verified Trader', rating: 5, title: '', body: '' };
const PAGE_SIZE = 9;

const AVATAR_GRADIENTS = [
  'from-[#24C4E8]/30 to-[#168FD6]/20 text-[#BCEFFF]',
  'from-emerald-500/30 to-teal-500/15 text-emerald-200',
  'from-amber-500/30 to-orange-500/15 text-amber-200',
  'from-violet-500/30 to-purple-500/15 text-violet-200',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TR';
  if (parts.length === 1) {
    const word = parts[0];
    const caps = word.slice(1).match(/[A-Z]/);
    if (caps) return `${word[0]}${caps[0]}`.toUpperCase();
    return word.slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const AdminReviewsPage: React.FC = () => {
  const { refreshBranding } = useSiteBranding();
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'hidden'>('all');
  const [page, setPage] = useState(1);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setReviews(await fetchAdminReviews());
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to load reviews.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, saving]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const activeCount = useMemo(() => reviews.filter((r) => r.visible).length, [reviews]);
  const hiddenCount = reviews.length - activeCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (statusFilter === 'active' && !r.visible) return false;
      if (statusFilter === 'hidden' && r.visible) return false;
      if (!q) return true;
      return (
        r.authorName.toLowerCase().includes(q) ||
        r.authorMeta.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.body.toLowerCase().includes(q)
      );
    });
  }, [reviews, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginated = useMemo(
    () => filtered.slice(startIdx, startIdx + PAGE_SIZE),
    [filtered, startIdx],
  );

  if (loading && reviews.length === 0) {
    return <PageLoader label="Loading reviews..." />;
  }

  const openCreateModal = () => {
    setDraft(EMPTY_DRAFT);
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await adminCreateReview(draft);
      setMessage({ text: 'Review added to the database.', type: 'success' });
      setCreateOpen(false);
      await Promise.all([load(), refreshBranding()]);
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to add review.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (r: ReviewRecord, nextVisible: boolean) => {
    setReviews((prev) => prev.map((item) => (item.id === r.id ? { ...item, visible: nextVisible } : item)));
    try {
      setTogglingId(r.id);
      await adminSetReviewVisibility(r.id, nextVisible);
      await refreshBranding();
    } catch (err: any) {
      setReviews((prev) => prev.map((item) => (item.id === r.id ? { ...item, visible: r.visible } : item)));
      setMessage({ text: err?.message || 'Failed to update review visibility.', type: 'error' });
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setDeletingId(id);
      await adminDeleteReview(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      setMessage({ text: 'Review removed.', type: 'success' });
      await refreshBranding();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to delete review.', type: 'error' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight flex items-center gap-2.5">
            <MessageSquareQuote size={20} className="text-[#24C4E8]" />
            Trader Reviews ({reviews.length})
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Approve, hide, or remove trader reviews displayed on your landing page. Review content is read-only and cannot be edited.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#168FD6] hover:bg-[#1999E6] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus size={15} />
          <span>Add Review</span>
        </button>
      </div>

      {message && (
        <MessageBanner type={message.type} onDismiss={() => setMessage(null)}>
          {message.text}
        </MessageBanner>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-card border border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${reviews.length})` },
            { id: 'active', label: `Active (${activeCount})` },
            { id: 'hidden', label: `Hidden (${hiddenCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`h-9 px-3.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white/[0.08] text-slate-100 font-semibold border border-white/[0.1]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search author, title, review..."
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
          />
        </div>
      </div>

      {/* Review Cards Grid */}
      {paginated.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {paginated.map((r, idx) => {
            const avatarBg = AVATAR_GRADIENTS[(startIdx + idx) % AVATAR_GRADIENTS.length];
            return (
              <article
                key={r.id}
                className={`p-5 rounded-2xl bg-[#0D131F] border transition-all duration-200 flex flex-col justify-between gap-4 ${
                  r.visible
                    ? 'border-white/[0.08] hover:border-[#24C4E8]/30'
                    : 'border-white/[0.05] opacity-65'
                }`}
              >
                <div>
                  {/* Author Header with Circular Initials Avatar & Stars */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full bg-gradient-to-br ${avatarBg} border border-white/10 flex items-center justify-center text-xs font-bold tracking-wide shrink-0`}
                      >
                        {getInitials(r.authorName)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-slate-100 truncate">
                          {r.authorName}
                        </div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">{r.authorMeta}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0 pt-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={13}
                          className={i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Review Title & Body (Read-only) */}
                  <h4 className="mt-4 text-[14px] font-semibold text-slate-100 leading-snug">
                    {r.title}
                  </h4>
                  <p className="mt-1.5 text-[13px] text-slate-400 leading-relaxed line-clamp-4">
                    {r.body}
                  </p>
                </div>

                {/* Card Footer: Active Toggle + Status Pill + Delete */}
                <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <ToggleSwitch
                      size="sm"
                      checked={r.visible}
                      disabled={togglingId === r.id}
                      onChange={(checked) => handleToggleVisible(r, checked)}
                    />
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        r.visible
                          ? 'bg-bid/12 text-bid border border-bid/20'
                          : 'bg-white/[0.05] text-slate-400 border border-white/[0.08]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          r.visible ? 'bg-bid' : 'bg-slate-500'
                        }`}
                      />
                      {r.visible ? 'Active' : 'Hidden'}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === r.id}
                    onClick={() => handleDelete(r.id)}
                    className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white/[0.03] hover:bg-ask/15 border border-white/[0.07] hover:border-ask/30 text-xs font-medium text-slate-400 hover:text-ask transition-colors cursor-pointer disabled:opacity-50"
                    title="Delete review"
                  >
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="py-14 text-center rounded-xl bg-card border border-white/[0.06] text-sm text-slate-500">
          No reviews match the current filter.
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-card border border-white/[0.06]">
          <span className="text-xs text-slate-400 tabular-nums">
            Showing <span className="font-medium text-slate-200">{startIdx + 1}</span>–
            <span className="font-medium text-slate-200">
              {Math.min(startIdx + PAGE_SIZE, filtered.length)}
            </span>{' '}
            of <span className="font-medium text-slate-200">{filtered.length}</span> reviews
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-2.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-slate-300 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} />
              <span>Prev</span>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                  safePage === num
                    ? 'bg-[#168FD6] text-white border border-[#24C4E8]/40'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-2.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-slate-300 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Centered Modal for Adding a New Review */}
      {createOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-backdrop-in"
          onClick={() => !saving && setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-[#111827] border border-white/[0.09] shadow-2xl overflow-hidden animate-modal-in"
          >
            <div className="px-6 py-4 border-b border-white/[0.07] bg-[#0E131D] flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-slate-100">Add Trader Review</h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Author Name</label>
                  <input
                    type="text"
                    required
                    value={draft.authorName}
                    onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
                    placeholder="e.g. Alex M."
                    className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Role / Subtitle</label>
                  <input
                    type="text"
                    value={draft.authorMeta}
                    onChange={(e) => setDraft({ ...draft, authorMeta: e.target.value })}
                    placeholder="e.g. 2 days ago · US"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Rating (1–5)</label>
                  <div className="relative">
                    <select
                      value={draft.rating}
                      onChange={(e) => setDraft({ ...draft, rating: Number(e.target.value) })}
                      className="w-full h-10 appearance-none pl-3.5 pr-9 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} Stars
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={14}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Headline</label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Short punchy highlight..."
                  className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Review Text</label>
                <textarea
                  rows={3}
                  required
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  placeholder="Full trader feedback..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/[0.07] bg-[#0E131D] flex justify-end gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => setCreateOpen(false)}
                className="h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[13px] font-medium text-slate-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#168FD6] hover:bg-[#1999E6] text-white text-[13px] font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                <Check size={14} />
                <span>{saving ? 'Adding...' : 'Add Review'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
