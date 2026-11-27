import { endOfMonth, format } from 'date-fns';
import { expenditureItems, incomeItems } from '../data/financeItems';
import { quarters } from '../data/quarters';
import { FinancialReturn, LedgerValues, Quarter, QuarterInfo } from '../types/finance';
import { todayISO } from './format';

export function getQuarter(q: Quarter): QuarterInfo {
  return quarters[q - 1];
}

export function formatAmount(value: number): string {
  return new Intl.NumberFormat('en-UG').format(value);
}

export function formatUGX(value: number): string {
  return `UGX ${formatAmount(value)}`;
}

export function quarterBounds(year: number, q: Quarter): { start: Date; end: Date } {
  const info = getQuarter(q);
  const start = new Date(year, info.startMonth - 1, 1);
  const end = endOfMonth(new Date(year, info.startMonth + 1, 1));
  return { start, end };
}

export function formatBound(date: Date, style: 'short' | 'long'): string {
  return style === 'short' ? format(date, 'dd/MM/yyyy') : format(date, 'do MMMM yyyy');
}

export function monthTotals(values: LedgerValues, items: string[]): number[] {
  return [0, 1, 2].map((m) => items.reduce((sum, item) => sum + (values[item]?.[m] ?? 0), 0));
}

export function sectionTotal(values: LedgerValues, items: string[]): number {
  return monthTotals(values, items).reduce((a, b) => a + b, 0);
}

export function rowTotal(row?: number[]): number {
  return (row ?? []).reduce((a, b) => a + (b || 0), 0);
}

export function summarizeReturn(ret: FinancialReturn) {
  const income = sectionTotal(ret.income, incomeItems);
  const expenditure = sectionTotal(ret.expenditure, expenditureItems);
  const opening = ret.openingBank + ret.openingCash;
  const expectedClosing = opening + income - expenditure;
  const closing = ret.closingBank + ret.closingCash;
  return { income, expenditure, opening, expectedClosing, closing };
}

export function emptyReturn(parishId: string, year: number, quarter: Quarter): FinancialReturn {
  return {
    parishId,
    year,
    quarter,
    income: {},
    expenditure: {},
    openingBank: 0,
    openingCash: 0,
    closingBank: 0,
    closingCash: 0,
    preparedBy: '',
    bankName: '',
    accountName: '',
    accountNo: '',
    status: 'draft',
    updatedOn: todayISO(),
  };
}

export function parseAmount(text: string): number {
  const digits = text.replace(/[^0-9]/g, '');
  return digits ? Math.min(Number(digits), 999_999_999_999) : 0;
}
