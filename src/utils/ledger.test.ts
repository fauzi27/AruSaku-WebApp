import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDailySummary,
  entriesToCsv,
  getDailyHistorySummaries,
  getDefaultCategories,
  getRecentDates,
  shiftDateString,
  validateCategoryName,
  validateTransactionInput,
} from './ledger';
import type { LedgerEntry, TransactionFormInput } from '../types/finance';

const defaultCats = getDefaultCategories('freelance');

const sampleEntries: LedgerEntry[] = [
  {
    id: 'tx_1',
    type: 'income',
    date: '2026-11-27',
    time: '09:00',
    categoryId: defaultCats[0].id,
    categoryName: 'Desain & Kreatif',
    subLabel: 'Logo Klien A',
    amount: 350000,
    tip: 50000,
    note: 'Revisi selesai cepat',
    clientCreatedAt: 1,
  },
  {
    id: 'tx_2',
    type: 'income',
    date: '2026-11-27',
    time: '14:30',
    categoryId: defaultCats[1].id,
    categoryName: 'Coding / Web / IT',
    subLabel: 'Landing Page',
    amount: 500000,
    tip: 0,
    note: '',
    clientCreatedAt: 2,
  },
  {
    id: 'tx_3',
    type: 'expense',
    date: '2026-11-27',
    time: '15:00',
    categoryId: defaultCats[5].id,
    categoryName: 'Kuota & Internet',
    subLabel: 'Paket Bulanan',
    amount: 100000,
    tip: 0,
    note: '',
    clientCreatedAt: 3,
  },
  {
    id: 'tx_4',
    type: 'expense',
    date: '2026-11-26',
    time: '12:00',
    categoryId: defaultCats[6].id,
    categoryName: 'Langganan Software',
    subLabel: 'Figma',
    amount: 200000,
    tip: 0,
    note: '',
    clientCreatedAt: 4,
  },
];

test('calculateDailySummary aggregates custom income categories, tips, and expenses', () => {
  const summary = calculateDailySummary(sampleEntries, '2026-11-27');
  assert.equal(summary.totalBaseIncome, 850000);
  assert.equal(summary.totalTips, 50000);
  assert.equal(summary.totalIncome, 900000);
  assert.equal(summary.totalExpense, 100000);
  assert.equal(summary.netBalance, 800000);
  assert.equal(summary.incomeCount, 2);
  assert.equal(summary.expenseCount, 1);
  assert.equal(summary.incomeByCategory[0]?.category, 'Coding / Web / IT');
});

test('calculateDailySummary handles negative net balance days', () => {
  const summary = calculateDailySummary(sampleEntries, '2026-11-26');
  assert.equal(summary.totalIncome, 0);
  assert.equal(summary.totalExpense, 200000);
  assert.equal(summary.netBalance, -200000);
  assert.equal(summary.expenseByCategory[0]?.category, 'Langganan Software');
});

test('getDailyHistorySummaries sorts dates newest first', () => {
  const history = getDailyHistorySummaries(sampleEntries);
  assert.equal(history.length, 2);
  assert.equal(history[0].date, '2026-11-27');
  assert.equal(history[1].date, '2026-11-26');
});

test('shiftDateString and getRecentDates cross month boundaries cleanly', () => {
  assert.equal(shiftDateString('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDateString('2026-01-01', -1), '2025-12-31');
  assert.deepEqual(getRecentDates('2026-11-27', 3), ['2026-11-25', '2026-11-26', '2026-11-27']);
});

test('validateTransactionInput checks amount, category, and string length limits', () => {
  const invalidInput: TransactionFormInput = {
    type: 'expense',
    date: '2026-11-27',
    time: '12:00',
    categoryId: 'non_existent',
    subLabel: '',
    amount: '',
    tip: '',
    note: '',
  };

  const invalid = validateTransactionInput(invalidInput, defaultCats);
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.amount);
  assert.ok(invalid.errors.categoryId);

  const validIncome = validateTransactionInput(
    {
      ...invalidInput,
      type: 'income',
      categoryId: defaultCats[0].id,
      amount: '150.000',
      tip: '25.000',
      subLabel: 'Desain Poster',
    },
    defaultCats,
  );
  assert.equal(validIncome.valid, true);
  assert.equal(validIncome.parsedAmount, 150000);
  assert.equal(validIncome.parsedTip, 25000);
});

test('validateCategoryName rejects empty and duplicate category names', () => {
  assert.ok(validateCategoryName('   ', defaultCats, 'income'));
  assert.ok(validateCategoryName('desain & kreatif', defaultCats, 'income'));
  assert.equal(validateCategoryName('Jasa Edit Video', defaultCats, 'income'), null);
});

test('entriesToCsv outputs header and rows cleanly', () => {
  const csv = entriesToCsv(sampleEntries);
  const lines = csv.split('\n');
  assert.equal(lines.length, 5);
  assert.match(lines[0], /Tanggal,Jam,Jenis,Kategori/);
  assert.match(lines[1], /2026-11-27,15:00,Pengeluaran,Kuota & Internet/);
});
