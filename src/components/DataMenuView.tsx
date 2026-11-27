import React, { useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  Check,
  ChevronDown,
  Cloud,
  Download,
  FileSpreadsheet,
  LogIn,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CategoryItem,
  LedgerEntry,
  ProfessionPresetId,
  ThemeMode,
  TransactionType,
} from '../types/finance';
import {
  entriesToCsv,
  getDefaultCategories,
  getTodayDateString,
  makeSafeId,
  MAX_CATEGORY_NAME_LENGTH,
  validateCategoryName,
} from '../utils/ledger';

interface DataMenuViewProps {
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  theme: ThemeMode;
  entries: LedgerEntry[];
  categories: CategoryItem[];
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onToggleTheme: () => void;
  onAddCategory: (cat: CategoryItem) => void;
  onUpdateCategory: (cat: CategoryItem) => void;
  onDeleteCategory: (id: string) => void;
  onApplyPreset: (categories: CategoryItem[]) => void;
  onImportEntries: (entries: LedgerEntry[]) => void;
  onClearAllEntries: () => void;
}

const TUTORIAL_STEPS = [
  {
    step: '01',
    title: 'Pilih Mode Tamu atau Login Google',
    body: 'Anda bisa langsung mencatat tanpa login (Mode Tamu, tersimpan di perangkat ini), atau masuk dengan akun Google agar semua catatan dan kategori tersimpan otomatis di cloud sehingga aman saat ganti HP. Jika sudah mencatat di Mode Tamu lalu login Google, aplikasi akan menawarkan pemindahan data ke cloud.',
  },
  {
    step: '02',
    title: 'Sesuaikan Jenis Pemasukan & Pengeluaran',
    body: 'Di bagian "Atur Jenis Pemasukan & Pengeluaran" di menu Data ini, Anda bebas menambah, mengubah nama, atau menghapus kategori sesuai profesi—baik untuk driver ojek online, freelancer desain/coding, pedagang, maupun usaha harian. Anda juga bisa memilih paket preset profesi sekali ketuk.',
  },
  {
    step: '03',
    title: 'Catat Pemasukan, Tip/Bonus & Pengeluaran',
    body: 'Ketuk tombol "+ Pemasukan" atau "+ Pengeluaran" di halaman Ringkasan (atau tombol "Catat" di bilah bawah HP). Untuk kategori pemasukan yang mengaktifkan kolom tip, Anda dapat mengisi tip customer atau bonus tambahan secara terpisah agar rekapnya terlihat jelas.',
  },
  {
    step: '04',
    title: 'Pantau Ringkasan & Riwayat per Tanggal',
    body: 'Gunakan pintasan 7 hari atau tombol "Pilih Tanggal" untuk mengecek pemasukan, pengeluaran, dan laba bersih di hari sebelumnya. Buka tab "Riwayat" untuk melihat rekap lintas hari dan menyaring berdasarkan bulan.',
  },
  {
    step: '05',
    title: 'Pasang di Layar HP (PWA) & Ekspor Cadangan',
    body: 'Ketuk tombol "Install" (Android/Chrome) atau menu Bagikan lalu "Add to Home Screen" (iPhone Safari) untuk memakai AruSaku layar penuh tanpa bar browser. Anda juga dapat mengekspor data ke CSV (Excel) atau cadangan JSON kapan saja.',
  },
];

export const DataMenuView: React.FC<DataMenuViewProps> = ({
  user,
  authLoading,
  authError,
  theme,
  entries,
  categories,
  onSignInGoogle,
  onSignOut,
  onToggleTheme,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onApplyPreset,
  onImportEntries,
  onClearAllEntries,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [catTab, setCatTab] = useState<TransactionType>('income');
  const [newCatName, setNewCatName] = useState('');
  const [newSupportsTip, setNewSupportsTip] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [editingSupportsTip, setEditingSupportsTip] = useState(false);

  const [openStep, setOpenStep] = useState<string>('01');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === catTab);

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCategoryName(newCatName, categories, catTab);
    if (err) {
      setCatError(err);
      return;
    }

    const nextSortOrder =
      filteredCategories.length > 0
        ? Math.max(...filteredCategories.map((c) => c.sortOrder)) + 1
        : 0;

    onAddCategory({
      id: makeSafeId(catTab === 'income' ? 'inc' : 'exp'),
      type: catTab,
      name: newCatName.trim(),
      supportsTip: catTab === 'income' ? newSupportsTip : false,
      sortOrder: Math.min(nextSortOrder, 1000),
    });

    setNewCatName('');
    setCatError(null);
    setFeedback({ type: 'ok', text: `Kategori "${newCatName.trim()}" ditambahkan.` });
  };

  const handleSaveEditCategory = (cat: CategoryItem) => {
    const err = validateCategoryName(editingCatName, categories, cat.type, cat.id);
    if (err) {
      setCatError(err);
      return;
    }
    onUpdateCategory({
      ...cat,
      name: editingCatName.trim(),
      supportsTip: cat.type === 'income' ? editingSupportsTip : false,
    });
    setEditingCatId(null);
    setCatError(null);
    setFeedback({ type: 'ok', text: 'Kategori berhasil diperbarui.' });
  };

  const handlePresetClick = (preset: ProfessionPresetId, label: string) => {
    onApplyPreset(getDefaultCategories(preset));
    setEditingCatId(null);
    setCatError(null);
    setFeedback({ type: 'ok', text: `Preset kategori "${label}" diterapkan.` });
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = entriesToCsv(entries);
    downloadFile(csv, `arusaku-catatan-${getTodayDateString()}.csv`, 'text/csv;charset=utf-8;');
    setFeedback({ type: 'ok', text: 'File CSV berhasil diunduh untuk Excel / Google Sheets.' });
  };

  const handleExportJson = () => {
    const json = JSON.stringify(entries, null, 2);
    downloadFile(json, `arusaku-backup-${getTodayDateString()}.json`, 'application/json');
    setFeedback({ type: 'ok', text: 'File cadangan JSON berhasil diunduh.' });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setFeedback({ type: 'err', text: 'Format file backup JSON tidak valid.' });
        return;
      }
      const validEntries: LedgerEntry[] = parsed
        .filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            (item.type === 'income' || item.type === 'expense') &&
            typeof item.date === 'string' &&
            typeof item.amount === 'number' &&
            item.amount > 0,
        )
        .map((item) => ({
          id: String(item.id),
          type: item.type,
          date: String(item.date),
          time: typeof item.time === 'string' ? item.time : '12:00',
          categoryId:
            typeof item.categoryId === 'string' && item.categoryId
              ? item.categoryId
              : 'imported_cat',
          categoryName:
            typeof item.categoryName === 'string' && item.categoryName
              ? item.categoryName
              : String(item.platform || item.expenseCategory || 'Lainnya'),
          subLabel: typeof item.subLabel === 'string' ? item.subLabel : '',
          amount: item.amount,
          tip: item.type === 'income' && typeof item.tip === 'number' ? item.tip : 0,
          note: typeof item.note === 'string' ? item.note : '',
          clientCreatedAt:
            typeof item.clientCreatedAt === 'number' ? item.clientCreatedAt : Date.now(),
        }));
      onImportEntries(validEntries);
      setFeedback({
        type: 'ok',
        text: `Berhasil memulihkan ${validEntries.length} catatan dari file backup.`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'Gagal membaca file backup. Pastikan file JSON benar.' });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 1. Akun & Tampilan */}
      <section
        aria-label="Akun dan tampilan"
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Akun Cloud & Tampilan
        </h2>

        <div className="mt-4 space-y-4">
          {/* Account Mode Box */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f2f2f7] p-4 dark:bg-[#2c2c2e]">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  user
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                    : 'bg-white text-slate-700 dark:bg-[#3a3a3c] dark:text-slate-200'
                }`}
              >
                {user ? (
                  <Cloud className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                  {user ? user.displayName || 'Akun Google' : 'Mode Tamu (Penyimpanan Perangkat)'}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {user
                    ? `${user.email || 'Tersinkronisasi ke Firebase Cloud'}`
                    : 'Masuk Google untuk mencadangkan data ke cloud pribadi'}
                </p>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authLoading}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/15 dark:bg-[#1c1c1e] dark:text-slate-200 dark:hover:bg-[#3a3a3c]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={authLoading}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{authLoading ? 'Menghubungkan...' : 'Masuk Google'}</span>
              </button>
            )}
          </div>

          {authError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {authError}
            </p>
          )}

          {/* Theme Switch Row */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 px-4 py-3 dark:border-white/10">
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <Moon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Sun className="h-5 w-5 text-amber-500" aria-hidden="true" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Tema Tampilan
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {theme === 'dark' ? 'Mode Gelap (Dark) aktif' : 'Mode Terang (Light) aktif'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#f2f2f7] px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/70 dark:bg-[#2c2c2e] dark:text-slate-100 dark:hover:bg-[#3a3a3c]"
            >
              <span>{theme === 'dark' ? 'Pakai Light' : 'Pakai Dark'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Atur Jenis Pemasukan & Pengeluaran */}
      <section
        aria-label="Atur jenis pemasukan dan pengeluaran"
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Atur Jenis Pemasukan & Pengeluaran
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Sesuaikan kategori dengan pekerjaan harian Anda (ojol, freelance, jualan, dll).
            </p>
          </div>
        </div>

        {/* Quick Profession Presets */}
        <div className="mt-4">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            Preset Cepat Profesi:
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'umum', label: 'Umum' },
                { id: 'ojol', label: 'Ojol / Kurir' },
                { id: 'freelance', label: 'Freelancer' },
                { id: 'umkm', label: 'Dagang / UMKM' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetClick(p.id, p.label)}
                className="min-h-[38px] rounded-xl border border-slate-200 bg-[#f2f2f7] px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Segmented Control */}
        <div
          className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#f2f2f7] p-1 dark:bg-[#2c2c2e]"
          role="group"
          aria-label="Pilih tab kategori"
        >
          <button
            type="button"
            onClick={() => {
              setCatTab('income');
              setEditingCatId(null);
              setCatError(null);
            }}
            aria-pressed={catTab === 'income'}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              catTab === 'income'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#3a3a3c] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Jenis Pemasukan
          </button>
          <button
            type="button"
            onClick={() => {
              setCatTab('expense');
              setEditingCatId(null);
              setCatError(null);
            }}
            aria-pressed={catTab === 'expense'}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              catTab === 'expense'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#3a3a3c] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Jenis Pengeluaran
          </button>
        </div>

        {/* Add Category Form */}
        <form onSubmit={handleAddCategorySubmit} className="mt-4 space-y-2.5">
          <div className="flex gap-2">
            <label htmlFor="new-category-input" className="sr-only">
              Nama jenis {catTab === 'income' ? 'pemasukan' : 'pengeluaran'} baru
            </label>
            <input
              id="new-category-input"
              type="text"
              maxLength={MAX_CATEGORY_NAME_LENGTH}
              placeholder={
                catTab === 'income'
                  ? 'Tambah jenis pemasukan (misal: Desain Grafis)'
                  : 'Tambah jenis pengeluaran (misal: Kuota Internet)'
              }
              value={newCatName}
              onChange={(e) => {
                setNewCatName(e.target.value);
                if (catError) setCatError(null);
              }}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>

          {catTab === 'income' && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={newSupportsTip}
                onChange={(e) => setNewSupportsTip(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>Sertakan kolom Tip / Bonus tambahan saat mencatat jenis ini</span>
            </label>
          )}

          {catError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {catError}
            </p>
          )}
        </form>

        {/* Category List */}
        <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-white/10 dark:border-white/10">
          {filteredCategories.map((cat) => {
            const isEditing = editingCatId === cat.id;

            return (
              <li
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
              >
                {isEditing ? (
                  <div className="flex w-full flex-col gap-2 py-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label="Edit nama kategori"
                        maxLength={MAX_CATEGORY_NAME_LENGTH}
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEditCategory(cat)}
                        aria-label={`Simpan ${cat.name}`}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(null);
                          setCatError(null);
                        }}
                        aria-label="Batal edit kategori"
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#2c2c2e] dark:text-slate-300"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    {cat.type === 'income' && (
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <input
                          type="checkbox"
                          checked={editingSupportsTip}
                          onChange={(e) => setEditingSupportsTip(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                        />
                        <span>Aktifkan kolom Tip / Bonus</span>
                      </label>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {cat.name}
                      </p>
                      {cat.type === 'income' && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {cat.supportsTip ? 'Kolom tip/bonus aktif' : 'Tanpa kolom tip'}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatName(cat.name);
                          setEditingSupportsTip(cat.supportsTip);
                          setCatError(null);
                        }}
                        aria-label={`Edit kategori ${cat.name}`}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-slate-200"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={filteredCategories.length <= 1}
                        onClick={() => {
                          onDeleteCategory(cat.id);
                          setFeedback({ type: 'ok', text: `Kategori "${cat.name}" dihapus.` });
                        }}
                        aria-label={`Hapus kategori ${cat.name}`}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-30 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* 3. Tutorial Penggunaan AruSaku */}
      <section
        aria-label="Tutorial penggunaan aplikasi"
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
      >
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Tutorial Penggunaan AruSaku
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Panduan singkat untuk pengguna baru agar langsung mahir mencatat.
            </p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-white/10 dark:border-white/10">
          {TUTORIAL_STEPS.map((item) => {
            const isOpen = openStep === item.step;
            return (
              <div key={item.step}>
                <button
                  type="button"
                  onClick={() => setOpenStep(isOpen ? '' : item.step)}
                  aria-expanded={isOpen}
                  className="flex w-full min-h-[48px] items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                >
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <span className="mr-2 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                      {item.step}.{' '}
                    </span>
                    {item.title}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="px-4 pb-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.body}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Ekspor & Kelola Catatan */}
      <section
        aria-label="Ekspor dan cadangan data"
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1c1c1e]"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Ekspor & Cadangan Catatan
        </h2>
        <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          Saat ini terdapat {entries.length} transaksi tersimpan {user ? 'di Cloud Google' : 'di Mode Tamu'}.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={entries.length === 0}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>Ekspor ke CSV (Excel)</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={entries.length === 0}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-100 dark:hover:bg-[#3a3a3c]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Unduh Backup JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:col-span-2 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-100 dark:hover:bg-[#3a3a3c]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Pulihkan dari Backup JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="hidden"
            aria-label="Pilih file backup JSON"
          />
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/10">
          {!confirmClear ? (
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Hapus Semua Catatan</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllEntries();
                  setConfirmClear(false);
                  setFeedback({ type: 'ok', text: 'Semua catatan berhasil dikosongkan.' });
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Ya, Hapus Semua
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-200"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
