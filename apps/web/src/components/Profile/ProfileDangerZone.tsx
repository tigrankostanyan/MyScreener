import React, { useState } from 'react';
import { Trash2, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { deleteUserAccount } from '@/lib/api';
import { useI18n } from '@/i18n';

interface ProfileDangerZoneProps {
  onDeleted: () => Promise<void>;
}

export const ProfileDangerZone: React.FC<ProfileDangerZoneProps> = ({ onDeleted }) => {
  const { t } = useI18n();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteConfirmed = deleteText.trim().toUpperCase() === 'DELETE';

  const handleDeleteAccount = async () => {
    if (isDeleting || !deleteConfirmed) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteUserAccount('DELETE');
      await onDeleted();
    } catch (err: any) {
      setDeleteError(err?.message || t('profile.errDelete'));
      setIsDeleting(false);
    }
  };

  return (
    <>
      <section className="bg-card border border-ask/25 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <AlertTriangle size={15} className="text-ask shrink-0" />
          <div>
            <div className="text-xs font-semibold text-white">{t('profile.deleteTitle')}</div>
            <div className="text-[11px] text-muted">{t('profile.deleteDesc')}</div>
          </div>
        </div>
        <button
          onClick={() => {
            setDeleteError(null);
            setDeleteText('');
            setDeleteOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-ask/10 hover:bg-ask/20 border border-ask/35 text-ask font-semibold transition-colors cursor-pointer"
        >
          <Trash2 size={13} />
          <span>{t('profile.deleteTitle')}</span>
        </button>
      </section>

      <Modal
        open={deleteOpen}
        onClose={() => !isDeleting && setDeleteOpen(false)}
        title={t('profile.deleteModalTitle')}
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-muted leading-relaxed">
            {t('profile.deleteModalPrefix')}
            <span className="font-mono font-bold text-white">DELETE</span>
            {t('profile.deleteModalSuffix')}
          </p>
          <input
            type="text"
            value={deleteText}
            onChange={(e) => setDeleteText(e.target.value)}
            placeholder={t('profile.deletePlaceholder')}
            className="w-full px-3 py-2 rounded-md bg-primary border border-divider text-white font-mono focus:border-ask focus:outline-none"
          />
          {deleteError && <div className="text-ask text-[11px]">{deleteError}</div>}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              onClick={() => setDeleteOpen(false)}
              disabled={isDeleting}
              className="px-3 py-1.5 rounded-md bg-surface hover:bg-panel border border-divider text-main cursor-pointer"
            >
              {t('profile.cancel')}
            </button>
            <button
              onClick={handleDeleteAccount}
              disabled={!deleteConfirmed || isDeleting}
              className="px-3 py-1.5 rounded-md bg-ask hover:bg-ask/90 text-white font-semibold disabled:opacity-40 cursor-pointer"
            >
              {isDeleting ? t('profile.deleting') : t('profile.deleteConfirmBtn')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
