
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftIcon, PrinterIcon } from 'lucide-react';

import { fetchFinanceYear, fetchInstitutions } from '../api';
import { useRecords } from '../contexts/RecordsContext';
import { useUI } from '../contexts/UIContext';
import type { Person } from '../types/records';

import {
  STATUS_LABEL,
  currentYear,
  fmt,
  quarterTitle,
  sectionTotal,
  applyLevy,
} from '../utils/finance';

import { inputClass, secondaryButton } from '../utils/styles';
import { KINDS } from './Institutions';

type Kind = 'sacraments' | 'finance' | 'institutions';

const INFANT_AGE = 4;

const ageAt = (dob: string, on: string): number | null => {
  if (!dob || !on) return null;

  const birthDate = new Date(dob);
  const eventDate = new Date(on);

  if (
    Number.isNaN(birthDate.getTime()) ||
    Number.isNaN(eventDate.getTime())
  ) {
    return null;
  }

  let age = eventDate.getFullYear() - birthDate.getFullYear();

  if (
    eventDate.getMonth() < birthDate.getMonth() ||
    (
      eventDate.getMonth() === birthDate.getMonth() &&
      eventDate.getDate() < birthDate.getDate()
    )
  ) {
    age--;
  }

  return age;
};

const isInfant = (person: Person | undefined, date: string): boolean => {
  if (!person) return false;

  if (person.registeredAs) {
    return person.registeredAs === 'infant';
  }

  const age = ageAt(person.dob, date);

  return age !== null && age < INFANT_AGE;
};

function ReportTable({
  head,
  rows,
}: {
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-cream text-left text-[10px] tracking-wider text-muted">
            {head.map((heading) => (
              <th key={heading} className="px-3 py-2">
                {heading.toUpperCase()}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-line">
          {rows.map((row, index) => (
            <tr
              key={index}
              className={
                index === rows.length - 1 && rows.length > 1
                  ? 'bg-cream font-semibold text-forest'
                  : ''
              }
            >
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-3 py-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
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

  // Staff can view finance reports only for their own parish.
  const ownOnly = kind === 'finance' && isStaff;

  const effective = ownOnly
    ? String(myParishId ?? '')
    : scope;

  const chosen = useMemo(
    () =>
      parishes.filter(
        (parish) =>
          effective === 'all' || String(parish.id) === effective
      ),
    [parishes, effective]
  );

  // Load finance and institution data when required.
  useEffect(() => {
    let active = true;

    setError('');

    if (kind === 'finance') {
      setFinance([]);

      fetchFinanceYear(
        year,
        effective === 'all' ? undefined : effective
      )
        .then((result) => {
          if (active) {
            setFinance(result);
          }
        })
        .catch(() => {
          if (active) {
            setError('Could not load finance data. Please try again.');
          }
        });
    }

    if (kind === 'institutions') {
      setInstitutions([]);

      fetchInstitutions()
        .then((result) => {
          if (active) {
            setInstitutions(result);
          }
        })
        .catch(() => {
          if (active) {
            setError('Could not load institutions. Please try again.');
          }
        });
    }

    return () => {
      active = false;
    };
  }, [kind, year, effective]);

  // SACRAMENT REPORT
  const sacHead = [
    'Parish',
    'Infant baptisms',
    'Adult baptisms',
    'Converts',
    'First Holy Communion',
    'Confirmations',
    'Marriages',
  ];

  const sacRows = useMemo(() => {
    const byId = new Map(
      people.map((person) => [person.id, person])
    );

    const converts = new Set(
      records
        .filter((record) => record.type === 'conversion')
        .map((record) => record.personId)
    );

    const inYear = (date: string) =>
      date?.startsWith(String(year)) ?? false;

    const rows: (string | number)[][] = chosen.map((parish) => {
      const mine = records.filter(
        (record) =>
          String(record.parishId) === String(parish.id) &&
          inYear(record.date)
      );

      const baptisms = mine.filter(
        (record) =>
          record.type === 'baptism' &&
          !converts.has(record.personId)
      );

      const infants = baptisms.filter((record) =>
        isInfant(byId.get(record.personId), record.date)
      ).length;

      return [
        parish.name,
        infants,
        baptisms.length - infants,
        mine.filter((record) => record.type === 'conversion').length,
        mine.filter((record) => record.type === 'communion').length,
        mine.filter((record) => record.type === 'confirmation').length,
        mine.filter((record) => record.type === 'matrimony').length,
      ];
    });

    const totals = sacHead.slice(1).map((_, index) =>
      rows.reduce(
        (total, row) => total + Number(row[index + 1] ?? 0),
        0
      )
    );

    return [...rows, ['TOTAL', ...totals]];
  }, [chosen, records, people, year]);

  // FINANCE REPORT
  const finHead = [
    'Parish',
    'Quarter',
    'Income',
    'Expenditure',
    'Balance',
    'Status',
  ];

  const finRows = useMemo(() => {
    let totalIncome = 0;
    let totalExpenditure = 0;

    const rows: (string | number)[][] = [];

    chosen.forEach((parish) => {
      [1, 2, 3, 4].forEach((quarter) => {
        const report = finance.find(
          (item) =>
            String(item.parish) === String(parish.id) &&
            Number(item.quarter) === quarter
        );

        // Apply the same levy calculation used by the Finance page.
        const data = report?.data
          ? applyLevy(report.data)
          : null;

        const income = data
          ? sectionTotal(data.income)
          : 0;

        const expenditure = data
          ? sectionTotal(data.expenditure)
          : 0;

        const balance = income - expenditure;

        totalIncome += income;
        totalExpenditure += expenditure;

        const status =
          report?.status
            ? STATUS_LABEL[
                report.status as keyof typeof STATUS_LABEL
              ] ?? report.status
            : 'Not started';

        rows.push([
          parish.name,
          `Q${quarter} · ${quarterTitle(year, quarter)}`,
          fmt(income),
          fmt(expenditure),
          fmt(balance),
          status,
        ]);
      });
    });

    return [
      ...rows,
      [
        'TOTAL',
        `Year ${year}`,
        fmt(totalIncome),
        fmt(totalExpenditure),
        fmt(totalIncome - totalExpenditure),
        '',
      ],
    ];
  }, [chosen, finance, year]);

  // INSTITUTION REPORT
  const instHead = [
    'Type',
    'Institutions',
    'Capacity',
  ];

  const instRows = useMemo(() => {
    const list = institutions.filter(
      (institution) =>
        effective === 'all' ||
        String(institution.parish) === effective
    );

    const rows = Object.entries(KINDS).map(([key, label]) => {
      const matching = list.filter(
        (institution) => institution.kind === key
      );

      return [
        label,
        matching.length,
        matching.reduce(
          (total, institution) =>
            total + Number(institution.capacity || 0),
          0
        ),
      ];
    });

    return [
      ...rows,
      [
        'TOTAL',
        list.length,
        list.reduce(
          (total, institution) =>
            total + Number(institution.capacity || 0),
          0
        ),
      ],
    ];
  }, [institutions, effective]);

  const head =
    kind === 'sacraments'
      ? sacHead
      : kind === 'finance'
        ? finHead
        : instHead;

  const rows =
    kind === 'sacraments'
      ? sacRows
      : kind === 'finance'
        ? finRows
        : instRows;

  const tab = (active: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
      active
        ? 'bg-forest text-white'
        : 'text-forest hover:bg-cream'
    }`;

  const scopeName =
    effective === 'all'
      ? 'All parishes'
      : parishes.find(
          (parish) => String(parish.id) === effective
        )?.name ?? 'Selected parish';

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className={`${secondaryButton} px-3 py-1.5 text-xs`}
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Home
          </button>

          <h1 className="text-2xl font-semibold text-forest">
            Reports
          </h1>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className={`${secondaryButton} px-3 py-2 text-xs`}
        >
          <PrinterIcon className="h-3.5 w-3.5" />
          Print
        </button>
      </div>

      {/* REPORT TABS */}
      <div className="flex w-fit gap-1 rounded-xl border border-line p-1 print:hidden">
        <button
          type="button"
          className={tab(kind === 'sacraments')}
          onClick={() => setKind('sacraments')}
        >
          Sacraments
        </button>

        <button
          type="button"
          className={tab(kind === 'finance')}
          onClick={() => setKind('finance')}
        >
          Finance
        </button>

        <button
          type="button"
          className={tab(kind === 'institutions')}
          onClick={() => setKind('institutions')}
        >
          Institutions
        </button>
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="text-xs font-semibold text-muted">
          PARISH

          <select
            value={effective}
            disabled={ownOnly}
            onChange={(event) => setScope(event.target.value)}
            className={`${inputClass} mt-1 w-auto font-normal`}
          >
            {!ownOnly && (
              <option value="all">All parishes</option>
            )}

            {parishes.map((parish) => (
              <option
                key={parish.id}
                value={String(parish.id)}
              >
                {parish.name}
              </option>
            ))}
          </select>
        </label>

        {kind !== 'institutions' && (
          <label className="text-xs font-semibold text-muted">
            YEAR

            <select
              value={year}
              onChange={(event) =>
                setYear(Number(event.target.value))
              }
              className={`${inputClass} mt-1 w-auto font-normal`}
            >
              {[base - 2, base - 1, base, base + 1].map(
                (selectedYear) => (
                  <option
                    key={selectedYear}
                    value={selectedYear}
                  >
                    {selectedYear}
                  </option>
                )
              )}
            </select>
          </label>
        )}
      </div>

      {ownOnly && (
        <p className="text-xs text-muted print:hidden">
          Finance reports show your own parish only.
        </p>
      )}

      {/* ERROR */}
      {error && (
        <p
          className="rounded-xl bg-amber-soft px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}

      {/* PRINT HEADING */}
      <div className="hidden text-center print:block">
        <p className="text-xs font-semibold tracking-[0.15em]">
          ARCHDIOCESE OF TORORO
        </p>

        <p className="text-lg font-semibold capitalize">
          {kind} report · {scopeName}
          {kind !== 'institutions' ? ` · ${year}` : ''}
        </p>
      </div>

      {/* REPORT TABLE */}
      <ReportTable head={head} rows={rows} />
    </div>
  );
}
