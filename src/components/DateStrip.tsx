import React from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatIndonesianDate,
  formatShortDateBadge,
  getRecentDates,
  getTodayDateString,
  shiftDateString,
} from '../utils/ledger';

interface DateStripProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  datesWithEntries: Set<string>;
}

export const DateStrip: React.FC<DateStripProps> = ({
  selectedDate,
  onSelectDate,
  datesWithEntries,
}) => {
  const today = getTodayDateString();
  const isToday = selectedDate === today;

  const recentFromToday = getRecentDates(today, 7);
  const stripDates = recentFromToday.includes(selectedDate)
    ? recentFromToday
    : getRecentDates(selectedDate, 7);

  return (
    <section
      aria-label="Pilih tanggal catatan"
      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tanggal Dipilih
          </p>
          <h2 className="mt-0.5 truncate text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100 dark:tracking-[0.01em]">
            {formatIndonesianDate(selectedDate, today)}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectDate(shiftDateString(selectedDate, -1))}
            aria-label="Hari sebelumnya"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200/80 bg-[#f2f2f7] text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          {!isToday && (
            <button
              type="button"
              onClick={() => onSelectDate(today)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              Hari Ini
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectDate(shiftDateString(selectedDate, 1))}
            aria-label="Hari berikutnya"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200/80 bg-[#f2f2f7] text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <label className="relative inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/80 bg-[#f2f2f7] px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c] focus-within:ring-2 focus-within:ring-emerald-600">
            <Calendar className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
            <span className="whitespace-nowrap">Pilih Tanggal</span>
            <input
              type="date"
              aria-label="Pilih tanggal tertentu"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  onSelectDate(e.target.value);
                }
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </div>

      <div
        className="mt-3 grid grid-cols-7 gap-1.5 border-t border-slate-100 pt-3 dark:border-white/10"
        role="group"
        aria-label="Pintasan 7 hari"
      >
        {stripDates.map((dateStr) => {
          const { dayName, dayNumber } = formatShortDateBadge(dateStr);
          const isSelected = dateStr === selectedDate;
          const hasData = datesWithEntries.has(dateStr);
          const isTodayItem = dateStr === today;

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dateStr)}
              aria-pressed={isSelected}
              aria-label={`Pilih ${formatIndonesianDate(dateStr, today)}`}
              className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                isSelected
                  ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white'
                  : isTodayItem
                    ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
                    : 'bg-[#f2f2f7] text-slate-700 hover:bg-slate-200/70 dark:bg-[#2c2c2e] dark:text-slate-300 dark:hover:bg-[#3a3a3c]'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  isSelected
                    ? 'text-slate-300 dark:text-emerald-100'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {dayName}
              </span>
              <span className="mt-0.5 font-mono text-sm font-bold tabular-nums">{dayNumber}</span>
              <span
                aria-hidden="true"
                className={`mt-1 h-1 w-4 rounded-full ${
                  hasData
                    ? isSelected
                      ? 'bg-emerald-400 dark:bg-white'
                      : 'bg-emerald-600 dark:bg-emerald-400'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
