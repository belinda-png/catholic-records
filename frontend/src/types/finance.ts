export type Quarter = 1 | 2 | 3 | 4;

/** Amounts per line item, one entry per month of the quarter. */
export type LedgerValues = Record<string, number[]>;

export interface QuarterInfo {
  quarter: Quarter;
  name: string;
  range: string;
  months: string[];
  startMonth: number;
}

export interface FinancialReturn {
  parishId: string;
  year: number;
  quarter: Quarter;
  income: LedgerValues;
  expenditure: LedgerValues;
  openingBank: number;
  openingCash: number;
  closingBank: number;
  closingCash: number;
  preparedBy: string;
  bankName: string;
  accountName: string;
  accountNo: string;
  status: 'draft' | 'submitted';
  updatedOn: string;
}
