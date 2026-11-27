import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from 'lucide-react';
import { deleteInstitution, fetchInstitutions, saveInstitution } from '../api';
import { useRecords } from '../contexts/RecordsContext';
import { useUI } from '../contexts/UIContext';
import { inputClass, primaryButton, secondaryButton } from '../utils/styles';

export const KINDS: Record<string, string> = { SCHOOL: 'School', HEALTH: 'Health unit', SEMINARY: 'Seminary', OTHER: 'Other' };

const cleanError = (e: unknown, fb: string) => {
  const m = e instanceof Error ? e.message.match(/\{.*\}/) : null;
  if (m) {try {const o = JSON.parse(m[0]);return o.detail || o.error || Object.values(o).flat().join(' ') || fb;} catch {/* ignore */}}
  return fb;
};

const blank = { id: null as number | null, name: '', kind: 'SCHOOL', location: '', capacity: '', phone: '', parish: '' };

export function Institutions({ onBack }: { onBack: () => void }) {
  const { parishes } = useRecords();
  const { isStaff, myParishId, canEdit } = useUI();
  const [items, setItems] = useState<any[]>([]);
  const [kind, setKind] = useState('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<typeof blank | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => fetchInstitutions().then(setItems).catch(() => setError('Could not load institutions.')), []);
  useEffect(() => {load();}, [load]);

  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter((i) => (kind === 'all' || i.kind === kind) &&
    words.every((w) => `${i.name} ${i.location} ${i.parish_name}`.toLowerCase().includes(w)));
  }, [items, kind, q]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true); setError('');
    try {
      await saveInstitution(form.id, {
        name: form.name.trim(), kind: form.kind, location: form.location.trim(),
        capacity: Number(form.capacity) || 0, phone: form.phone.trim(),
        parish: Number(isStaff ? myParishId : form.parish)
      });
      setForm(null);
      await load();
    } catch (err) {
      setError(cleanError(err, 'Could not save.'));
    }
    setBusy(false);
  };

  const remove = async (i: any) => {
    if (!window.confirm(`Delete "${i.name}"?`)) return;
    try {await deleteInstitution(i.id);await load();} catch (err) {setError(cleanError(err, 'Could not delete.'));}
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className={`${secondaryButton} px-3 py-1.5 text-xs`}><ArrowLeftIcon className="h-3.5 w-3.5" /> Home</button>
          <h1 className="text-2xl font-semibold text-forest">Institutions</h1>
        </div>
        <button type="button" onClick={() => setForm({ ...blank, parish: isStaff ? String(myParishId) : '' })} className={primaryButton}>
          <PlusIcon className="h-4 w-4" /> Add institution
        </button>
      </div>

      {error && <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

      {form &&
      <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-line bg-paper p-4 sm:grid-cols-2">
          <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
          <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className={inputClass}>
            {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputClass} />
          <input inputMode="numeric" placeholder="Capacity (pupils, beds or students)" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className={inputClass} />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
          {!isStaff &&
        <select required value={form.parish} onChange={(e) => setForm({ ...form, parish: e.target.value })} className={inputClass}>
              <option value="">Parish…</option>
              {parishes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={busy} className={primaryButton}>{busy ? 'Saving…' : 'Save'}</button>
            <button type="button" onClick={() => setForm(null)} className={secondaryButton}>Cancel</button>
          </div>
        </form>}

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, place or parish" className={`${inputClass} pl-9`} />
        </div>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className={`${inputClass} w-auto`}>
          <option value="all">All types</option>
          {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead><tr className="bg-cream text-left text-[10px] tracking-wider text-muted">
            <th className="px-3 py-2">NAME</th><th className="px-3 py-2">TYPE</th><th className="px-3 py-2">PARISH</th>
            <th className="px-3 py-2">LOCATION</th><th className="px-3 py-2">CAPACITY</th><th className="px-3 py-2"></th>
          </tr></thead>
          <tbody className="divide-y divide-line">
            {shown.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted">No institutions yet.</td></tr>}
            {shown.map((i) =>
            <tr key={i.id}>
                <td className="px-3 py-2 font-medium text-ink">{i.name}</td>
                <td className="px-3 py-2">{KINDS[i.kind]}</td>
                <td className="px-3 py-2 text-gold">{i.parish_name}</td>
                <td className="px-3 py-2">{i.location}</td>
                <td className="px-3 py-2">{i.capacity}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {canEdit(String(i.parish)) &&
                <span className="inline-flex gap-3">
                      <button type="button" onClick={() => setForm({ id: i.id, name: i.name, kind: i.kind, location: i.location, capacity: String(i.capacity), phone: i.phone, parish: String(i.parish) })} className="text-forest" aria-label="Edit"><PencilIcon className="h-4 w-4" /></button>
                      <button type="button" onClick={() => remove(i)} className="text-danger" aria-label="Delete"><Trash2Icon className="h-4 w-4" /></button>
                    </span>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>);
}