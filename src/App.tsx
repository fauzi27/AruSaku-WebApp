import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  CalendarDays,
  Cloud,
  Database,
  LayoutGrid,
  LogIn,
  Moon,
  Plus,
  PlusCircle,
  Sun,
} from 'lucide-react';
import { DailySummaryPanel } from './components/DailySummaryPanel';
import { DataMenuView } from './components/DataMenuView';
import { DateStrip } from './components/DateStrip';
import { GuestMigrationModal } from './components/GuestMigrationModal';
import { HistoryView } from './components/HistoryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TransactionFormModal } from './components/TransactionFormModal';
import { TransactionList } from './components/TransactionList';
import { auth, googleProvider } from './firebase';
import { useTheme } from './hooks/useTheme';
import {
  clearAllCloudTransactions,
  deleteCloudCategory,
  deleteCloudTransaction,
  ensureUserProfileAndDefaults,
  migrateGuestDataToCloud,
  replaceCloudCategories,
  saveCloudCategory,
  saveCloudTransaction,
  subscribeCloudCategories,
  subscribeCloudTransactions,
  updateCloudThemePreference,
} from './services/firestoreLedger';
import type { CategoryItem, LedgerEntry, TransactionType } from './types/finance';
import {
  calculateDailySummary,
  formatRupiah,
  getTodayDateString,
} from './utils/ledger';
import {
  clearGuestTransactions,
  loadGuestCategories,
  loadGuestTransactions,
  saveGuestCategories,
  saveGuestTransactions,
} from './utils/storage';

type AppTab = 'dashboard' | 'history' | 'data';

export default function App() {
  const { theme, setTheme, toggleTheme } = useTheme();

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [guestEntries, setGuestEntries] = useState<LedgerEntry[]>(() => loadGuestTransactions());
  const [guestCategories, setGuestCategories] = useState<CategoryItem[]>(() =>
    loadGuestCategories(),
  );

  const [cloudEntries, setCloudEntries] = useState<LedgerEntry[]>([]);
  const [cloudCategories, setCloudCategories] = useState<CategoryItem[]>([]);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  const [migrationPendingUser, setMigrationPendingUser] = useState<User | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString());
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>('income');
  const [editingEntry, setEditingEntry] = useState<LedgerEntry | null>(null);

  // Persist Guest mode data to localStorage
  useEffect(() => {
    saveGuestTransactions(guestEntries);
  }, [guestEntries]);

  useEffect(() => {
    saveGuestCategories(guestCategories);
  }, [guestCategories]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      setCloudSyncError(null);

      if (firebaseUser) {
        try {
          const cloudTheme = await ensureUserProfileAndDefaults(firebaseUser, theme);
          setTheme(cloudTheme);

          const pendingGuest = loadGuestTransactions();
          if (pendingGuest.length > 0) {
            setMigrationPendingUser(firebaseUser);
          }
        } catch (err) {
          setCloudSyncError(
            err instanceof Error ? err.message : 'Gagal menyinkronkan profil cloud.',
          );
        }
      } else {
        setCloudEntries([]);
        setCloudCategories([]);
        setMigrationPendingUser(null);
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to Firestore when signed in
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubCats = subscribeCloudCategories(
      user.uid,
      (cats) => setCloudCategories(cats),
      (err) => setCloudSyncError(err.message),
    );
    const unsubTx = subscribeCloudTransactions(
      user.uid,
      (txs) => setCloudEntries(txs),
      (err) => setCloudSyncError(err.message),
    );

    return () => {
      unsubCats();
      unsubTx();
    };
  }, [authReady, user]);

  const activeEntries = user ? cloudEntries : guestEntries;
  const activeCategories = user
    ? cloudCategories.length > 0
      ? cloudCategories
      : guestCategories
    : guestCategories;

  const datesWithEntries = useMemo(
    () => new Set(activeEntries.map((entry) => entry.date)),
    [activeEntries],
  );

  const selectedDayEntries = useMemo(
    () => activeEntries.filter((entry) => entry.date === selectedDate),
    [activeEntries, selectedDate],
  );

  const dailySummary = useMemo(
    () => calculateDailySummary(activeEntries, selectedDate),
    [activeEntries, selectedDate],
  );

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login Google dibatalkan.';
      if (message.includes('popup-closed-by-user')) {
        setAuthError('Jendela login Google ditutup sebelum selesai.');
      } else {
        setAuthError('Gagal masuk dengan akun Google. Silakan coba lagi.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Gagal keluar dari akun Google.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleMigrateGuest = async () => {
    if (!migrationPendingUser) return;
    setIsMigrating(true);
    try {
      const localTx = loadGuestTransactions();
      const localCats = loadGuestCategories();
      await migrateGuestDataToCloud(migrationPendingUser, localTx, localCats, theme);
      clearGuestTransactions();
      setGuestEntries([]);
      setMigrationPendingUser(null);
    } catch {
      setCloudSyncError('Gagal memindahkan catatan Tamu ke Cloud.');
    } finally {
      setIsMigrating(false);
    }
  };

  const handleSkipMigration = () => {
    setMigrationPendingUser(null);
  };

  const handleToggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    toggleTheme();
    if (user) {
      void updateCloudThemePreference(user.uid, nextTheme).catch(() => {});
    }
  };

  const handleOpenAddModal = (type: TransactionType) => {
    setEditingEntry(null);
    setModalInitialType(type);
    setModalOpen(true);
  };

  const handleOpenEditModal = (entry: LedgerEntry) => {
    setEditingEntry(entry);
    setModalInitialType(entry.type);
    setModalOpen(true);
  };

  const handleSaveEntry = async (saved: LedgerEntry, isNew: boolean) => {
    setSelectedDate(saved.date);
    if (user) {
      await saveCloudTransaction(user.uid, saved, isNew);
    } else {
      setGuestEntries((prev) => {
        if (!isNew) {
          return prev.map((item) => (item.id === saved.id ? saved : item));
        }
        return [saved, ...prev];
      });
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (user) {
      await deleteCloudTransaction(user.uid, id);
    } else {
      setGuestEntries((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleAddCategory = async (cat: CategoryItem) => {
    if (user) {
      await saveCloudCategory(user.uid, cat, true);
    } else {
      setGuestCategories((prev) => [...prev, cat]);
    }
  };

  const handleUpdateCategory = async (cat: CategoryItem) => {
    if (user) {
      await saveCloudCategory(user.uid, cat, false);
    } else {
      setGuestCategories((prev) => prev.map((item) => (item.id === cat.id ? cat : item)));
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (user) {
      await deleteCloudCategory(user.uid, id);
    } else {
      setGuestCategories((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleApplyPreset = async (nextCats: CategoryItem[]) => {
    if (user) {
      await replaceCloudCategories(
        user.uid,
        cloudCategories.map((c) => c.id),
        nextCats,
      );
    } else {
      setGuestCategories(nextCats);
    }
  };

  const handleImportEntries = async (imported: LedgerEntry[]) => {
    if (user) {
      await migrateGuestDataToCloud(user, imported, activeCategories, theme);
    } else {
      setGuestEntries(imported);
    }
  };

  const handleClearAllEntries = async () => {
    if (user) {
      await clearAllCloudTransactions(
        user.uid,
        cloudEntries.map((e) => e.id),
      );
    } else {
      clearGuestTransactions();
      setGuestEntries([]);
    }
  };

  const handleSelectDateFromHistory = (date: string) => {
    setSelectedDate(date);
    setActiveTab('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#f2f2f7] pb-24 transition-colors dark:bg-black md:pb-12">
      {/* Top Bar (iOS Frosted Glass Header) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-[#1c1c1e]/85">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-3 px-4 md:h-16 md:gap-8 md:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('dashboard');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            AruSaku
          </a>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 md:flex">
            {(
              [
                { id: 'dashboard', label: 'Ringkasan' },
                { id: 'history', label: 'Riwayat' },
                { id: 'data', label: 'Data & Tutorial' },
              ] as const
            ).map((nav) => {
              const isActive = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {nav.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200/80 bg-[#f2f2f7] text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" aria-hidden="true" />
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => setActiveTab('data')}
                aria-label="Akun Cloud aktif, buka menu Data"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="max-w-[90px] truncate">
                  {user.displayName?.split(' ')[0] || 'Cloud'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignInGoogle}
                disabled={authLoading}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-white/15 dark:bg-[#2c2c2e] dark:text-slate-200 dark:hover:bg-[#3a3a3c]"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{authLoading ? 'Proses...' : 'Masuk Google'}</span>
              </button>
            )}

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => handleOpenAddModal('income')}
              className="hidden min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 md:inline-flex dark:bg-emerald-600 dark:hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Catat</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="mx-auto max-w-6xl px-4 pt-5 md:px-6 md:pt-7">
        {cloudSyncError && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
          >
            Sinkronisasi Cloud mengalami kendala. Pastikan koneksi internet aktif atau periksa akun Google Anda.
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
            <div className="space-y-5 lg:col-span-5 lg:col-start-1 lg:row-start-1">
              <DateStrip
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                datesWithEntries={datesWithEntries}
              />

              <DailySummaryPanel
                summary={dailySummary}
                onQuickAdd={handleOpenAddModal}
              />
            </div>

            <div className="lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
              <TransactionList
                entries={selectedDayEntries}
                onEdit={handleOpenEditModal}
                onDelete={handleDeleteEntry}
                onQuickAdd={handleOpenAddModal}
                onOpenCategorySettings={() => setActiveTab('data')}
              />
            </div>

            {(dailySummary.incomeByCategory.length > 0 ||
              dailySummary.expenseByCategory.length > 0) && (
              <section
                aria-label="Rincian sumber dan kategori"
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-5 lg:col-start-1 lg:row-start-2 dark:border-white/10 dark:bg-[#1c1c1e]"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Rincian Sumber & Pengeluaran
                </h3>
                <div className="mt-4 space-y-4">
                  {dailySummary.incomeByCategory.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Pemasukan per Kategori
                      </p>
                      <ul className="mt-2 space-y-2">
                        {dailySummary.incomeByCategory.map((item) => (
                          <li
                            key={item.category}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {item.category} ·{' '}
                              <span className="text-slate-500 tabular-nums dark:text-slate-400">
                                {item.count}x
                              </span>
                            </span>
                            <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                              {formatRupiah(item.total)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {dailySummary.expenseByCategory.length > 0 && (
                    <div
                      className={
                        dailySummary.incomeByCategory.length > 0
                          ? 'border-t border-slate-100 pt-4 dark:border-white/10'
                          : ''
                      }
                    >
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Pengeluaran per Kategori
                      </p>
                      <ul className="mt-2 space-y-2">
                        {dailySummary.expenseByCategory.map((item) => (
                          <li
                            key={item.category}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {item.category} ·{' '}
                              <span className="text-slate-500 tabular-nums dark:text-slate-400">
                                {item.count}x
                              </span>
                            </span>
                            <span className="font-mono font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                              {formatRupiah(item.total)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="mx-auto max-w-3xl">
            <HistoryView
              entries={activeEntries}
              selectedDate={selectedDate}
              onSelectDateAndOpenDashboard={handleSelectDateFromHistory}
            />
          </div>
        )}

        {activeTab === 'data' && (
          <div className="mx-auto max-w-3xl">
            <DataMenuView
              user={user}
              authLoading={authLoading}
              authError={authError}
              theme={theme}
              entries={activeEntries}
              categories={activeCategories}
              onSignInGoogle={handleSignInGoogle}
              onSignOut={handleSignOut}
              onToggleTheme={handleToggleTheme}
              onAddCategory={handleAddCategory}
              onUpdateCategory={handleUpdateCategory}
              onDeleteCategory={handleDeleteCategory}
              onApplyPreset={handleApplyPreset}
              onImportEntries={handleImportEntries}
              onClearAllEntries={handleClearAllEntries}
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (iOS Frosted Glass, Fixed 64px) */}
      <nav
        aria-label="Navigasi bawah"
        className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-[#1c1c1e]/85 md:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'dashboard'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            <span>Ringkasan</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAddModal('income')}
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-emerald-700 transition-colors dark:text-emerald-400"
          >
            <PlusCircle className="h-5 w-5" aria-hidden="true" />
            <span>Catat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            aria-current={activeTab === 'history' ? 'page' : undefined}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'history'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
            <span>Riwayat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('data')}
            aria-current={activeTab === 'data' ? 'page' : undefined}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'data'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Database className="h-5 w-5" aria-hidden="true" />
            <span>Data</span>
          </button>
        </div>
      </nav>

      {/* Add / Edit Transaction Modal */}
      <TransactionFormModal
        isOpen={modalOpen}
        initialType={modalInitialType}
        selectedDate={selectedDate}
        categories={activeCategories}
        editingEntry={editingEntry}
        onClose={() => {
          setModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
        onOpenCategorySettings={() => setActiveTab('data')}
      />

      {/* Guest -> Cloud Migration Offer Modal */}
      <GuestMigrationModal
        isOpen={Boolean(migrationPendingUser)}
        guestCount={guestEntries.length}
        userName={migrationPendingUser?.displayName || 'Pengguna'}
        isMigrating={isMigrating}
        onMigrate={handleMigrateGuest}
        onSkip={handleSkipMigration}
      />

      <OfflineIndicator />
    </div>
  );
}
