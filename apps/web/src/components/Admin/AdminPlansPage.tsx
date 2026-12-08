import React, { useEffect, useState } from 'react';
import { RotateCw, X, Save, Plus, Trash2, Check, SlidersHorizontal, Sparkles } from 'lucide-react';
import { fetchAdminPlans, adminUpdatePlan } from '@/lib/api-admin';
import type { ManagedPlan } from '@/lib/api-admin';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { AdminPlanCard } from './AdminPlanCard';

export const AdminPlansPage: React.FC = () => {
  const { refreshBranding } = useSiteBranding();
  const [plans, setPlans] = useState<ManagedPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [billingView, setBillingView] = useState<'monthly' | 'yearly'>('monthly');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingPlan, setEditingPlan] = useState<ManagedPlan | null>(null);
  const [editorTab, setEditorTab] = useState<'general' | 'features'>('general');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setPlans(await fetchAdminPlans());
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to load plans.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!editingPlan) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setEditingPlan(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingPlan, saving]);

  if (loading && plans.length === 0) {
    return <PageLoader label="Loading plans..." />;
  }

  const persistPlan = async (plan: ManagedPlan) => {
    await adminUpdatePlan(plan.id, {
      name: plan.name,
      description: plan.description,
      badge: plan.badge,
      priceMonthlyUsd: Number(plan.priceMonthlyUsd),
      priceYearlyUsd: Number(plan.priceYearlyUsd),
      popular: plan.popular,
      enabled: plan.enabled,
      features: plan.features.filter((f) => f.trim()),
      limits: plan.limits,
    });
    await refreshBranding();
  };

  const handleToggleEnabled = async (plan: ManagedPlan, enabled: boolean) => {
    const updated = { ...plan, enabled };
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? updated : p)));
    try {
      setTogglingId(plan.id);
      setMessage(null);
      await persistPlan(updated);
      setMessage({
        text: `"${plan.name}" is now ${enabled ? 'active' : 'hidden'} on the pricing page.`,
        type: 'success',
      });
    } catch (err: any) {
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? plan : p)));
      setMessage({ text: err?.message || `Failed to update ${plan.name}.`, type: 'error' });
    } finally {
      setTogglingId(null);
    }
  };

  const openEditor = (plan: ManagedPlan) => {
    setEditingPlan({
      ...plan,
      features: [...plan.features],
      limits: { ...plan.limits },
    });
    setEditorTab('general');
  };

  const updateDraft = (patch: Partial<ManagedPlan>) => {
    setEditingPlan((prev) => (prev ? { ...prev, ...patch } : null));
  };

  const updateDraftLimit = (key: string, value: any) => {
    setEditingPlan((prev) =>
      prev ? { ...prev, limits: { ...prev.limits, [key]: value } } : null,
    );
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    try {
      setSaving(true);
      setMessage(null);
      await persistPlan(editingPlan);
      setMessage({ text: `Saved "${editingPlan.name}" (${editingPlan.id}) plan.`, type: 'success' });
      setEditingPlan(null);
      await load();
    } catch (err: any) {
      setMessage({ text: err?.message || `Failed to save ${editingPlan.id}.`, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight">Pricing Plans</h2>
          <p className="text-sm text-slate-400 mt-1">
            Preview your subscription tiers as users see them. Click any plan to edit pricing, features, or limits.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {/* Monthly / Yearly preview switch */}
          <div className="inline-flex items-center p-1 rounded-lg bg-[#0E131D] border border-white/[0.07]">
            <button
              type="button"
              onClick={() => setBillingView('monthly')}
              className={`h-8 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                billingView === 'monthly'
                  ? 'bg-white/[0.09] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingView('yearly')}
              className={`h-8 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                billingView === 'yearly'
                  ? 'bg-white/[0.09] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Yearly
            </button>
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
      </div>

      {message && (
        <MessageBanner type={message.type} onDismiss={() => setMessage(null)}>
          {message.text}
        </MessageBanner>
      )}

      {/* Clean Preview Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
        {plans.map((plan) => (
          <AdminPlanCard
            key={plan.id}
            plan={plan}
            billingView={billingView}
            toggling={togglingId === plan.id}
            onToggleEnabled={(enabled) => handleToggleEnabled(plan, enabled)}
            onEdit={() => openEditor(plan)}
          />
        ))}
      </div>

      {/* Focused Plan Editor Modal */}
      {editingPlan && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-backdrop-in"
          onClick={() => !saving && setEditingPlan(null)}
        >
          <form
            onSubmit={handleSaveModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl bg-[#111827] border border-white/[0.09] shadow-2xl overflow-hidden animate-modal-in"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-white/[0.07] bg-[#0E131D] flex items-center justify-between gap-3 shrink-0">
              <div>
                <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#24C4E8]">
                  Edit Plan · {editingPlan.id}
                </div>
                <h3 className="text-base font-semibold text-slate-100 mt-0.5">{editingPlan.name}</h3>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditingPlan(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] transition-colors cursor-pointer"
                aria-label="Close editor"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="px-6 pt-3 border-b border-white/[0.06] bg-[#0E131D]/50 flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditorTab('general')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium border-b-2 transition-colors cursor-pointer ${
                  editorTab === 'general'
                    ? 'border-[#24C4E8] text-slate-100'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles size={13} />
                <span>Details & Pricing</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('features')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium border-b-2 transition-colors cursor-pointer ${
                  editorTab === 'features'
                    ? 'border-[#24C4E8] text-slate-100'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <SlidersHorizontal size={13} />
                <span>Features & Limits</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {editorTab === 'general' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Plan Name</label>
                      <input
                        type="text"
                        required
                        value={editingPlan.name}
                        onChange={(e) => updateDraft({ name: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Badge Text</label>
                      <input
                        type="text"
                        value={editingPlan.badge || ''}
                        placeholder="e.g. MOST POPULAR"
                        onChange={(e) => updateDraft({ badge: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Monthly Price ($)</label>
                      <input
                        type="number"
                        min={0}
                        value={editingPlan.priceMonthlyUsd}
                        onChange={(e) => updateDraft({ priceMonthlyUsd: Number(e.target.value) })}
                        className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">Yearly Price ($)</label>
                      <input
                        type="number"
                        min={0}
                        value={editingPlan.priceYearlyUsd}
                        onChange={(e) => updateDraft({ priceYearlyUsd: Number(e.target.value) })}
                        className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Short Description</label>
                    <textarea
                      rows={2}
                      value={editingPlan.description}
                      onChange={(e) => updateDraft({ description: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 resize-none focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                    />
                  </div>

                  <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#0B0F17]/70 border border-white/[0.06]">
                      <div>
                        <div className="text-[13px] font-medium text-slate-200">Active Plan</div>
                        <div className="text-xs text-slate-400">Show this plan on the public pricing page</div>
                      </div>
                      <ToggleSwitch
                        checked={editingPlan.enabled}
                        onChange={(checked) => updateDraft({ enabled: checked })}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#0B0F17]/70 border border-white/[0.06]">
                      <div>
                        <div className="text-[13px] font-medium text-slate-200">Highlight as Most Popular</div>
                        <div className="text-xs text-slate-400">Adds the glowing border and top pill badge</div>
                      </div>
                      <ToggleSwitch
                        checked={Boolean(editingPlan.popular)}
                        onChange={(checked) => updateDraft({ popular: checked })}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Features */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-slate-200">Included Features</span>
                      <button
                        type="button"
                        onClick={() => updateDraft({ features: [...editingPlan.features, ''] })}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#24C4E8] hover:text-[#38BDF8] cursor-pointer"
                      >
                        <Plus size={13} /> Add Feature
                      </button>
                    </div>
                    <div className="space-y-2">
                      {editingPlan.features.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Check size={14} className="text-bid shrink-0" />
                          <input
                            type="text"
                            value={feat}
                            placeholder="Feature description..."
                            onChange={(e) => {
                              const next = [...editingPlan.features];
                              next[idx] = e.target.value;
                              updateDraft({ features: next });
                            }}
                            className="flex-1 h-9 px-3 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-[13px] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft({
                                features: editingPlan.features.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-500 hover:text-ask hover:bg-ask/10 transition-colors cursor-pointer"
                            aria-label="Remove feature"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Access Limits */}
                  <div className="pt-4 border-t border-white/[0.06] space-y-4">
                    <div className="text-[13px] font-semibold text-slate-200">Access Limits</div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { key: 'maxActiveAlerts', label: 'Max Alerts', min: 0 },
                        { key: 'maxWatchlistItems', label: 'Max Watchlists', min: 0 },
                        { key: 'maxActiveWallRules', label: 'Max Wall Rules', min: 0 },
                        { key: 'maxConnectionsPerUser', label: 'Max Connections', min: 1 },
                      ].map((field) => (
                        <div key={field.key}>
                          <label className="block text-xs text-slate-400 mb-1.5">{field.label}</label>
                          <input
                            type="number"
                            min={field.min}
                            value={(editingPlan.limits as any)[field.key]}
                            onChange={(e) => updateDraftLimit(field.key, Number(e.target.value))}
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0F17] border border-white/[0.08] font-mono tabular-nums text-[13px] text-slate-100 focus:outline-none focus:border-[#24C4E8]/60"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#0B0F17]/70 border border-white/[0.06]">
                      <div>
                        <div className="text-[13px] font-medium text-slate-200">Advanced Screener Filters</div>
                        <div className="text-xs text-slate-400">Allow advanced whale & depth filter rules</div>
                      </div>
                      <ToggleSwitch
                        checked={Boolean(editingPlan.limits.advancedFilters)}
                        onChange={(checked) => updateDraftLimit('advancedFilters', checked)}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-white/[0.07] bg-[#0E131D] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditingPlan(null)}
                className="h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[13px] font-medium text-slate-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-lg bg-[#168FD6] hover:bg-[#1999E6] text-white text-[13px] font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                <Save size={14} />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
