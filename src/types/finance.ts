export type TransactionType = 'income' | 'expense';
export type ThemeMode = 'light' | 'dark';

export interface CategoryItem {
  id: string;
  type: TransactionType;
  name: string;
  supportsTip: boolean;
  sortOrder: number;
}

export interface LedgerEntry {
  id: string;
  type: TransactionType;
  date: string; // YYYY-MM-DD local calendar date
  time: string; // HH:mm
  categoryId: string;
  categoryName: string;
  subLabel: string; // Optional service type, client name, or item detail
  amount: number; // Base fare/fee/expense in IDR
  tip: number; // Optional customer/client tip or bonus in IDR (0 for expense)
  note: string;
  clientCreatedAt: number;
}

export interface CategoryTotal {
  category: string;
  total: number;
  count: number;
}

export interface DailySummary {
  date: string;
  incomeCount: number;
  expenseCount: number;
  totalBaseIncome: number;
  totalTips: number;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  expenseByCategory: CategoryTotal[];
  incomeByCategory: CategoryTotal[];
}

export interface TransactionFormInput {
  type: TransactionType;
  date: string;
  time: string;
  categoryId: string;
  subLabel: string;
  amount: string;
  tip: string;
  note: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof TransactionFormInput, string>>;
  parsedAmount: number;
  parsedTip: number;
}

export type ProfessionPresetId = 'umum' | 'ojol' | 'freelance' | 'umkm';
