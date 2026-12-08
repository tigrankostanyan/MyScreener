import React, { useEffect, useRef, useState } from 'react';
import { Save, Upload, Trash2, Sparkles, ImageOff } from 'lucide-react';
import {
  fetchAdminHeroSettings,
  adminUpdateHeroSettings,
  adminDeleteHeroImage,
} from '@/lib/api-admin';
import type { HeroSettingsData } from '@/lib/api-admin';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';

export const AdminHeroSettingsPage: React.FC = () => {
  const { setHero } = useSiteBranding();
  const [form, setForm] = useState<HeroSettingsData | null>(null);
  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    try {
      const data = await fetchAdminHeroSettings();
      setForm(data);
      setHero(data);
      setPreviewUrl(data.backgroundImageUrl);
      setPreviewError(false);
      setHeroFile(null);
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to load hero settings.', type: 'error' });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHeroFile(file);
    setPreviewError(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    try {
      setSaving(true);
      setMessage(null);
      const fd = new FormData();
      fd.append('eyebrow', form.eyebrow);
      fd.append('titleLine1', form.titleLine1);
      fd.append('titleLine2Prefix', form.titleLine2Prefix);
      fd.append('titleLine2Accent', form.titleLine2Accent);
      fd.append('subtitle', form.subtitle);
      fd.append('primaryCtaText', form.primaryCtaText);
      fd.append('secondaryCtaText', form.secondaryCtaText);
      if (heroFile) {
        fd.append('hero_img', heroFile);
      }
      const res = await adminUpdateHeroSettings(fd);
      setForm(res.data);
      setHero(res.data);
      setPreviewUrl(res.data.backgroundImageUrl);
      setPreviewError(false);
      setHeroFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setMessage({ text: 'Home Hero section updated and published.', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to save hero settings.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteImage = async () => {
    try {
      setSaving(true);
      await adminDeleteHeroImage();
      setPreviewUrl(null);
      setPreviewError(false);
      setHeroFile(null);
      if (form) {
        const next = { ...form, backgroundImageUrl: null };
        setForm(next);
        setHero(next);
      }
      setMessage({ text: 'Hero image removed.', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to delete hero image.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return <PageLoader label="Loading hero settings..." />;
  }

  return (
    <form onSubmit={handleSave} className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight flex items-center gap-2.5">
            <Sparkles size={20} className="text-amber-400" />
            Home / Hero Section
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Customize the main landing page hero text, buttons, and visual banner. Leave any text field empty to keep the default localized copy.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#168FD6] hover:bg-[#1999E6] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          <Save size={15} />
          <span>{saving ? 'Saving...' : 'Publish Hero'}</span>
        </button>
      </div>

      {message && (
        <MessageBanner type={message.type} onDismiss={() => setMessage(null)}>
          {message.text}
        </MessageBanner>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Hero Texts */}
        <div className="xl:col-span-7 p-6 rounded-xl bg-card border border-white/[0.06] space-y-5">
          <h3 className="text-[15px] font-semibold text-slate-100">Hero Copy & Headlines</h3>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Eyebrow Badge Text</label>
            <input
              type="text"
              value={form.eyebrow}
              onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
              placeholder="e.g. Real-Time Multi-Exchange Screener"
              className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Headline Line 1</label>
              <input
                type="text"
                value={form.titleLine1}
                onChange={(e) => setForm({ ...form, titleLine1: e.target.value })}
                placeholder="Spot Whale Walls"
                className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Headline Line 2 Prefix</label>
              <input
                type="text"
                value={form.titleLine2Prefix}
                onChange={(e) => setForm({ ...form, titleLine2Prefix: e.target.value })}
                placeholder="Before "
                className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Headline Line 2 Accent</label>
              <input
                type="text"
                value={form.titleLine2Accent}
                onChange={(e) => setForm({ ...form, titleLine2Accent: e.target.value })}
                placeholder="The Market Moves"
                className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Subtitle Paragraph</label>
            <textarea
              rows={3}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="Describe your platform's edge..."
              className="w-full px-4 py-3 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Primary Button Text</label>
              <input
                type="text"
                value={form.primaryCtaText}
                onChange={(e) => setForm({ ...form, primaryCtaText: e.target.value })}
                placeholder="Start Screening"
                className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Secondary Button Text</label>
              <input
                type="text"
                value={form.secondaryCtaText}
                onChange={(e) => setForm({ ...form, secondaryCtaText: e.target.value })}
                placeholder="Watch Demo"
                className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
          </div>
        </div>

        {/* Hero Image Upload (FileStorage) */}
        <div className="xl:col-span-5 p-6 rounded-xl bg-card border border-white/[0.06] space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-slate-100">Hero Background / Visual Image</h3>
              <p className="text-xs text-slate-500 mt-1">
                Stored via backend FileStorage (up to 1920×1080 optimized).
              </p>
            </div>
            {previewUrl && (
              <button
                type="button"
                onClick={handleDeleteImage}
                disabled={saving}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/[0.04] hover:bg-ask/15 border border-white/[0.08] hover:border-ask/30 text-slate-400 hover:text-ask text-xs font-medium transition-colors cursor-pointer shrink-0"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>

          <div className="space-y-4">
            {previewUrl && !previewError ? (
              <div className="w-full max-h-64 rounded-xl overflow-hidden border border-white/[0.06] bg-[#0B0F17]">
                <img
                  src={previewUrl}
                  alt="Hero Preview"
                  onError={() => setPreviewError(true)}
                  className="w-full h-64 object-cover"
                />
              </div>
            ) : (
              <div className="w-full h-48 rounded-xl border border-dashed border-white/[0.12] bg-[#0B0F17] flex flex-col items-center justify-center gap-2 text-slate-500">
                <ImageOff size={22} />
                <span className="text-xs">
                  {previewError ? 'Hero image unavailable' : 'No hero image uploaded'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[13px] font-medium text-slate-200 transition-colors cursor-pointer"
              >
                <Upload size={14} className="text-[#24C4E8]" />
                <span>{heroFile ? heroFile.name : 'Upload Hero Image'}</span>
              </button>
              <span className="text-xs text-slate-500">PNG, JPG, WebP · max 10 MB</span>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
