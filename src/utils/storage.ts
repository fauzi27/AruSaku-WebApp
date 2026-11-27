import type { CategoryItem, LedgerEntry, ThemeMode } from '../types/finance';
import { getDefaultCategories } from './ledger';

const GUEST_TX_KEY = 'arusaku_guest_transactions_v1';
const GUEST_CAT_KEY = 'arusaku_guest_categories_v1';
const THEME_KEY = 'arusaku_theme_v1';

export function loadGuestTransactions(): LedgerEntry[] {
  try {
    const raw = window.localStorage.getItem(GUEST_TX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveGuestTransactions(entries: LedgerEntry[]): void {
  try {
    window.localStorage.setItem(GUEST_TX_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage errors
  }
}

export function clearGuestTransactions(): void {
  saveGuestTransactions([]);
}

export function loadGuestCategories(): CategoryItem[] {
  try {
    const raw = window.localStorage.getItem(GUEST_CAT_KEY);
    if (!raw) {
      const defaults = getDefaultCategories('umum');
      saveGuestCategories(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const defaults = getDefaultCategories('umum');
      saveGuestCategories(defaults);
      return defaults;
    }
    return parsed;
  } catch {
    return getDefaultCategories('umum');
  }
}

export function saveGuestCategories(categories: CategoryItem[]): void {
  try {
    window.localStorage.setItem(GUEST_CAT_KEY, JSON.stringify(categories));
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}
