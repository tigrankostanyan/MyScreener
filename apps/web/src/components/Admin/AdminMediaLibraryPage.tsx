import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Trash2, Copy, Check, RotateCw } from 'lucide-react';
import { fetchAdminMedia, adminDeleteMedia } from '@/lib/api-admin';
import type { StoredMediaFile } from '@/lib/api-admin';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { MessageBanner } from '@/components/ui/MessageBanner';
import { PageLoader } from '@/components/ui/PageLoader';

export const AdminMediaLibraryPage: React.FC = () => {
  const { refreshBranding } = useSiteBranding();
  const [files, setFiles] = useState<StoredMediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setFiles(await fetchAdminMedia());
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to load media files.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && files.length === 0) {
    return <PageLoader label="Loading media library..." />;
  }

  const handleCopy = (f: StoredMediaFile) => {
    navigator.clipboard.writeText(f.url);
    setCopiedId(f.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDelete = async (f: StoredMediaFile) => {
    try {
      await adminDeleteMedia(f.id);
      await refreshBranding();
      setMessage({ text: `Deleted ${f.nameOriginal} from database and disk.`, type: 'success' });
      load();
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to delete file.', type: 'error' });
    }
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <ImageIcon size={18} className="text-[#24C4E8]" />
            Media Library ({files.length})
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Files managed by the backend FileStorage service (stored on disk and tracked in MySQL).
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-divider text-xs font-semibold text-main cursor-pointer"
        >
          <RotateCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {message && (
        <MessageBanner type={message.type} onDismiss={() => setMessage(null)}>
          {message.text}
        </MessageBanner>
      )}

      {files.length === 0 && !loading ? (
        <div className="p-12 rounded-xl bg-card border border-divider text-center text-xs text-muted">
          No media files uploaded yet. Upload a Site Logo or Hero Image from the Pages section.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {files.map((f) => {
            const dim = f.sizes?.large || f.sizes;
            return (
              <div
                key={f.id}
                className="rounded-xl bg-card border border-divider overflow-hidden flex flex-col"
              >
                <div className="h-36 bg-[#071522] flex items-center justify-center p-2 overflow-hidden">
                  <img
                    src={f.url}
                    alt={f.nameOriginal}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="p-3 space-y-2 flex-1 flex flex-col justify-between text-xs">
                  <div>
                    <div className="font-semibold text-main truncate" title={f.nameOriginal}>
                      {f.nameOriginal}
                    </div>
                    <div className="text-[10px] text-muted font-mono mt-0.5">
                      {f.tableName} · {f.nameUsed}
                    </div>
                    {dim?.width && dim?.height && (
                      <div className="text-[10px] text-muted mt-0.5">
                        {dim.width}×{dim.height} · {Math.round((dim.size || 0) / 1024)} KB
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-divider">
                    <button
                      type="button"
                      onClick={() => handleCopy(f)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded bg-surface hover:bg-surface/80 text-[11px] font-medium text-main cursor-pointer"
                    >
                      {copiedId === f.id ? <Check size={12} className="text-bid" /> : <Copy size={12} />}
                      <span>{copiedId === f.id ? 'Copied' : 'Copy URL'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(f)}
                      className="p-1.5 rounded bg-ask/15 text-ask hover:bg-ask/25 cursor-pointer"
                      title="Delete file"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
