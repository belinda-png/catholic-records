import { useMemo, useState } from 'react';
import { useFinance } from '../contexts/FinanceContext';
import { FinancialReturn, Quarter } from '../types/finance';
import { emptyReturn, summarizeReturn } from '../utils/finance';
import { todayISO } from '../utils/format';

type Section = 'income' | 'expenditure';
type TextField = 'preparedBy' | 'bankName' | 'accountName' | 'accountNo';
type AmountField = 'openingBank' | 'openingCash' | 'closingBank' | 'closingCash';

export function useFinancialReturn(parishId: string, year: number, quarter: Quarter) {
  const { getReturn, saveReturn } = useFinance();
  const existing = getReturn(parishId, year, quarter);
  const [draft, setDraft] = useState<FinancialReturn>(() => existing ?? emptyReturn(parishId, year, quarter));
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<string>();
  const locked = draft.status === 'submitted';

  const setCell = (section: Section, item: string, month: number, value: number) => {
    setDraft((d) => {
      const row = [...(d[section][item] ?? [0, 0, 0])];
      row[month] = value;
      return { ...d, [section]: { ...d[section], [item]: row } };
    });
    setDirty(true);
    setMessage(undefined);
  };

  const setAmount = (field: AmountField, value: number) => {
    setDraft((d) => ({ ...d, [field]: value }));
    setDirty(true);
  };

  const setText = (field: TextField, value: string) => {
    setDraft((d) => ({ ...d, [field]: value }));
    setDirty(true);
  };

  const save = (status: FinancialReturn['status']) => {
    const next = { ...draft, status, updatedOn: todayISO() };
    saveReturn(next);
    setDraft(next);
    setDirty(false);
    setMessage(status === 'submitted' ? 'Return submitted to the archdiocese.' : 'Draft saved.');
  };

  const reopen = () => {
    setDraft((d) => ({ ...d, status: 'draft' }));
    setMessage(undefined);
  };

  const summary = useMemo(() => summarizeReturn(draft), [draft]);

  return { draft, dirty, locked, message, summary, setCell, setAmount, setText, save, reopen };
}
