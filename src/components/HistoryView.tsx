import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { LedgerEntry } from '../types/finance';
import {
  formatIndonesianDate,
  formatRupiah,
  getDailyHistorySummaries,
  getTodayDateString,
} from '../utils/ledger';

interface HistoryViewProps {
  entries: LedgerEntry[];
  selectedDate: string;
  onSelectDateAndOpenDashboard: (date: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  entries,
  selectedDate,
  onSelectDateAndOpenDashboard,
}) => {
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const today = getTodayDateString();

  const allSummaries = useMemo(() => getDailyHistorySummaries(entries), [entries]);

  const availableMonths = useMemo(() => {
    const months = Array.from(new Set(allSummaries.map((s) => s.date.slice(0, 7))));
    return months.sort((a, b) => b.localeCompare(a));
  }, [allSummaries]);

  const filteredSummaries = useMemo(() => {
    if (monthFilter === 'all') return allSummaries;
    return allSummaries.filter((s) => s.date.startsWith(monthFilter));
  }, [allSummaries, monthFilter]);

  const aggregate = useMemo(() => {
    return filteredSummaries.reduce(
      (acc, day) => {
        acc.totalIncome += day.totalIncome;
        acc.totalTips += day.totalTips;
        acc.totalExpense += day.totalExpense;
        acc.netBalance += day.netBalance;
        acc.incomeCount += day.incomeCount;
        return acc;
      },
      { totalIncome: 0, totalTips: 0, totalExpense: 0, netBalance: 0, incomeCount: 0 },
    );
  }, [filteredSummaries]);

  return (
    <div className="space-y-5">
      <section
        aria-label="Rekap total riwayat"
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Riwayat Catatan Harian
            </h2>
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {filteredSummaries.length} hari tercatat · {aggregate.incomeCount} transaksi masuk
            </p>
          </div>

          {availableMonths.length > 0 && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="history-month-filter"
                className="text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Bulan:
              </label>
              <select
                id="history-month-filter"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-[#f2f2f7] px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-100"
              >
                <option value="all">Semua Bulan</option>
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym}>
                    {ym}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-white/10">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Pemasukan</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              {formatRupiah(aggregate.totalIncome)}
            </p>
            {aggregate.totalTips > 0 && (
              <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                Termasuk Tip {formatRupiah(aggregate.totalTips)}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Pengeluaran</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-rose-700 tabular-nums dark:text-rose-400">
              {formatRupiah(aggregate.totalExpense)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Laba Bersih</p>
            <p
              className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${
                aggregate.netBalance >= 0
                  ? 'text-slate-900 dark:text-white'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {formatRupiah(aggregate.netBalance)}
            </p>
          </div>
        </div>
      </section>

      <section
        aria-label="Daftar rekap per tanggal"
        className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
      >
        {filteredSummaries.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Belum ada riwayat catatan
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Mulai catat pemasukan atau pengeluaran di tab Ringkasan untuk melihat riwayat harian.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/10">
            {filteredSummaries.map((day) => {
              const isSelected = day.date === selectedDate;
              const isSurplus = day.netBalance >= 0;

              return (
                <li key={day.date}>
                  <button
                    type="button"
                    onClick={() => onSelectDateAndOpenDashboard(day.date)}
                    className={`flex w-full min-h-[68px] items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
                      isSelected ? 'bg-emerald-50/50 dark:bg-emerald-500/10' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {formatIndonesianDate(day.date, today)}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        <span>{day.incomeCount + day.expenseCount} catatan</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Masuk {formatRupiah(day.totalIncome)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-rose-700 dark:text-rose-400">
                          Keluar {formatRupiah(day.totalExpense)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p
                          className={`font-mono text-sm font-bold tabular-nums ${
                            isSurplus
                              ? 'text-slate-900 dark:text-white'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {formatRupiah(day.netBalance)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isSurplus ? 'Surplus' : 'Defisit'}
                        </p>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 text-slate-400 dark:text-slate-500"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
