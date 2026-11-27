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

export const currentFinancialYear = () => {
  const d = new Date();
  return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
};

export const financialYearLabel = (year: number) => `${year}/${String(year + 1).slice(2)}`;

export const quarterMonths = (year: number, q: number) => {
  const start = [6, 9, 0, 3][q - 1];
  const y = q <= 2 ? year : year + 1;
  return [0, 1, 2].map((i) => ({ name: MONTHS[start + i], year: y }));
};

export const quarterTitle = (year: number, q: number) => {
  const m = quarterMonths(year, q);
  return `${m[0].name} to ${m[2].name} ${m[2].year}`;
};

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