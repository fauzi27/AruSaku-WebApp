import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Briefcase,
  Coffee,
  Fuel,
  Pencil,
  Receipt,
  Trash2,
  Utensils,
  Wifi,
} from 'lucide-react';
import type { LedgerEntry, TransactionType } from '../types/finance';
import {
  formatRupiah,
  getEntryLabel,
  getEntryTotal,
  sortEntriesNewestFirst,
} from '../utils/ledger';

interface TransactionListProps {
  entries: LedgerEntry[];
  onEdit: (entry: LedgerEntry) => void;
  onDelete: (id: string) => void;
  onQuickAdd: (type: TransactionType) => void;
  onOpenCategorySettings: () => void;
}

type FilterOption = 'all' | 'income' | 'expense';

function EntryIcon({ entry }: { entry: LedgerEntry }) {
  const name = entry.categoryName.toLowerCase();

  if (entry.type === 'income') {
    if (name.includes('freelance') || name.includes('desain') || name.includes('coding') || name.includes('jasa')) {
      return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
          <Briefcase className="h-5 w-5" aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
        <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }

  if (name.includes('bensin') || name.includes('bbm') || name.includes('ongkir')) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
        <Fuel className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (name.includes('makan')) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">
        <Utensils className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (name.includes('minum') || name.includes('kopi')) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">
        <Coffee className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (name.includes('kuota') || name.includes('internet') || name.includes('listrik')) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400">
        <Wifi className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (name.includes('lainnya')) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300">
        <Receipt className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">
      <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
    </div>
  );
}

export const TransactionList: React.FC<TransactionListProps> = ({
  entries,
  onEdit,
  onDelete,
  onQuickAdd,
  onOpenCategorySettings,
}) => {
  const [filter, setFilter] = useState<FilterOption>('all');

  const sorted = sortEntriesNewestFirst(entries);
  const filtered = sorted.filter((item) => {
    if (filter === 'all') return true;
    return item.type === filter;
  });

  return (
    <section
      aria-label="Daftar transaksi harian"
      className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/10">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Rincian Transaksi
          </h3>
          <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {filtered.length} catatan ditampilkan
          </p>
        </div>

        <div
          className="flex items-center gap-1 rounded-xl bg-[#f2f2f7] p-1 dark:bg-[#2c2c2e]"
          role="group"
          aria-label="Filter jenis transaksi"
        >
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'income', label: 'Masuk' },
              { id: 'expense', label: 'Keluar' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={filter === tab.id}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#3a3a3c] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {entries.length === 0
              ? 'Belum ada catatan pada tanggal ini'
              : 'Tidak ada transaksi untuk filter ini'}
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Catat pemasukan pekerjaan, tip/bonus tambahan, atau pengeluaran harian. Jenis kategori bisa Anda sesuaikan di menu Data.
          </p>
          {entries.length === 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onQuickAdd('income')}
                className="inline-flex min-h-[44px] items-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                + Tambah Pemasukan
              </button>
              <button
                type="button"
                onClick={() => onQuickAdd('expense')}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 bg-[#f2f2f7] px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c]"
              >
                + Tambah Pengeluaran
              </button>
              <button
                type="button"
                onClick={onOpenCategorySettings}
                className="inline-flex min-h-[44px] items-center rounded-xl px-3 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
              >
                Atur Kategori & Tutorial
              </button>
            </div>
          )}
        </div>
      ) : (
        <ul
          data-testid="transaction-list"
          className="divide-y divide-slate-100 dark:divide-white/10"
        >
          {filtered.map((entry) => {
            const label = getEntryLabel(entry);
            const total = getEntryTotal(entry);
            const isIncome = entry.type === 'income';

            return (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <EntryIcon entry={entry} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {label}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="tabular-nums">{entry.time}</span>
                      {isIncome && entry.tip > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                            Tip {formatRupiah(entry.tip)}
                          </span>
                        </>
                      )}
                      {entry.note?.trim() && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{entry.note.trim()}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <div className="mr-1.5 text-right">
                    <p
                      className={`font-mono text-sm font-bold tabular-nums ${
                        isIncome
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatRupiah(total)}
                    </p>
                    {isIncome && entry.tip > 0 && (
                      <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        Pokok {formatRupiah(entry.amount)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    aria-label={`Edit ${label}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    aria-label={`Hapus ${label}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
