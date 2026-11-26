import React, { FormEvent, useCallback, useEffect, useState } from 'react';
import { ShieldIcon } from 'lucide-react';
import { createParish, deleteParish, fetchAdminOverview, renameParish, resetParishCode } from '../api';
import { useRecords } from '../contexts/RecordsContext';
import { inputClass, primaryButton, secondaryButton } from '../utils/styles';
import { Modal } from './Modal';

const when = (s?: string | null) => (s ? new Date(s).toLocaleString() : 'Never');

// Turns "Request to /x failed (400) {"error":"..."}" into just the message
const cleanError = (e: unknown, fallback: string) => {
  const m = e instanceof Error ? e.message : '';
  const json = m.match(/\{.*\}/);
  if (json) {
    try {
      const o = JSON.parse(json[0]);
      return o.error || o.detail || fallback;
    } catch {/* ignore */}
  }
  return fallback;
};

export function AdminDashboardModal({ onClose }: { onClose: () => void }) {
  const { reload } = useRecords();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  const load = useCallback(
    () => fetchAdminOverview().then(setData).catch((e) => setError(cleanError(e, 'Could not load the dashboard.'))),
    []
  );
  useEffect(() => { load(); }, [load]);

  const refresh = async () => { await load(); await reload(); };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const p = await createParish(name.trim(), location.trim());
      setNotice(`${p.name} added. Access code: ${p.access_code}`);
      setName(''); setLocation('');
      await refresh();
    } catch (err) {
      setError(cleanError(err, 'Could not add the parish.'));
    }
    setBusy(false);
  };

  const startEdit = (p: any) => { setEditingId(p.id); setEditName(p.name); setError(''); setNotice(''); };

  const saveEdit = async (id: number) => {
    setError(''); setNotice('');
    try {
      const p = await renameParish(id, editName.trim());
      setNotice(`Renamed to ${p.name}.`);
      setEditingId(null);
      await refresh();
    } catch (err) {
      setError(cleanError(err, 'Could not rename the parish.'));
    }
  };

  const remove = async (p: any) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    setError(''); setNotice('');
    try {
      await deleteParish(p.id);
      setNotice(`${p.name} deleted.`);
      await refresh();
    } catch (err) {
      setError(cleanError(err, 'Could not delete the parish.'));
    }
  };

  const reset = async (id: number, parishName: string) => {
    if (!window.confirm(`Create a new access code for ${parishName}? The old one stops working.`)) return;
    setError(''); setNotice('');
    try {
      const r = await resetParishCode(id);
      setNotice(`New access code for ${parishName}: ${r.access_code}`);
      await load();
    } catch {
      setError('Could not reset the code.');
    }
  };

  const linkBtn = 'text-xs font-medium text-forest underline hover:text-gold';

  return (
    <Modal
      title="Admin dashboard"
      subtitle="Parishes, access codes and staff accounts"
      icon={<span className="grid h-10 w-10 place-items-center rounded-xl bg-sage text-sage-ink"><ShieldIcon className="h-5 w-5" /></span>}
      onClose={onClose}
      footer={<button type="button" onClick={onClose} className={secondaryButton}>Close</button>}>
      {error && <p className="mb-3 rounded-xl bg-amber-soft px-4 py-3 text-sm text-danger" role="alert">{error}</p>}
      {notice && <p className="mb-3 rounded-xl bg-sage px-4 py-3 text-sm font-medium text-sage-ink" role="status">{notice}</p>}
      {!data && !error && <p className="text-sm text-muted">Loading…</p>}

      {data &&
      <div className="space-y-6">
          <section>
            <h3 className="mb-2 text-sm font-semibold text-forest">Add a parish</h3>
            <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Parish name, e.g. St. Peter, Nagongera Parish" className={`${inputClass} flex-1`} />
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location (optional)" className={`${inputClass} sm:w-48`} />
              <button type="submit" disabled={busy || !name.trim()} className={`${primaryButton} disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500`}>
                {busy ? 'Adding…' : 'Add parish'}
              </button>
            </form>
            <p className="mt-1 text-xs text-muted">Each new parish gets its own access code automatically.</p>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-forest">Parishes · {data.parishes.length}</h3>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead><tr className="bg-cream text-left text-[10px] tracking-wider text-muted">
                  <th className="px-3 py-2">PARISH</th><th className="px-3 py-2">ACCESS CODE</th><th className="px-3 py-2">BAPT.</th><th className="px-3 py-2">FHC</th><th className="px-3 py-2">CONF.</th><th className="px-3 py-2">MARR.</th><th className="px-3 py-2 text-right">ACTIONS</th>
                </tr></thead>
                <tbody className="divide-y divide-line">
                  {data.parishes.map((p: any) =>
                <tr key={p.id}>
                      <td className="px-3 py-2 font-medium text-ink">
                        {editingId === p.id ?
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus className={`${inputClass} py-1.5`} /> :
                    <>{p.name}{!p.is_active && <span className="ml-2 text-xs text-danger">inactive</span>}</>}
                      </td>
                      <td className="px-3 py-2 font-mono tracking-wider text-forest">{p.access_code || '—'}</td>
                      <td className="px-3 py-2">{p.baptisms}</td><td className="px-3 py-2">{p.communions}</td><td className="px-3 py-2">{p.confirmations}</td><td className="px-3 py-2">{p.matrimonies}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        {editingId === p.id ?
                    <span className="inline-flex gap-3">
                            <button type="button" disabled={!editName.trim()} onClick={() => saveEdit(p.id)} className={linkBtn}>Save</button>
                            <button type="button" onClick={() => setEditingId(null)} className="text-xs text-muted underline">Cancel</button>
                          </span> :
                    <span className="inline-flex gap-3">
                            <button type="button" onClick={() => startEdit(p)} className={linkBtn}>Edit</button>
                            <button type="button" onClick={() => reset(p.id, p.name)} className={linkBtn}>Reset code</button>
                            <button type="button" onClick={() => remove(p)} className="text-xs font-medium text-danger underline">Delete</button>
                          </span>}
                      </td>
                    </tr>
                )}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-forest">Staff accounts · {data.staff.length}</h3>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead><tr className="bg-cream text-left text-[10px] tracking-wider text-muted">
                  <th className="px-3 py-2">NAME</th><th className="px-3 py-2">EMAIL</th><th className="px-3 py-2">PARISH</th><th className="px-3 py-2">LAST SIGN-IN</th><th className="px-3 py-2">STATUS</th>
                </tr></thead>
                <tbody className="divide-y divide-line">
                  {data.staff.map((s: any) =>
                <tr key={s.id}>
                      <td className="px-3 py-2 font-medium text-ink">{s.name}</td>
                      <td className="px-3 py-2">{s.email}</td>
                      <td className="px-3 py-2">{s.parish}</td>
                      <td className="px-3 py-2 text-muted">{when(s.last_login)}</td>
                      <td className={`px-3 py-2 ${s.is_active ? 'text-sage-ink' : 'text-danger'}`}>{s.is_active ? 'Active' : 'Inactive'}</td>
                    </tr>
                )}
                </tbody>
              </table>
            </div>
          </section>

          {data.pending.length > 0 &&
        <section>
              <h3 className="mb-2 text-sm font-semibold text-forest">Started sign-up, not finished</h3>
              <ul className="text-sm text-muted">{data.pending.map((p: any) => <li key={p.email}>{p.full_name} · {p.email} · {p.parish__name}</li>)}</ul>
            </section>
        }
        </div>
      }
    </Modal>);
}