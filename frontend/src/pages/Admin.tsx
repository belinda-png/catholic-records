import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftIcon, ShieldCheckIcon } from 'lucide-react';
import {
  actOnSubscription, adminDeletePending, adminParishAction, adminStaffAction, createParish, deleteParish,
  fetchAdminControl, renameParish, resetParishCode
} from '../api';
import { useRecords } from '../contexts/RecordsContext';
import { apiMessage } from '../utils/errors';
import { inputClass, primaryButton, secondaryButton } from '../utils/styles';

type Tab = 'overview' | 'parishes' | 'payments' | 'staff' | 'signups';

const PILL: Record<string, string> = {
  PAID: 'bg-sage text-sage-ink', PENDING: 'bg-amber-soft text-amber-ink',
  REJECTED: 'bg-red-50 text-danger', UNPAID: 'bg-cream text-muted',
  ACTIVE: 'bg-sage text-sage-ink', INACTIVE: 'bg-red-50 text-danger'
};
const pill = (s: string) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL[s] ?? 'bg-cream text-muted'}`}>{s}</span>;
const date = (s?: string | null) => (s ? new Date(s).toLocaleDateString() : '—');
const link = 'text-xs font-medium text-forest underline hover:text-gold';

function Chips({ options, value, onChange }: { options: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, l]) =>
      <button key={v} type="button" onClick={() => onChange(v)}
      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${value === v ? 'bg-forest text-white' : 'bg-cream text-forest hover:bg-sage'}`}>{l}</button>
      )}
    </div>);
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-paper">
      <table className="w-full text-sm">
        <thead><tr className="bg-cream text-left text-[10px] tracking-wider text-muted">
          {head.map((h) => <th key={h} className="px-3 py-2.5">{h.toUpperCase()}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>);
}

export function Admin({ onBack }: { onBack: () => void }) {
  const { reload } = useRecords();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [parishFilter, setParishFilter] = useState('all');
  const [payFilter, setPayFilter] = useState('all');
  const [staffFilter, setStaffFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => fetchAdminControl().then(setData).catch((e) => setError(apiMessage(e, 'Could not load the control room.'))), []);
  useEffect(() => {load();}, [load]);

  const run = async (fn: () => Promise<unknown>, ok: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setError('');setNotice('');
    try {await fn();setNotice(ok);await load();await reload();} catch (e) {setError(apiMessage(e, 'Something went wrong. Please try again.'));}
  };

  const parishes: any[] = data?.parishes ?? [];
  const staff: any[] = data?.staff ?? [];
  const payments: any[] = data?.payments ?? [];
  const signups: any[] = data?.signups ?? [];

  const count = (s: string) => parishes.filter((p) => p.payment === s).length;
  const tiles: { label: string; value: number; go: () => void; tone?: string }[] = data ? [
  { label: 'Parishes', value: parishes.length, go: () => {setTab('parishes');setParishFilter('all');} },
  { label: 'Paid', value: count('PAID'), go: () => {setTab('parishes');setParishFilter('PAID');}, tone: 'text-sage-ink' },
  { label: 'Pending payment', value: count('PENDING'), go: () => {setTab('parishes');setParishFilter('PENDING');}, tone: 'text-amber-ink' },
  { label: 'Not paid', value: count('UNPAID'), go: () => {setTab('parishes');setParishFilter('UNPAID');} },
  { label: 'Rejected', value: count('REJECTED'), go: () => {setTab('payments');setPayFilter('REJECTED');}, tone: 'text-danger' },
  { label: 'Active staff', value: staff.filter((s) => s.is_active).length, go: () => {setTab('staff');setStaffFilter('active');}, tone: 'text-sage-ink' },
  { label: 'Inactive staff', value: staff.filter((s) => !s.is_active).length, go: () => {setTab('staff');setStaffFilter('inactive');}, tone: 'text-danger' },
  { label: 'Unfinished sign-ups', value: signups.length, go: () => setTab('signups') }] : [];

  const shownParishes = useMemo(() => parishes.filter((p) =>
  parishFilter === 'all' ? true : parishFilter === 'active' ? p.is_active : parishFilter === 'inactive' ? !p.is_active : p.payment === parishFilter), [parishes, parishFilter]);
  const shownPayments = useMemo(() => payments.filter((p) => payFilter === 'all' || p.status === payFilter), [payments, payFilter]);
  const shownStaff = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return staff.filter((s) =>
    (staffFilter === 'all' || (staffFilter === 'active') === s.is_active) &&
    words.every((w) => `${s.name} ${s.email} ${s.parish}`.toLowerCase().includes(w)));
  }, [staff, staffFilter, search]);

  const add = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {await createParish(name.trim(), '');setName('');}, 'Parish added. Its access code is in the table.');
  };

  const tabBtn = (t: Tab, label: string) =>
  <button key={t} type="button" onClick={() => setTab(t)}
  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${tab === t ? 'bg-forest text-white' : 'text-forest hover:bg-cream'}`}>{label}</button>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className={`${secondaryButton} px-3 py-1.5 text-xs`}><ArrowLeftIcon className="h-3.5 w-3.5" /> Home</button>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest text-white"><ShieldCheckIcon className="h-5 w-5" /></span>
        <div>
          <h1 className="text-2xl font-semibold text-forest">Control room</h1>
          <p className="text-xs text-muted">Parishes, payments and staff · {data?.year}</p>
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}
      {notice && <p className="rounded-xl bg-sage px-4 py-3 text-sm font-medium text-sage-ink" role="status">{notice}</p>}
      {!data && !error && <p className="text-sm text-muted">Loading…</p>}

      {data &&
      <>
          <div className="flex w-fit flex-wrap gap-1 rounded-xl border border-line bg-paper p-1">
            {tabBtn('overview', 'Overview')}{tabBtn('parishes', 'Parishes')}{tabBtn('payments', 'Payments')}{tabBtn('staff', 'Staff')}{tabBtn('signups', 'Sign-ups')}
          </div>

          {tab === 'overview' &&
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {tiles.map((t) =>
          <button key={t.label} type="button" onClick={t.go} className="rounded-2xl border border-line bg-paper p-5 text-left transition hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-md">
                  <p className={`text-3xl font-bold ${t.tone ?? 'text-forest'}`}>{t.value}</p>
                  <p className="mt-1 text-xs font-medium text-muted">{t.label}</p>
                </button>
          )}
            </div>}

          {tab === 'parishes' &&
        <div className="space-y-4">
              <form onSubmit={add} className="flex flex-col gap-2 rounded-2xl border border-line bg-paper p-4 sm:flex-row">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New parish name, e.g. St. Peter, Nagongera Parish" className={`${inputClass} flex-1`} />
                <button type="submit" disabled={!name.trim()} className={`${primaryButton} disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500`}>Add parish</button>
              </form>
              <p className="-mt-2 text-xs text-muted">Each new parish gets its own access code automatically.</p>
              <Chips value={parishFilter} onChange={setParishFilter} options={[['all', 'All'], ['PAID', 'Paid'], ['PENDING', 'Pending'], ['UNPAID', 'Not paid'], ['REJECTED', 'Rejected'], ['active', 'Active'], ['inactive', 'Inactive']]} />
              <Table head={['Parish', 'Payment', 'Access code', 'Staff', 'Baptisms', 'Status', 'Actions']}>
                {shownParishes.length === 0 && <tr><td colSpan={7} className="px-3 py-8 text-center text-muted">No parishes match.</td></tr>}
                {shownParishes.map((p) =>
            <tr key={p.id}>
                    <td className="px-3 py-2.5 font-medium text-ink">
                      {editing === p.id ?
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus className={`${inputClass} py-1.5`} /> : p.name}
                    </td>
                    <td className="px-3 py-2.5">{pill(p.payment)}</td>
                    <td className="px-3 py-2.5 font-mono tracking-wider text-forest">{p.access_code || '—'}</td>
                    <td className="px-3 py-2.5">{p.staff}</td>
                    <td className="px-3 py-2.5">{p.baptisms}</td>
                    <td className="px-3 py-2.5">{pill(p.is_active ? 'ACTIVE' : 'INACTIVE')}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        {editing === p.id ?
                    <>
                            <button type="button" className={link} disabled={!editName.trim()} onClick={() => run(async () => {await renameParish(p.id, editName.trim());setEditing(null);}, 'Parish renamed.')}>Save</button>
                            <button type="button" className="text-xs text-muted underline" onClick={() => setEditing(null)}>Cancel</button>
                          </> :
                    <>
                            <button type="button" className={link} onClick={() => {setEditing(p.id);setEditName(p.name);}}>Edit</button>
                            <button type="button" className={link} onClick={() => run(() => resetParishCode(p.id), 'New access code created.', `Create a new access code for ${p.name}? The old one stops working.`)}>Reset code</button>
                            {p.payment !== 'PAID' &&
                      <button type="button" className={link} onClick={() => run(() => adminParishAction(p.id, 'grant'), `${p.name} now has access for ${data.year}.`, `Give ${p.name} access for ${data.year} without payment?`)}>Grant access</button>}
                            <button type="button" className={link} onClick={() => run(() => adminParishAction(p.id, p.is_active ? 'deactivate' : 'activate'), p.is_active ? 'Parish deactivated.' : 'Parish activated.', p.is_active ? `Deactivate ${p.name}? Its staff lose access immediately.` : undefined)}>{p.is_active ? 'Deactivate' : 'Activate'}</button>
                            <button type="button" className="text-xs font-medium text-danger underline" onClick={() => run(() => deleteParish(p.id), 'Parish deleted.', `Delete ${p.name}? Only possible when it has no records or staff.`)}>Delete</button>
                          </>}
                      </div>
                    </td>
                  </tr>
            )}
              </Table>
            </div>}

          {tab === 'payments' &&
        <div className="space-y-4">
              <Chips value={payFilter} onChange={setPayFilter} options={[['all', 'All'], ['PAID', 'Paid'], ['PENDING', 'Pending'], ['REJECTED', 'Rejected']]} />
              <Table head={['Parish', 'Year', 'Amount', 'Reference', 'Status', 'Started', 'Paid', '']}>
                {shownPayments.length === 0 && <tr><td colSpan={8} className="px-3 py-8 text-center text-muted">No payments here.</td></tr>}
                {shownPayments.map((p) =>
            <tr key={p.id}>
                    <td className="px-3 py-2.5 font-medium text-ink">{p.parish}</td>
                    <td className="px-3 py-2.5">{p.year}</td>
                    <td className="px-3 py-2.5">{p.amount.toLocaleString()}</td>
                    <td className="px-3 py-2.5 font-mono text-xs">{p.reference}</td>
                    <td className="px-3 py-2.5">{pill(p.status)}</td>
                    <td className="px-3 py-2.5 text-muted">{date(p.created_at)}</td>
                    <td className="px-3 py-2.5 text-muted">{date(p.paid_at)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      {p.status === 'PENDING' &&
                  <span className="inline-flex gap-3">
                          <button type="button" className={link} onClick={() => run(() => actOnSubscription(p.id, 'approve'), 'Marked as paid.', 'Only mark this as paid if you have seen the money in your account. Continue?')}>Mark as paid</button>
                          <button type="button" className="text-xs font-medium text-danger underline" onClick={() => run(() => actOnSubscription(p.id, 'reject'), 'Payment rejected.', 'Reject this payment?')}>Reject</button>
                        </span>}
                    </td>
                  </tr>
            )}
              </Table>
              <p className="text-xs text-muted">Payments are confirmed automatically by the payment provider. "Mark as paid" is only for a payment you checked yourself.</p>
            </div>}

          {tab === 'staff' &&
        <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or parish" className={`${inputClass} w-64`} />
                <Chips value={staffFilter} onChange={setStaffFilter} options={[['all', 'All'], ['active', 'Active'], ['inactive', 'Inactive']]} />
              </div>
              <Table head={['Name', 'Email', 'Parish', 'Last sign-in', 'Status', '']}>
                {shownStaff.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted">No staff match.</td></tr>}
                {shownStaff.map((s) =>
            <tr key={s.id}>
                    <td className="px-3 py-2.5 font-medium text-ink">{s.name}</td>
                    <td className="px-3 py-2.5">{s.email}</td>
                    <td className="px-3 py-2.5">{s.parish}</td>
                    <td className="px-3 py-2.5 text-muted">{s.last_login ? new Date(s.last_login).toLocaleString() : 'Never'}</td>
                    <td className="px-3 py-2.5">{pill(s.is_active ? 'ACTIVE' : 'INACTIVE')}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button type="button" className={s.is_active ? 'text-xs font-medium text-danger underline' : link}
                  onClick={() => run(() => adminStaffAction(s.id, s.is_active ? 'deactivate' : 'activate'), s.is_active ? 'Staff member deactivated and signed out.' : 'Staff member activated.', s.is_active ? `Deactivate ${s.name}? They are signed out immediately.` : undefined)}>
                        {s.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
            )}
              </Table>
            </div>}

          {tab === 'signups' &&
        <div className="space-y-3">
              <p className="text-sm text-muted">People who started signing up but have not finished entering their codes.</p>
              <Table head={['Name', 'Email', 'Parish', '']}>
                {signups.length === 0 && <tr><td colSpan={4} className="px-3 py-8 text-center text-muted">Nothing waiting.</td></tr>}
                {signups.map((s) =>
            <tr key={s.id}>
                    <td className="px-3 py-2.5 font-medium text-ink">{s.name}</td>
                    <td className="px-3 py-2.5">{s.email}</td>
                    <td className="px-3 py-2.5">{s.parish}</td>
                    <td className="px-3 py-2.5 text-right"><button type="button" className="text-xs font-medium text-danger underline" onClick={() => run(() => adminDeletePending(s.id), 'Removed.', `Remove the sign-up for ${s.email}?`)}>Remove</button></td>
                  </tr>
            )}
              </Table>
            </div>}
        </>}
    </div>);
}