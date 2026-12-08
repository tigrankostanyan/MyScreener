import React, { useEffect, useState } from 'react';
import { ListOrdered, Save } from 'lucide-react';
import { fetchAdminStepsSection, adminUpdateStepsSection } from '@/lib/api-admin';
import type { StepsSectionData } from '@/lib/api-admin';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';

export const AdminStepsPage: React.FC = () => {
  const { refreshBranding } = useSiteBranding();
  const [form, setForm] = useState<StepsSectionData | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchAdminStepsSection()
      .then(setForm)
      .catch((err) => setMessage({ text: err?.message || 'Failed to load section.', type: 'error' }));
  }, []);

  if (!form) {
    return <PageLoader label="Loading How It Works section..." />;
  }

  const updateStep = (idx: number, field: 'num' | 'title' | 'description', value: string) => {
    const next = form.items.map((item, i) => (i === idx ? { ...item, [field]: value } : item));
    setForm({ ...form, items: next });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setMessage(null);
      const res = await adminUpdateStepsSection(form);
      setForm(res.data);
      await refreshBranding();
      setMessage({ text: 'How It Works section saved and updated on the landing page.', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to save section.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight flex items-center gap-2.5">
            <ListOrdered size={20} className="text-[#24C4E8]" />
            How It Works (Onboarding Steps)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Edit the "Start Screening in Minutes" headline and the 3 step cards displayed on the landing page.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#168FD6] hover:bg-[#1999E6] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          <Save size={15} />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {message && (
        <MessageBanner type={message.type} onDismiss={() => setMessage(null)}>
          {message.text}
        </MessageBanner>
      )}

      <div className="p-6 rounded-xl bg-card border border-white/[0.06] space-y-5">
        <h3 className="text-[15px] font-semibold text-slate-100">Section Heading</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Title Line 1</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Title Line 2 (Gradient Accent)</label>
            <input
              type="text"
              value={form.accentTitle}
              onChange={(e) => setForm({ ...form, accentTitle: e.target.value })}
              className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-300 mb-2">Description</label>
            <textarea
              rows={2}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {form.items.map((step, idx) => (
          <div key={idx} className="p-6 rounded-xl bg-card border border-white/[0.06] space-y-5">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-md bg-[#168FD6]/12 text-[#24C4E8] font-mono font-semibold text-xs">
                Step {step.num}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Step Title</label>
              <input
                type="text"
                value={step.title}
                onChange={(e) => updateStep(idx, 'title', e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Step Description</label>
              <textarea
                rows={4}
                value={step.description}
                onChange={(e) => updateStep(idx, 'description', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
          </div>
        ))}
      </div>
    </form>
  );
};
