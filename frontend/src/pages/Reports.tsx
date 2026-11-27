import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftIcon, PrinterIcon } from 'lucide-react';
import { fetchFinanceYear, fetchInstitutions } from '../api';
import { useRecords } from '../contexts/RecordsContext';
import { useUI } from '../contexts/UIContext';
import { Person } from '../types/records';
import { STATUS_LABEL, currentYear, fmt, quarterTitle, sectionTotal } from '../utils/finance';
import { inputClass, secondaryButton } from '../utils/styles';
import { KINDS } from './Institutions';

type Kind = 'sacraments' | 'finance' | 'institutions';
const INFANT_AGE = 4;

const ageAt = (dob: string, on: string) => {
  if (!dob || !on) return null;
  const b = new Date(dob), d = new Date(on);
  let a = d.getFullYear() - b.getFullYear();
  if (d.getMonth() < b.getMonth() || d.getMonth() === b.getMonth() && d.getDate() < b.getDate()) a--;
  return a;
};
const isInfant = (p: Person | undefined, date: string) => {
  if (!p) return false;
  if (p.registeredAs) return p.registeredAs === 'infant';
  const a = ageAt(p.dob, date);
  return a !== null && a < INFANT_AGE;
};

function ReportTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead><tr className="bg-cream text-left text-[10px] tracking-wider text-muted">
          {head.map((h) => <th key={h} className="px-3 py-2">{h.toUpperCase()}</th>)}
        </tr></thead>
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
  const { records, people, parishes } = useRecords();
  const { isStaff, myParishId } = useUI();
  const [kind, setKind] = useState<Kind>('sacraments');
  const [scope, setScope] = useState('all');
  const [year, setYear] = useState(currentYear());
  const [finance, setFinance] = useState<any[]>([]);
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [error, setError] = useState('');
  const base = currentYear();

  // Staff can see sacraments and institutions for all parishes, but finance only for their own
  const ownOnly = kind === 'finance' && isStaff;
  const effective = ownOnly ? (myParishId as string) : scope;
  const chosen = useMemo(() => parishes.filter((p) => effective === 'all' || p.id === effective), [parishes, effective]);

  useEffect(() => {
    setError('');
    if (kind === 'finance') {
      fetchFinanceYear(year, effective === 'all' ? undefined : effective).then(setFinance).catch(() => setError('Could not load finance data.'));
    }
    if (kind === 'institutions') {
      fetchInstitutions().then(setInstitutions).catch(() => setError('Could not load institutions.'));
    }
  }, [kind, year, effective]);

  const sacHead = ['Parish', 'Infant baptisms', 'Adult baptisms', 'Converts', 'First Holy Communion', 'Confirmations', 'Marriages'];
  const sacRows = useMemo(() => {
    const byId = new Map(people.map((p) => [p.id, p]));
    const converts = new Set(records.filter((r) => r.type === 'conversion').map((r) => r.personId));
    const inYear = (d: string) => d.startsWith(String(year));
    const rows = chosen.map((p) => {
      const mine = records.filter((r) => r.parishId === p.id && inYear(r.date));
      const bap = mine.filter((r) => r.type === 'baptism' && !converts.has(r.personId));
      const infants = bap.filter((r) => isInfant(byId.get(r.personId), r.date)).length;
      return [p.name, infants, bap.length - infants,
      mine.filter((r) => r.type === 'conversion').length,
      mine.filter((r) => r.type === 'communion').length,
      mine.filter((r) => r.type === 'confirmation').length,
      mine.filter((r) => r.type === 'matrimony').length];
    });
    const totals = sacHead.slice(1).map((_, i) => rows.reduce((a, r) => a + Number(r[i + 1]), 0));
    return [...rows, ['TOTAL', ...totals]];
  }, [chosen, records, people, year]);

  const finHead = ['Parish', 'Quarter', 'Income', 'Expenditure', 'Balance', 'Status'];
  const finRows = useMemo(() => {
    let inc = 0, exp = 0;
    const rows: (string | number)[][] = [];
    chosen.forEach((p) => {
      [1, 2, 3, 4].forEach((q) => {
        const r = finance.find((f) => String(f.parish) === p.id && f.quarter === q);
        const i = r ? sectionTotal(r.data?.income) : 0;
        const e = r ? sectionTotal(r.data?.expenditure) : 0;
        inc += i; exp += e;
        rows.push([p.name, `Q${q} · ${quarterTitle(year, q)}`, fmt(i), fmt(e), fmt(i - e), STATUS_LABEL[r?.status ?? 'NONE']]);
      });
    });
    return [...rows, ['TOTAL', `Year ${year}`, fmt(inc), fmt(exp), fmt(inc - exp), '']];
  }, [chosen, finance, year]);

  const instHead = ['Type', 'Institutions', 'Capacity'];
  const instRows = useMemo(() => {
    const list = institutions.filter((i) => effective === 'all' || String(i.parish) === effective);
    const rows = Object.entries(KINDS).map(([k, label]) => {
      const of = list.filter((i) => i.kind === k);
      return [label, of.length, of.reduce((a, i) => a + (i.capacity || 0), 0)];
    });
    return [...rows, ['TOTAL', list.length, list.reduce((a, i) => a + (i.capacity || 0), 0)]];
  }, [institutions, effective]);

  const head = kind === 'sacraments' ? sacHead : kind === 'finance' ? finHead : instHead;
  const rows = kind === 'sacraments' ? sacRows : kind === 'finance' ? finRows : instRows;
  const tab = (a: boolean) => `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${a ? 'bg-forest text-white' : 'text-forest hover:bg-cream'}`;
  const scopeName = effective === 'all' ? 'All parishes' : parishes.find((p) => p.id === effective)?.name;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className={`${secondaryButton} px-3 py-1.5 text-xs`}><ArrowLeftIcon className="h-3.5 w-3.5" /> Home</button>
          <h1 className="text-2xl font-semibold text-forest">Reports</h1>
        </div>
        <button type="button" onClick={() => window.print()} className={`${secondaryButton} px-3 py-2 text-xs`}><PrinterIcon className="h-3.5 w-3.5" /> Print</button>
      </div>

      <div className="flex w-fit gap-1 rounded-xl border border-line p-1 print:hidden">
        <button type="button" className={tab(kind === 'sacraments')} onClick={() => setKind('sacraments')}>Sacraments</button>
        <button type="button" className={tab(kind === 'finance')} onClick={() => setKind('finance')}>Finance</button>
        <button type="button" className={tab(kind === 'institutions')} onClick={() => setKind('institutions')}>Institutions</button>
      </div>

      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="text-xs font-semibold text-muted">PARISH
          <select value={effective} disabled={ownOnly} onChange={(e) => setScope(e.target.value)} className={`${inputClass} mt-1 w-auto font-normal`}>
            {!ownOnly && <option value="all">All parishes</option>}
            {parishes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        {kind !== 'institutions' &&
        <label className="text-xs font-semibold text-muted">YEAR
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={`${inputClass} mt-1 w-auto font-normal`}>
              {[base - 2, base - 1, base, base + 1].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>}
      </div>

      {ownOnly && <p className="text-xs text-muted print:hidden">Finance reports show your own parish only.</p>}
      {error && <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

      <div className="hidden text-center print:block">
        <p className="text-xs font-semibold tracking-[0.15em]">ARCHDIOCESE OF TORORO</p>
        <p className="text-lg font-semibold capitalize">{kind} report · {scopeName}{kind !== 'institutions' ? ` · ${year}` : ''}</p>
      </div>

      <ReportTable head={head} rows={rows} />
    </div>);
}