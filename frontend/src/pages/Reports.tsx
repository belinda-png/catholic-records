import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftIcon, DownloadIcon } from 'lucide-react';
import { fetchFinanceYear } from '../api';
import { useRecords } from '../contexts/RecordsContext';
import { useUI } from '../contexts/UIContext';
import { sacraments } from '../data/sacraments';
import { currentFinancialYear, financialYearLabel, fmt, quarterTitle, sectionTotal } from '../utils/finance';
import { inputClass, secondaryButton } from '../utils/styles';

const downloadCsv = (name: string, head: string[], rows: (string | number)[][]) => {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [head, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = name;
  a.click();
};

function ReportTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-cream text-left text-[10px] tracking-wider text-muted">
            {head.map((h) => <th key={h} className="px-3 py-2">{h.toUpperCase()}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, i) =>
          <tr key={i} className={i === rows.length - 1 && rows.length > 1 ? 'bg-cream font-semibold text-forest' : ''}>
              {r.map((c, j) => <td key={j} className="px-3 py-2">{c}</td>)}
            </tr>
          )}
        </tbody>
      </table>
    </div>);
}

export function Reports({ onBack }: { onBack: () => void }) {
  const { records, parishes } = useRecords();
  const { isStaff, myParishId } = useUI();
  const base = currentFinancialYear();
  const [kind, setKind] = useState<'sacraments' | 'finance'>('sacraments');
  const [scope, setScope] = useState('all');
  const [from, setFrom] = useState(`${base}-07-01`);
  const [to, setTo] = useState(`${base + 1}-06-30`);
  const [year, setYear] = useState(base);
  const [quarter, setQuarter] = useState('all');
  const [finance, setFinance] = useState<any[]>([]);
  const [error, setError] = useState('');

  // Staff can see sacraments for every parish, but finance only for their own
  const effectiveScope = kind === 'finance' && isStaff ? (myParishId as string) : scope;

  useEffect(() => {
    if (kind !== 'finance') return;
    setError('');
    fetchFinanceYear(year, effectiveScope === 'all' ? undefined : effectiveScope).
    then(setFinance).
    catch(() => setError('Could not load finance reports.'));
  }, [kind, year, effectiveScope]);

  const chosen = useMemo(
    () => parishes.filter((p) => effectiveScope === 'all' || p.id === effectiveScope),
    [parishes, effectiveScope]
  );

  const sacHead = ['Parish', ...sacraments.map((s) => s.plural)];
  const sacRows = useMemo(() => {
    const rows = chosen.map((p) => [
    p.name,
    ...sacraments.map((s) => records.filter((r) => r.type === s.type && r.parishId === p.id && r.date >= from && r.date <= to).length)]
    );
    const totals = sacraments.map((_, i) => rows.reduce((a, r) => a + Number(r[i + 1]), 0));
    return [...rows, ['TOTAL', ...totals]];
  }, [chosen, records, from, to]);

  const finHead = ['Parish', 'Quarter', 'Income', 'Expenditure', 'Balance'];
  const finRows = useMemo(() => {
    const list = finance.filter((r) => quarter === 'all' || String(r.quarter) === quarter);
    const rows = list.map((r) => {
      const inc = sectionTotal(r.data?.income);
      const exp = sectionTotal(r.data?.expenditure);
      return [r.parish_name, `Q${r.quarter} · ${quarterTitle(r.year, r.quarter)}`, fmt(inc), fmt(exp), fmt(inc - exp)];
    });
    const inc = list.reduce((a, r) => a + sectionTotal(r.data?.income), 0);
    const exp = list.reduce((a, r) => a + sectionTotal(r.data?.expenditure), 0);
    return [...rows, ['TOTAL', '', fmt(inc), fmt(exp), fmt(inc - exp)]];
  }, [finance, quarter]);

  const head = kind === 'sacraments' ? sacHead : finHead;
  const rows = kind === 'sacraments' ? sacRows : finRows;
  const tab = (a: boolean) => `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${a ? 'bg-forest text-white' : 'text-forest hover:bg-cream'}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className={`${secondaryButton} px-3 py-1.5 text-xs`}>
          <ArrowLeftIcon className="h-3.5 w-3.5" /> Home
        </button>
        <h1 className="text-2xl font-semibold text-forest">Reports</h1>
      </div>

      <div className="flex w-fit gap-1 rounded-xl border border-line p-1">
        <button type="button" className={tab(kind === 'sacraments')} onClick={() => setKind('sacraments')}>Sacraments</button>
        <button type="button" className={tab(kind === 'finance')} onClick={() => setKind('finance')}>Finance</button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-semibold text-muted">PARISH
          <select value={effectiveScope} disabled={kind === 'finance' && isStaff} onChange={(e) => setScope(e.target.value)} className={`${inputClass} mt-1 w-auto font-normal`}>
            {!(kind === 'finance' && isStaff) && <option value="all">All parishes</option>}
            {parishes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>

        {kind === 'sacraments' ?
        <>
            <label className="text-xs font-semibold text-muted">FROM
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${inputClass} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold text-muted">TO
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${inputClass} mt-1 font-normal`} />
            </label>
          </> :
        <>
            <label className="text-xs font-semibold text-muted">FINANCIAL YEAR
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={`${inputClass} mt-1 w-auto font-normal`}>
                {[base - 2, base - 1, base, base + 1].map((y) => <option key={y} value={y}>{financialYearLabel(y)}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-muted">QUARTER
              <select value={quarter} onChange={(e) => setQuarter(e.target.value)} className={`${inputClass} mt-1 w-auto font-normal`}>
                <option value="all">All quarters</option>
                {[1, 2, 3, 4].map((q) => <option key={q} value={q}>Q{q}</option>)}
              </select>
            </label>
          </>}

        <button type="button" onClick={() => downloadCsv(`${kind}-report.csv`, head, rows)} className={`${secondaryButton} px-3 py-2 text-xs`}>
          <DownloadIcon className="h-3.5 w-3.5" /> Download CSV
        </button>
      </div>

      {kind === 'finance' && isStaff &&
      <p className="text-xs text-muted">Finance reports show your own parish only.</p>}
      {error && <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

      <ReportTable head={head} rows={rows} />
    </div>);
}