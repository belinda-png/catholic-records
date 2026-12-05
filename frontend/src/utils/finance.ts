export const INCOME_ITEMS = [
  'Church Support', 'Easter / Christmas Collection', 'Offertory', 'Baptism', 'Marriage / Burials',
  'First Holy Communion', 'Gifts (Local)', 'Mass Intentions', 'Gifts (Foreign)', 'Special Collections',
  'Projects', 'Confirmation', 'Diocesan Grants', 'Ordination', 'Seminary Fund', 'Loan Received',
  'Loan Recovered', 'Others'
];

export const EXPENDITURE_ITEMS = [
  'Household', 'Domestic wages', 'Catechist & Pastoral Work', 'Parish Council', 'Courses', 'Transport',
  'Buildings / Repair', 'Medical', 'Office / Administration', 'Parish Levy', 'Pension Scheme',
  'Special Collections', 'Church / Cult', 'Projects', 'Ordination', 'Loan given out', 'Loan paid back',
  'Seminary Fund', 'Electricity', 'Water', 'Telephone', 'Parish Allowance for Priests', 'Confirmation', 'Others'
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const currentYear = () => new Date().getFullYear();

// Q1 January to March, Q2 April to June, Q3 July to September, Q4 October to December
export const quarterMonths = (year: number, q: number) =>
[0, 1, 2].map((i) => ({ name: MONTHS[(q - 1) * 3 + i], year }));

export const quarterTitle = (year: number, q: number) => {
  const m = quarterMonths(year, q);
  return `${m[0].name} to ${m[2].name} ${year}`;
};

// A quarter opens in its first month and stays open afterwards
export const quarterOpen = (year: number, q: number, now = new Date()) =>
year < now.getFullYear() ? true : year > now.getFullYear() ? false : now.getMonth() >= (q - 1) * 3;

export const quarterOpensOn = (year: number, q: number) => `${quarterMonths(year, q)[0].name} ${year}`;

export const STATUS_LABEL: Record<string, string> = { NONE: 'Not started', DRAFT: 'Draft', SUBMITTED: 'Submitted' };

export const num = (v: unknown) => {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return isNaN(n) ? 0 : n;
};

export const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

export interface FinanceData {
  income: Record<string, string[]>;
  expenditure: Record<string, string[]>;
  balances: Record<string, string>;
  meta: Record<string, string>;
}

export const emptyFinance = (): FinanceData => ({ income: {}, expenditure: {}, balances: {}, meta: {} });

export const sectionTotal = (section?: Record<string, string[]>) =>
Object.values(section ?? {}).reduce((a, row) => a + row.reduce((s, v) => s + num(v), 0), 0);

// Parish Levy = 25% of these income lines, worked out for each month
export const LEVY_RATE = 0.25;
export const LEVY_ITEM = 'Parish Levy';
export const LEVY_SOURCES = [
  'Church Support', 'Easter / Christmas Collection', 'Offertory', 'Baptism',
  'Marriage / Burials', 'First Holy Communion', 'Gifts (Local)'
];

export const levyFor = (income: Record<string, string[]> | undefined, month: number) =>
Math.round(LEVY_SOURCES.reduce((a, it) => a + num(income?.[it]?.[month]), 0) * LEVY_RATE * 100) / 100;

// Returns the data with the Parish Levy row filled in
export const applyLevy = (d: FinanceData): FinanceData => ({
  ...d,
  expenditure: {
    ...d.expenditure,
    [LEVY_ITEM]: [0, 1, 2].map((i) => {const v = levyFor(d.income, i);return v ? String(v) : '';})
  }
});

export interface Closing { bank: number; cash: number; total: number; entered: boolean }

export const previousQuarter = (year: number, q: number) =>
q === 1 ? { year: year - 1, quarter: 4 } : { year, quarter: q - 1 };

// The balance a quarter ended with, or null when nothing was recorded
export const closingBalance = (raw: Partial<FinanceData> | undefined | null): Closing | null => {
  if (!raw) return null;
  const d = applyLevy({ ...emptyFinance(), ...raw } as FinanceData);
  const b = d.balances;

  if (b.end_bank || b.end_cash) {
    const bank = num(b.end_bank), cash = num(b.end_cash);
    return { bank, cash, total: bank + cash, entered: true };
  }
  const hasAnything = Object.keys(raw.income ?? {}).length || Object.keys(raw.expenditure ?? {}).length || b.begin_bank || b.begin_cash;
  if (!hasAnything) return null;
  const total = num(b.begin_bank) + num(b.begin_cash) + sectionTotal(d.income) - sectionTotal(d.expenditure);
  return { bank: 0, cash: 0, total, entered: false };
};