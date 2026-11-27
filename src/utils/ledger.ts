import type {
  CategoryItem,
  CategoryTotal,
  DailySummary,
  LedgerEntry,
  ProfessionPresetId,
  TransactionFormInput,
  ValidationResult,
} from '../types/finance';

export const MAX_CATEGORY_NAME_LENGTH = 50;
export const MAX_SUBLABEL_LENGTH = 60;
export const MAX_NOTE_LENGTH = 160;
export const MAX_AMOUNT_VALUE = 1_000_000_000;

export function getDefaultCategories(preset: ProfessionPresetId = 'umum'): CategoryItem[] {
  const presets: Record<ProfessionPresetId, { income: Array<{ name: string; supportsTip: boolean }>; expense: string[] }> = {
    umum: {
      income: [
        { name: 'Trip / Ojol', supportsTip: true },
        { name: 'Proyek Freelance', supportsTip: true },
        { name: 'Penjualan / Dagang', supportsTip: false },
        { name: 'Bonus / Insentif', supportsTip: false },
      ],
      expense: ['Bensin', 'Makan', 'Minum', 'Kuota & Internet', 'Operasional', 'Lainnya'],
    },
    ojol: {
      income: [
        { name: 'Gojek', supportsTip: true },
        { name: 'Grab', supportsTip: true },
        { name: 'Maxim', supportsTip: true },
        { name: 'ShopeeFood', supportsTip: true },
        { name: 'Bonus / Insentif', supportsTip: false },
      ],
      expense: ['Bensin', 'Makan', 'Minum', 'Parkir & Tol', 'Servis & Oli', 'Lainnya'],
    },
    freelance: {
      income: [
        { name: 'Desain & Kreatif', supportsTip: true },
        { name: 'Coding / Web / IT', supportsTip: true },
        { name: 'Foto & Video', supportsTip: true },
        { name: 'Konsultasi / Jasa', supportsTip: true },
        { name: 'Retainer Bulanan', supportsTip: false },
      ],
      expense: ['Kuota & Internet', 'Langganan Software', 'Makan & Kopi', 'Transportasi', 'Peralatan Kerja', 'Lainnya'],
    },
    umkm: {
      income: [
        { name: 'Penjualan Tunai', supportsTip: false },
        { name: 'Transfer / QRIS', supportsTip: false },
        { name: 'Marketplace / Online', supportsTip: true },
        { name: 'Pemasukan Lainnya', supportsTip: false },
      ],
      expense: ['Kulakan / Bahan Baku', 'Kemasan / Packing', 'Ongkir & Bensin', 'Makan & Minum', 'Listrik & Kuota', 'Lainnya'],
    },
  };

  const chosen = presets[preset];
  const incomeCats: CategoryItem[] = chosen.income.map((item, idx) => ({
    id: `inc_${preset}_${idx + 1}`,
    type: 'income',
    name: item.name,
    supportsTip: item.supportsTip,
    sortOrder: idx,
  }));

  const expenseCats: CategoryItem[] = chosen.expense.map((name, idx) => ({
    id: `exp_${preset}_${idx + 1}`,
    type: 'expense',
    name,
    supportsTip: false,
    sortOrder: idx,
  }));

  return [...incomeCats, ...expenseCats];
}

const ID_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const ID_DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ID_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

export function getTodayDateString(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getCurrentTimeString(now: Date = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function shiftDateString(dateStr: string, offsetDays: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + offsetDays);
  return getTodayDateString(dt);
}

export function getRecentDates(anchorDate: string, count: number = 7): string[] {
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    dates.push(shiftDateString(anchorDate, -i));
  }
  return dates;
}

export function formatIndonesianDate(
  dateStr: string,
  todayStr: string = getTodayDateString(),
): string {
  const dt = parseLocalDate(dateStr);
  if (dateStr === todayStr) {
    return `Hari Ini, ${dt.getDate()} ${ID_MONTHS_SHORT[dt.getMonth()]} ${dt.getFullYear()}`;
  }
  const yesterdayStr = shiftDateString(todayStr, -1);
  if (dateStr === yesterdayStr) {
    return `Kemarin, ${dt.getDate()} ${ID_MONTHS_SHORT[dt.getMonth()]} ${dt.getFullYear()}`;
  }
  return `${ID_DAYS_FULL[dt.getDay()]}, ${dt.getDate()} ${ID_MONTHS_SHORT[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function formatShortDateBadge(dateStr: string): {
  dayName: string;
  dayNumber: number;
  monthShort: string;
} {
  const dt = parseLocalDate(dateStr);
  return {
    dayName: ID_DAYS_SHORT[dt.getDay()],
    dayNumber: dt.getDate(),
    monthShort: ID_MONTHS_SHORT[dt.getMonth()],
  };
}

export function formatRupiah(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return amount < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function getEntryTotal(entry: LedgerEntry): number {
  if (entry.type === 'income') {
    return entry.amount + (entry.tip || 0);
  }
  return entry.amount;
}

export function getEntryLabel(entry: LedgerEntry): string {
  const base = entry.categoryName.trim() || (entry.type === 'income' ? 'Pemasukan' : 'Pengeluaran');
  if (entry.subLabel.trim()) {
    return `${base} · ${entry.subLabel.trim()}`;
  }
  return base;
}

export function calculateDailySummary(entries: LedgerEntry[], date: string): DailySummary {
  const dayEntries = entries.filter((e) => e.date === date);

  let incomeCount = 0;
  let expenseCount = 0;
  let totalBaseIncome = 0;
  let totalTips = 0;
  let totalExpense = 0;

  const expenseMap = new Map<string, { total: number; count: number }>();
  const incomeMap = new Map<string, { total: number; count: number }>();

  for (const entry of dayEntries) {
    if (entry.type === 'income') {
      incomeCount += 1;
      totalBaseIncome += entry.amount;
      totalTips += entry.tip || 0;

      const catName = entry.categoryName.trim() || 'Pemasukan';
      const prev = incomeMap.get(catName) || { total: 0, count: 0 };
      incomeMap.set(catName, {
        total: prev.total + entry.amount + (entry.tip || 0),
        count: prev.count + 1,
      });
    } else {
      expenseCount += 1;
      totalExpense += entry.amount;

      const catName = entry.categoryName.trim() || 'Pengeluaran';
      const prev = expenseMap.get(catName) || { total: 0, count: 0 };
      expenseMap.set(catName, {
        total: prev.total + entry.amount,
        count: prev.count + 1,
      });
    }
  }

  const totalIncome = totalBaseIncome + totalTips;
  const netBalance = totalIncome - totalExpense;

  const expenseByCategory: CategoryTotal[] = Array.from(expenseMap.entries())
    .map(([category, val]) => ({ category, total: val.total, count: val.count }))
    .sort((a, b) => b.total - a.total);

  const incomeByCategory: CategoryTotal[] = Array.from(incomeMap.entries())
    .map(([category, val]) => ({ category, total: val.total, count: val.count }))
    .sort((a, b) => b.total - a.total);

  return {
    date,
    incomeCount,
    expenseCount,
    totalBaseIncome,
    totalTips,
    totalIncome,
    totalExpense,
    netBalance,
    expenseByCategory,
    incomeByCategory,
  };
}

export function getDailyHistorySummaries(entries: LedgerEntry[]): DailySummary[] {
  const uniqueDates = Array.from(new Set(entries.map((e) => e.date))).sort((a, b) =>
    b.localeCompare(a),
  );
  return uniqueDates.map((d) => calculateDailySummary(entries, d));
}

export function parseNumericInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return Number.parseInt(digits, 10);
}

export function validateTransactionInput(
  input: TransactionFormInput,
  availableCategories: CategoryItem[],
): ValidationResult {
  const errors: Partial<Record<keyof TransactionFormInput, string>> = {};
  const parsedAmount = parseNumericInput(input.amount);
  const parsedTip = input.tip.trim() === '' ? 0 : parseNumericInput(input.tip);

  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = 'Pilih tanggal yang valid.';
  }

  const matchingCategory = availableCategories.find(
    (c) => c.id === input.categoryId && c.type === input.type,
  );
  if (!matchingCategory) {
    errors.categoryId =
      input.type === 'income'
        ? 'Pilih jenis pemasukan terlebih dahulu.'
        : 'Pilih jenis pengeluaran terlebih dahulu.';
  }

  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > MAX_AMOUNT_VALUE) {
    errors.amount =
      input.type === 'income'
        ? 'Masukkan nominal pendapatan lebih dari Rp0.'
        : 'Masukkan nominal pengeluaran lebih dari Rp0.';
  }

  if (input.type === 'income' && (parsedTip < 0 || Number.isNaN(parsedTip) || parsedTip > MAX_AMOUNT_VALUE)) {
    errors.tip = 'Tip atau bonus tambahan tidak valid.';
  }

  if (input.subLabel.trim().length > MAX_SUBLABEL_LENGTH) {
    errors.subLabel = `Detail maksimal ${MAX_SUBLABEL_LENGTH} karakter.`;
  }

  if (input.note.trim().length > MAX_NOTE_LENGTH) {
    errors.note = `Catatan maksimal ${MAX_NOTE_LENGTH} karakter.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedAmount,
    parsedTip,
  };
}

export function validateCategoryName(
  name: string,
  existing: CategoryItem[],
  type: 'income' | 'expense',
  ignoreId?: string,
): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Nama kategori tidak boleh kosong.';
  }
  if (trimmed.length > MAX_CATEGORY_NAME_LENGTH) {
    return `Nama kategori maksimal ${MAX_CATEGORY_NAME_LENGTH} karakter.`;
  }
  const duplicate = existing.some(
    (c) =>
      c.type === type &&
      c.id !== ignoreId &&
      c.name.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  if (duplicate) {
    return 'Nama kategori tersebut sudah ada.';
  }
  return null;
}

export function sortEntriesNewestFirst(entries: LedgerEntry[]): LedgerEntry[] {
  return [...entries].sort((a, b) => {
    const timeCmp = b.time.localeCompare(a.time);
    if (timeCmp !== 0) return timeCmp;
    return b.clientCreatedAt - a.clientCreatedAt;
  });
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

export function entriesToCsv(entries: LedgerEntry[]): string {
  const header = [
    'Tanggal',
    'Jam',
    'Jenis',
    'Kategori',
    'Detail / Layanan',
    'Nominal (Rp)',
    'Tip / Bonus (Rp)',
    'Total (Rp)',
    'Catatan',
  ];

  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = [...entries]
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
    .map((entry) => {
      const jenis = entry.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
      const tip = entry.type === 'income' ? entry.tip || 0 : 0;
      const total = getEntryTotal(entry);
      return [
        entry.date,
        entry.time,
        jenis,
        entry.categoryName,
        entry.subLabel || '',
        entry.amount,
        tip,
        total,
        entry.note || '',
      ]
        .map(escapeCell)
        .join(',');
    });

  return [header.join(','), ...rows].join('\n');
}
