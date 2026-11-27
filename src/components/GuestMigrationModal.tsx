import React from 'react';
import { CloudUpload, X } from 'lucide-react';

interface GuestMigrationModalProps {
  isOpen: boolean;
  guestCount: number;
  userName: string;
  isMigrating: boolean;
  onMigrate: () => void;
  onSkip: () => void;
}

export const GuestMigrationModal: React.FC<GuestMigrationModalProps> = ({
  isOpen,
  guestCount,
  userName,
  isMigrating,
  onMigrate,
  onSkip,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-migration-title"
    >
      <div className="w-full rounded-t-3xl border border-slate-200/80 bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-2xl dark:border-white/10 dark:bg-[#1c1c1e]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <CloudUpload className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onSkip}
            disabled={isMigrating}
            aria-label="Lewati pemindahan data tamu"
            className="inline-flex min-h-[44px] min-w-[44px] -mt-1 -mr-1 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <h2
          id="guest-migration-title"
          className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100"
        >
          Simpan Catatan Mode Tamu ke Cloud?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Halo <span className="font-semibold text-slate-900 dark:text-slate-200">{userName}</span>, Anda memiliki{' '}
          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
            {guestCount} catatan
          </span>{' '}
          serta pengaturan kategori di Mode Tamu. Pindahkan ke akun Google agar aman tersimpan di cloud?
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onSkip}
            disabled={isMigrating}
            className="min-h-[48px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c]"
          >
            Lewati
          </button>
          <button
            type="button"
            onClick={onMigrate}
            disabled={isMigrating}
            className="min-h-[48px] flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {isMigrating ? 'Memindahkan...' : 'Pindahkan ke Cloud'}
          </button>
        </div>
      </div>
    </div>
  );
};
