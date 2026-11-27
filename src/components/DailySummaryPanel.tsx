import React from 'react';
import { ArrowDownRight, ArrowUpRight, Plus } from 'lucide-react';
import type { DailySummary, TransactionType } from '../types/finance';
import { formatRupiah } from '../utils/ledger';

interface DailySummaryPanelProps {
  summary: DailySummary;
  onQuickAdd: (type: TransactionType) => void;
}

export const DailySummaryPanel: React.FC<DailySummaryPanelProps> = ({
  summary,
  onQuickAdd,
}) => {
  const totalVolume = summary.totalIncome + summary.totalExpense;
  const incomeRatio = totalVolume > 0 ? Math.round((summary.totalIncome / totalVolume) * 100) : 0;
  const isSurplus = summary.netBalance >= 0;

  return (
    <section
      aria-label="Ringkasan keuangan harian"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
    >
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Laba Bersih ({isSurplus ? 'Surplus' : 'Defisit'})
        </p>
        <p
          data-testid="net-balance-value"
          className={`mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-4xl ${
            isSurplus
              ? 'text-slate-900 dark:text-white'
              : 'text-rose-700 dark:text-rose-400'
          }`}
        >
          {formatRupiah(summary.netBalance)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">{summary.incomeCount} pemasukan</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{summary.expenseCount} pengeluaran</span>
        </div>
      </div>

      {/* Income vs Expense split */}
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 dark:border-white/10">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <ArrowUpRight
              className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>Pemasukan</span>
          </div>
          <p
            data-testid="total-income-value"
            className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums sm:text-xl dark:text-emerald-400"
          >
            {formatRupiah(summary.totalIncome)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 tabular-nums dark:text-slate-400">
            {summary.totalTips > 0
              ? `Pokok ${formatRupiah(summary.totalBaseIncome)} · Tip ${formatRupiah(summary.totalTips)}`
              : summary.incomeCount > 0
                ? `${summary.incomeCount} transaksi masuk`
                : 'Belum ada pemasukan'}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <ArrowDownRight
              className="h-4 w-4 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
            <span>Pengeluaran</span>
          </div>
          <p
            data-testid="total-expense-value"
            className="mt-1 font-mono text-lg font-bold text-rose-700 tabular-nums sm:text-xl dark:text-rose-400"
          >
            {formatRupiah(summary.totalExpense)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 tabular-nums dark:text-slate-400">
            {summary.expenseByCategory.length > 0
              ? `Terbesar: ${summary.expenseByCategory[0].category} ${formatRupiah(summary.expenseByCategory[0].total)}`
              : 'Belum ada pengeluaran'}
          </p>
        </div>
      </div>

      {/* Margin ratio bar */}
      {totalVolume > 0 && (
        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-rose-100 dark:bg-rose-950/60">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200 dark:bg-emerald-500"
              style={{ width: `${incomeRatio}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            <span>Porsi Masuk {incomeRatio}%</span>
            <span>Porsi Keluar {100 - incomeRatio}%</span>
          </div>
        </div>
      )}

      {/* Primary Quick Action Buttons */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onQuickAdd('income')}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.99] whitespace-nowrap sm:gap-2 sm:px-4 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1c1c1e]"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Pemasukan</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAdd('expense')}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#f2f2f7] px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/70 active:scale-[0.99] whitespace-nowrap sm:gap-2 sm:px-4 sm:text-sm dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-100 dark:hover:bg-[#3a3a3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1c1c1e]"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Pengeluaran</span>
        </button>
      </div>
    </section>
  );
};
