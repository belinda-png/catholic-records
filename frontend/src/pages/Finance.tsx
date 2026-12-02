
import React, { useEffect, useState } from 'react';
import {
  ArrowLeftIcon,
  Loader2Icon,
  PrinterIcon,
} from 'lucide-react';

import {
  fetchFinanceQuarter,
  fetchFinanceYear,
  saveFinanceQuarter,
} from '../api';

import { useRecords } from '../contexts/RecordsContext';
import { useUI } from '../contexts/UIContext';

import {
  EXPENDITURE_ITEMS,
  FinanceData,
  INCOME_ITEMS,
  STATUS_LABEL,
  currentYear,
  emptyFinance,
  fmt,
  num,
  quarterMonths,
  quarterTitle,
  sectionTotal,
  applyLevy,
} from '../utils/finance';

import { parishName } from '../utils/sacraments';
import {
  inputClass,
  primaryButton,
  secondaryButton,
} from '../utils/styles';

type Section = 'income' | 'expenditure';

type Action = 'save' | 'submit' | 'reopen';

const badge = (s: string) =>
  `rounded-full px-2.5 py-0.5 text-xs font-semibold ${
    s === 'SUBMITTED'
      ? 'bg-sage text-sage-ink'
      : s === 'DRAFT'
        ? 'bg-amber-soft text-amber-ink'
        : 'bg-cream text-muted'
  }`;

function QuarterForm({
  parishId,
  year,
  quarter,
  onBack,
}: {
  parishId: string;
  year: number;
  quarter: number;
  onBack: () => void;
}) {
  const months = quarterMonths(year, quarter);

  const [data, setData] = useState<FinanceData>(emptyFinance());
  const [status, setStatus] = useState('NONE');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const calc = applyLevy(data);
  const readOnly = status === 'SUBMITTED';

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    fetchFinanceQuarter(parishId, year, quarter)
      .then((r) => {
        if (!active) return;

        setData({
          ...emptyFinance(),
          ...(r.data ?? {}),
        });

        setStatus(r.status ?? 'NONE');
      })
      .catch(() => {
        if (active) {
          setError('Could not load this quarter.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [parishId, year, quarter]);

  const cell = (s: Section, item: string, i: number) =>
    data[s]?.[item]?.[i] ?? '';

  const setCell = (
    s: Section,
    item: string,
    i: number,
    v: string
  ) => {
    setData((d) => {
      const row = [...(d[s]?.[item] ?? ['', '', ''])];
      row[i] = v;

      return {
        ...d,
        [s]: {
          ...d[s],
          [item]: row,
        },
      };
    });
  };

  const setBal = (k: string, v: string) =>
    setData((d) => ({
      ...d,
      balances: {
        ...d.balances,
        [k]: v,
      },
    }));

  const setMeta = (k: string, v: string) =>
    setData((d) => ({
      ...d,
      meta: {
        ...d.meta,
        [k]: v,
      },
    }));

  const incomeTotal = sectionTotal(data.income);
  const expenditureTotal = sectionTotal(data.expenditure);

  const beginTotal =
    num(data.balances.begin_bank) +
    num(data.balances.begin_cash);

  const afterIncome = beginTotal + incomeTotal;
  const expectedEnd = afterIncome - expenditureTotal;

  const endTotal =
    num(data.balances.end_bank) +
    num(data.balances.end_cash);

  const endEntered =
    data.balances.end_bank || data.balances.end_cash;

  const mismatch =
    !!endEntered &&
    Math.abs(endTotal - expectedEnd) > 0.005;

  const act = async (action: Action) => {
    if (
      action === 'submit' &&
      !window.confirm(
        'Submit this return? It will be locked until you reopen it.'
      )
    ) {
      return;
    }

    setBusy(action);
    setMsg('');
    setError('');

    try {
      const r = await saveFinanceQuarter(
        parishId,
        year,
        quarter,
        applyLevy(data),
        action
      );

      setStatus(r.status);

      setMsg(
        action === 'submit'
          ? 'Submitted successfully.'
          : action === 'reopen'
            ? 'Reopened. You can edit it again.'
            : 'Draft saved successfully.'
      );
    } catch (e) {
      const m =
        e instanceof Error
          ? e.message.match(/\{.*\}/)
          : null;

      let text = 'Could not save. Please try again.';

      if (m) {
        try {
          text = JSON.parse(m[0]).error || text;
        } catch {
          // Ignore invalid JSON
        }
      }

      setError(text);
    } finally {
      setBusy('');
    }
  };

  const table = (
    title: string,
    s: Section,
    items: string[]
  ) => (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th
              colSpan={5}
              className="bg-cream px-3 py-3 text-center text-sm font-bold tracking-[0.25em] text-forest"
            >
              {title}
            </th>
          </tr>

          <tr className="text-left text-[10px] tracking-wider text-muted">
            <th className="px-3 py-2">ITEM</th>

            {months.map((m) => (
              <th
                key={m.name}
                className="px-2 py-2 text-right"
              >
                {m.name.toUpperCase()}
              </th>
            ))}

            <th className="px-2 py-2 text-right">
              TOTAL
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-line">
          {items.map((it) => (
            <tr key={it}>
              <td className="px-3 py-1.5 text-ink">
                {it}
              </td>

              {[0, 1, 2].map((i) => (
                <td key={i} className="px-1 py-1">
                  <input
                    inputMode="decimal"
                    disabled={readOnly || !!busy}
                    value={cell(s, it, i)}
                    onChange={(e) =>
                      setCell(s, it, i, e.target.value)
                    }
                    className="w-24 rounded-md border border-line bg-paper px-2 py-1 text-right text-sm outline-none focus:border-forest-500 disabled:bg-cream print:border-0"
                  />
                </td>
              ))}

              <td className="px-2 py-1.5 text-right font-medium text-forest">
                {fmt(
                  [0, 1, 2].reduce(
                    (a, i) => a + num(cell(s, it, i)),
                    0
                  )
                )}
              </td>
            </tr>
          ))}

          <tr className="bg-cream font-semibold text-forest">
            <td className="px-3 py-2">TOTAL</td>

            {[0, 1, 2].map((i) => (
              <td
                key={i}
                className="px-2 py-2 text-right"
              >
                {fmt(
                  items.reduce(
                    (a, it) => a + num(cell(s, it, i)),
                    0
                  )
                )}
              </td>
            ))}

            <td className="px-2 py-2 text-right">
              {fmt(
                s === 'income'
                  ? incomeTotal
                  : expenditureTotal
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  const money = (label: string, key: string) => (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="text-ink">{label}</span>

      <input
        inputMode="decimal"
        disabled={readOnly || !!busy}
        value={data.balances[key] ?? ''}
        onChange={(e) => setBal(key, e.target.value)}
        className="w-36 rounded-md border border-line bg-paper px-2 py-1 text-right outline-none focus:border-forest-500 disabled:bg-cream print:border-0"
      />
    </label>
  );

  const line = (
    label: string,
    value: number,
    strong = false
  ) => (
    <div
      className={`flex items-center justify-between text-sm ${
        strong
          ? 'font-semibold text-forest'
          : 'text-ink'
      }`}
    >
      <span>{label}</span>
      <span>{fmt(value)}</span>
    </div>
  );

  if (loading) {
    return (
      <p className="text-sm text-muted">
        Loading…
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={onBack}
          className={`${secondaryButton} px-3 py-1.5 text-xs`}
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Quarters
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className={badge(status)}>
            {STATUS_LABEL[status] ?? status}
          </span>

          <button
            type="button"
            onClick={() => window.print()}
            className={`${secondaryButton} px-3 py-1.5 text-xs`}
          >
            <PrinterIcon className="h-3.5 w-3.5" />
            Print
          </button>

          {readOnly ? (
            <button
              type="button"
              onClick={() => act('reopen')}
              disabled={!!busy}
              className={`${secondaryButton} px-3 py-1.5 text-xs`}
            >
              {busy === 'reopen' ? 'Reopening…' : 'Reopen'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => act('save')}
                disabled={!!busy}
                className={`${secondaryButton} px-3 py-1.5 text-xs`}
              >
                {busy === 'save' ? 'Saving…' : 'Save draft'}
              </button>

              <button
                type="button"
                onClick={() => act('submit')}
                disabled={!!busy}
                className={primaryButton}
              >
                {busy === 'submit' && (
                  <Loader2Icon className="h-4 w-4 animate-spin" />
                )}
                Submit
              </button>
            </>
          )}
        </div>
      </div>

      <div className="text-center">
        <p className="text-xs font-semibold tracking-[0.15em] text-muted">
          ARCHDIOCESE OF TORORO
        </p>

        <h2 className="text-xl font-semibold text-forest">
          Financial returns for {quarterTitle(year, quarter)}
        </h2>

        <p className="text-sm text-muted">
          Parish: {parishName(parishId)}
        </p>
      </div>

      {error && (
        <p
          className="rounded-xl bg-amber-soft px-4 py-3 text-sm text-danger print:hidden"
          role="alert"
        >
          {error}
        </p>
      )}

      {msg && (
        <p
          className="rounded-xl bg-sage px-4 py-3 text-sm font-medium text-sage-ink print:hidden"
          role="status"
        >
          {msg}
        </p>
      )}

      {table('INCOME', 'income', INCOME_ITEMS)}
      {table('EXPENDITURE', 'expenditure', EXPENDITURE_ITEMS)}

      <div className="grid gap-6 rounded-xl border border-line bg-paper p-4 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-forest">
            Beginning balance on 1st {months[0].name} {year}
          </p>

          {money('Bank balance', 'begin_bank')}
          {money('Cash balance', 'begin_cash')}
          {line('Total', beginTotal, true)}

          <div className="border-t border-line pt-2" />

          {line('Add income for the period', incomeTotal)}
          {line('Total', afterIncome, true)}
          {line('Less expenditure for the period', expenditureTotal)}
          {line('Balance expected', expectedEnd, true)}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-forest">
            Ending balance at end of {months[2].name} {year}
          </p>

          {money('Bank balance', 'end_bank')}
          {money('Cash balance', 'end_cash')}
          {line('Total', endTotal, true)}

          {mismatch && (
            <p className="rounded-lg bg-amber-soft px-3 py-2 text-xs text-amber-ink">
              The ending balance differs from the expected
              balance by {fmt(endTotal - expectedEnd)}.
              Check the figures.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ['prepared_by', 'Prepared and presented by'],
            ['bank', 'Bank'],
            ['account_name', 'A/c name'],
            ['account_no', 'A/c no'],
          ] as const
        ).map(([k, label]) => (
          <label
            key={k}
            className="block text-xs font-semibold text-muted"
          >
            {label.toUpperCase()}

            <input
              disabled={readOnly || !!busy}
              value={data.meta[k] ?? ''}
              onChange={(e) => setMeta(k, e.target.value)}
              className={`${inputClass} mt-1 font-normal disabled:bg-cream`}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export function Finance({
  onBack,
}: {
  onBack: () => void;
}) {
  const {
    isStaff,
    myParishId,
    selectedParishId,
    setSelectedParishId,
  } = useUI();

  const { parishes } = useRecords();

  const parishId = isStaff
    ? myParishId
    : selectedParishId;

  const [year, setYear] = useState(currentYear());
  const [quarter, setQuarter] = useState<number | null>(null);

  const [statuses, setStatuses] = useState<
    Record<number, string>
  >({});

  const hasParish =
    !!parishId && parishId !== 'all';

  const base = currentYear();

  useEffect(() => {
    if (!hasParish || quarter !== null) return;

    let active = true;

    fetchFinanceYear(year, parishId as string)
      .then((rows) => {
        if (!active) return;

        setStatuses(
          Object.fromEntries(
            rows.map((r: any) => [
              r.quarter,
              r.status,
            ])
          )
        );
      })
      .catch(() => {
        if (active) {
          setStatuses({});
        }
      });

    return () => {
      active = false;
    };
  }, [hasParish, parishId, year, quarter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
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
            Finance
          </h1>
        </div>

        <div className="flex gap-2">
          {!isStaff && (
            <select
              value={selectedParishId}
              onChange={(e) => {
                setSelectedParishId(e.target.value);
                setQuarter(null);
              }}
              className={`${inputClass} w-auto py-2`}
            >
              <option value="all">
                Select parish…
              </option>

              {parishes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={year}
            onChange={(e) => {
              setYear(Number(e.target.value));
              setQuarter(null);
            }}
            className={`${inputClass} w-auto py-2`}
          >
            {[base - 2, base - 1, base, base + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!hasParish ? (
        <p className="rounded-xl bg-cream px-4 py-6 text-center text-sm text-muted">
          Select a parish above to open its finance returns.
        </p>
      ) : quarter === null ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((q) => {
            const st = statuses[q] ?? 'NONE';

            return (
              <button
                key={q}
                type="button"
                onClick={() => setQuarter(q)}
                className="rounded-2xl border border-line bg-paper p-6 text-left transition hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <p className="text-3xl font-bold text-forest">
                    Q{q}
                  </p>

                  <span className={badge(st)}>
                    {STATUS_LABEL[st] ?? st}
                  </span>
                </div>

                <p className="mt-1 text-sm font-medium text-ink">
                  {quarterTitle(year, q)}
                </p>

                <p className="mt-2 text-xs text-muted">
                  {quarterMonths(year, q)
                    .map((m) => m.name)
                    .join(' · ')}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <QuarterForm
          parishId={parishId as string}
          year={year}
          quarter={quarter}
          onBack={() => setQuarter(null)}
        />
      )}
    </div>
  );
}
