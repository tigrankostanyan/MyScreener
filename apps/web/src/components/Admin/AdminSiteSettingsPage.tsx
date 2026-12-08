import React, { useEffect, useRef, useState } from 'react';
import { Save, Upload, Trash2, Globe, Megaphone, ImageOff } from 'lucide-react';
import {
  fetchAdminSiteSettings,
  adminUpdateSiteSettings,
  adminDeleteSiteLogo,
} from '@/lib/api-admin';
import type { SiteSettingsData } from '@/lib/api-admin';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';

export const AdminSiteSettingsPage: React.FC = () => {
  const { setSite } = useSiteBranding();
  const [form, setForm] = useState<SiteSettingsData | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    try {
      const data = await fetchAdminSiteSettings();
      setForm(data);
      setSite(data);
      setPreviewUrl(data.logoUrl);
      setPreviewError(false);
      setLogoFile(null);
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to load site settings.', type: 'error' });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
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
      fd.append('siteName', form.siteName);
      fd.append('tagline', form.tagline);
      fd.append('supportEmail', form.supportEmail);
      fd.append('announcementEnabled', String(form.announcementEnabled));
      fd.append('announcementText', form.announcementText);
      fd.append('footerText', form.footerText);
      if (logoFile) {
        fd.append('logo_img', logoFile);
      }
      const res = await adminUpdateSiteSettings(fd);
      setForm(res.data);
      setSite(res.data);
      setPreviewUrl(res.data.logoUrl);
      setPreviewError(false);
      setLogoFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setMessage({ text: 'Site identity & branding saved and updated everywhere.', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to save site settings.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLogo = async () => {
    try {
      setSaving(true);
      await adminDeleteSiteLogo();
      setPreviewUrl(null);
      setPreviewError(false);
      setLogoFile(null);
      if (form) {
        const next = { ...form, logoUrl: null };
        setForm(next);
        setSite(next);
      }
      setMessage({ text: 'Logo removed from backend storage.', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to delete logo.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return <PageLoader label="Loading site settings..." />;
  }

  return (
    <form onSubmit={handleSave} className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 tracking-tight flex items-center gap-2.5">
            <Globe size={20} className="text-[#24C4E8]" />
            Site Identity & Branding
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Configure site name, custom logo (saved to backend storage), announcement bar, and footer text.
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Brand Identity */}
        <div className="xl:col-span-7 p-6 rounded-xl bg-card border border-white/[0.06] space-y-5">
          <h3 className="text-[15px] font-semibold text-slate-100">General Identity</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Site Name</label>
              <input
                type="text"
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                placeholder="MyScreener"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Support Email</label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
                placeholder="support@myscreener.io"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-300 mb-2">Site Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-300 mb-2">Footer Description Override</label>
              <textarea
                rows={4}
                value={form.footerText}
                onChange={(e) => setForm({ ...form, footerText: e.target.value })}
                placeholder="Leave empty to use default localized footer text..."
                className="w-full px-4 py-3 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Logo + Announcement */}
        <div className="xl:col-span-5 space-y-6">
          {/* Logo Uploader (FileStorage) */}
          <div className="p-6 rounded-xl bg-card border border-white/[0.06] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-semibold text-slate-100">Custom Site Logo</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Saved via backend FileStorage (sharp) and synced across all views.
                </p>
              </div>
              {previewUrl && (
                <button
                  type="button"
                  onClick={handleDeleteLogo}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/[0.04] hover:bg-ask/15 border border-white/[0.08] hover:border-ask/30 text-slate-400 hover:text-ask text-xs font-medium transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="w-40 h-20 rounded-xl bg-[#0B0F17] border border-dashed border-white/[0.12] flex items-center justify-center p-3 overflow-hidden shrink-0">
                {previewUrl && !previewError ? (
                  <img
                    src={previewUrl}
                    alt="Site Logo Preview"
                    onError={() => setPreviewError(true)}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-500">
                    <ImageOff size={18} />
                    <span className="text-[11px]">
                      {previewError ? 'Image unavailable' : 'No logo uploaded'}
                    </span>
                  </div>
                )}
              </div>
              <div className="space-y-2 min-w-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/svg+xml,image/png,image/jpeg,image/webp,image/gif,.svg"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[13px] font-medium text-slate-200 transition-colors cursor-pointer max-w-full"
                >
                  <Upload size={14} className="text-[#24C4E8] shrink-0" />
                  <span className="truncate">{logoFile ? logoFile.name : 'Choose Logo Image'}</span>
                </button>
                <p className="text-xs text-slate-500">SVG, PNG, WebP, or JPG · up to 10 MB.</p>
              </div>
            </div>
          </div>

          {/* Announcement Bar */}
          <div className="p-6 rounded-xl bg-card border border-white/[0.06] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-slate-100 flex items-center gap-2">
                <Megaphone size={16} className="text-amber-400" />
                Top Announcement Banner
              </h3>
              <ToggleSwitch
                size="sm"
                checked={form.announcementEnabled}
                onChange={(checked) => setForm({ ...form, announcementEnabled: checked })}
                label="Show on Landing"
              />
            </div>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              placeholder="e.g. New Hyperliquid & OKX perpetual walls now live! Save 20% on yearly Pro."
              className="w-full h-11 px-4 rounded-lg bg-[#0B0F17] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#24C4E8]/60 focus:ring-2 focus:ring-[#24C4E8]/15"
            />
          </div>
        </div>
      </div>
    </form>
  );
};
