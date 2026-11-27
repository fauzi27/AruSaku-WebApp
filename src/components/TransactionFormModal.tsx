import React, { useEffect, useMemo, useState } from 'react';
import { Settings2, X } from 'lucide-react';
import type {
  CategoryItem,
  LedgerEntry,
  TransactionFormInput,
  TransactionType,
} from '../types/finance';
import {
  formatRupiah,
  getCurrentTimeString,
  makeSafeId,
  MAX_NOTE_LENGTH,
  MAX_SUBLABEL_LENGTH,
  parseNumericInput,
  validateTransactionInput,
} from '../utils/ledger';

interface TransactionFormModalProps {
  isOpen: boolean;
  initialType: TransactionType;
  selectedDate: string;
  categories: CategoryItem[];
  editingEntry: LedgerEntry | null;
  onClose: () => void;
  onSave: (entry: LedgerEntry, isNew: boolean) => void;
  onOpenCategorySettings: () => void;
}

const INCOME_PRESETS = [15000, 25000, 50000, 100000, 250000];
const TIP_PRESETS = [5000, 10000, 20000, 50000];
const EXPENSE_PRESETS = [10000, 20000, 35000, 50000, 100000];

function buildInitialInput(
  initialType: TransactionType,
  selectedDate: string,
  categories: CategoryItem[],
  editingEntry: LedgerEntry | null,
): TransactionFormInput {
  if (editingEntry) {
    const matching = categories.find(
      (c) => c.id === editingEntry.categoryId && c.type === editingEntry.type,
    );
    const fallback = categories.find((c) => c.type === editingEntry.type);

    return {
      type: editingEntry.type,
      date: editingEntry.date,
      time: editingEntry.time,
      categoryId: matching?.id || fallback?.id || editingEntry.categoryId,
      subLabel: editingEntry.subLabel || '',
      amount: String(editingEntry.amount),
      tip: editingEntry.tip > 0 ? String(editingEntry.tip) : '',
      note: editingEntry.note || '',
    };
  }

  const firstCat = categories.find((c) => c.type === initialType);
  return {
    type: initialType,
    date: selectedDate,
    time: getCurrentTimeString(),
    categoryId: firstCat?.id || '',
    subLabel: '',
    amount: '',
    tip: '',
    note: '',
  };
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  isOpen,
  initialType,
  selectedDate,
  categories,
  editingEntry,
  onClose,
  onSave,
  onOpenCategorySettings,
}) => {
  const [form, setForm] = useState<TransactionFormInput>(() =>
    buildInitialInput(initialType, selectedDate, categories, editingEntry),
  );
  const [errors, setErrors] = useState<Partial<Record<keyof TransactionFormInput, string>>>({});

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialInput(initialType, selectedDate, categories, editingEntry));
      setErrors({});
    }
  }, [isOpen, initialType, selectedDate, categories, editingEntry]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.type === form.type),
    [categories, form.type],
  );

  const selectedCategory = useMemo(
    () => activeCategories.find((c) => c.id === form.categoryId) || activeCategories[0] || null,
    [activeCategories, form.categoryId],
  );

  if (!isOpen) return null;

  const parsedAmount = parseNumericInput(form.amount);
  const parsedTip = form.tip.trim() === '' ? 0 : parseNumericInput(form.tip);
  const showTipField = form.type === 'income' && (selectedCategory?.supportsTip ?? true);
  const totalPreview =
    form.type === 'income' ? parsedAmount + (showTipField ? parsedTip : 0) : parsedAmount;

  const handleTypeSwitch = (nextType: TransactionType) => {
    const firstOfNext = categories.find((c) => c.type === nextType);
    setForm((prev) => ({
      ...prev,
      type: nextType,
      categoryId: firstOfNext?.id || '',
      tip: nextType === 'expense' ? '' : prev.tip,
    }));
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveCategory = selectedCategory;
    const effectiveInput: TransactionFormInput = {
      ...form,
      categoryId: effectiveCategory?.id || form.categoryId,
    };

    const validation = validateTransactionInput(effectiveInput, categories);
    if (!validation.valid || !effectiveCategory) {
      setErrors(validation.errors);
      return;
    }

    const isNew = !editingEntry;
    const entry: LedgerEntry = {
      id: editingEntry?.id || makeSafeId('tx'),
      type: effectiveInput.type,
      date: effectiveInput.date,
      time: effectiveInput.time || getCurrentTimeString(),
      categoryId: effectiveCategory.id,
      categoryName: effectiveCategory.name,
      subLabel: effectiveInput.subLabel.trim(),
      amount: validation.parsedAmount,
      tip:
        effectiveInput.type === 'income' && effectiveCategory.supportsTip
          ? validation.parsedTip
          : 0,
      note: effectiveInput.note.trim(),
      clientCreatedAt: editingEntry?.clientCreatedAt || Date.now(),
    };

    onSave(entry, isNew);
    onClose();
  };

  const updateField = <K extends keyof TransactionFormInput>(
    key: K,
    value: TransactionFormInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl dark:border-white/10 dark:bg-[#1c1c1e]">
        <div
          className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300/80 sm:hidden dark:bg-white/20"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/10">
          <h2 id="tx-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
            {editingEntry ? 'Edit Catatan' : 'Catat Transaksi Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form catatan"
            className="inline-flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5">
          {/* Type Switcher (iOS Segmented Control) */}
          <div
            className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#f2f2f7] p-1 dark:bg-[#2c2c2e]"
            role="group"
            aria-label="Jenis catatan"
          >
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              aria-pressed={form.type === 'income'}
              className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                form.type === 'income'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Pemasukan
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              aria-pressed={form.type === 'expense'}
              className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                form.type === 'expense'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Pengeluaran
            </button>
          </div>

          {/* Dynamic Category Selector */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {form.type === 'income' ? 'Sumber / Jenis Pemasukan' : 'Jenis Pengeluaran'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCategorySettings();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Atur Jenis</span>
              </button>
            </div>

            {activeCategories.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                Belum ada kategori. Tambahkan terlebih dahulu lewat tombol &ldquo;Atur Jenis&rdquo; di atas.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {activeCategories.map((cat) => {
                  const isActive = (selectedCategory?.id || '') === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => updateField('categoryId', cat.id)}
                      aria-pressed={isActive}
                      className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? form.type === 'income'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'border-rose-600 bg-rose-50 text-rose-800 dark:border-rose-500 dark:bg-rose-500/20 dark:text-rose-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-300 dark:hover:bg-[#3a3a3c]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            )}
            {errors.categoryId && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {errors.categoryId}
              </p>
            )}
          </div>

          {/* Optional Sub-label / Client / Service */}
          <div>
            <label
              htmlFor="tx-sublabel-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {form.type === 'income'
                ? 'Detail Pekerjaan / Klien / Layanan (Opsional)'
                : 'Nama Item / Keterangan Singkat (Opsional)'}
            </label>
            <input
              id="tx-sublabel-input"
              type="text"
              maxLength={MAX_SUBLABEL_LENGTH}
              placeholder={
                form.type === 'income'
                  ? 'Contoh: Gojek Ride / Desain Logo Klien A / Order Siang'
                  : 'Contoh: Pertalite / Nasi Padang / Paket Data'
              }
              value={form.subLabel}
              onChange={(e) => updateField('subLabel', e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {errors.subLabel && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {errors.subLabel}
              </p>
            )}
          </div>

          {/* Amount */}
          <div>
            <label
              htmlFor="tx-amount-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {form.type === 'income' ? 'Nominal Pendapatan (Rp)' : 'Nominal Pengeluaran (Rp)'}
            </label>
            <input
              id="tx-amount-input"
              type="text"
              inputMode="numeric"
              placeholder={form.type === 'income' ? 'Contoh: 50000' : 'Contoh: 25000'}
              value={form.amount}
              onChange={(e) => updateField('amount', e.target.value)}
              className="mt-1.5 w-full min-h-[48px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-base font-bold text-slate-900 tabular-nums placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-white dark:placeholder:text-slate-500"
            />
            {errors.amount && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {errors.amount}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(form.type === 'income' ? INCOME_PRESETS : EXPENSE_PRESETS).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateField('amount', String(preset))}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-[#f2f2f7] px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-300 dark:hover:bg-[#3a3a3c]"
                >
                  {formatRupiah(preset)}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Tip / Client Bonus */}
          {showTipField && (
            <div>
              <label
                htmlFor="tx-tip-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Tip Customer / Bonus Tambahan (Opsional, Rp)
              </label>
              <input
                id="tx-tip-input"
                type="text"
                inputMode="numeric"
                placeholder="0 jika tidak ada tip atau bonus"
                value={form.tip}
                onChange={(e) => updateField('tip', e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm font-bold text-slate-900 tabular-nums placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-white dark:placeholder:text-slate-500"
              />
              {errors.tip && (
                <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                  {errors.tip}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => updateField('tip', '')}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-[#f2f2f7] px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-300"
                >
                  Tanpa Tip
                </button>
                {TIP_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateField('tip', String(preset))}
                    className="min-h-[36px] rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    +{formatRupiah(preset)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Date, Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-date-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Tanggal
              </label>
              <input
                id="tx-date-input"
                type="date"
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-100"
              />
              {errors.date && (
                <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="tx-time-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Jam
              </label>
              <input
                id="tx-time-input"
                type="time"
                value={form.time}
                onChange={(e) => updateField('time', e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-note-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Catatan Tambahan (Opsional)
            </label>
            <input
              id="tx-note-input"
              type="text"
              maxLength={MAX_NOTE_LENGTH}
              placeholder="Contoh: Pembayaran lunas / Bon terlampir"
              value={form.note}
              onChange={(e) => updateField('note', e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#f2f2f7] px-4 py-3 dark:bg-[#2c2c2e]">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {form.type === 'income' ? 'Total Pemasukan' : 'Total Pengeluaran'}
            </span>
            <span
              className={`font-mono text-base font-bold tabular-nums ${
                form.type === 'income'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {formatRupiah(totalPreview)}
            </span>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c]"
            >
              Batal
            </button>
            <button
              type="submit"
              className={`min-h-[48px] flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors ${
                form.type === 'income'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {editingEntry ? 'Simpan Perubahan' : 'Simpan Catatan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
