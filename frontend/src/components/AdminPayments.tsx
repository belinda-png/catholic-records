import React, { useCallback, useEffect, useState } from 'react';
import { actOnSubscription, fetchAdminSubscriptions } from '../api';
import { apiMessage } from '../utils/errors';

const badge = (s: string) =>
`rounded-full px-2 py-0.5 text-xs font-semibold ${s === 'APPROVED' ? 'bg-sage text-sage-ink' : s === 'PENDING' ? 'bg-amber-soft text-amber-ink' : 'bg-cream text-muted'}`;

export function AdminPayments() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () => fetchAdminSubscriptions().then(setData).catch((e) => setError(apiMessage(e, 'Could not load payments.'))),
    []
  );
  useEffect(() => {load();}, [load]);

  const act = async (id: number, action: 'approve' | 'reject') => {
    if (action === 'reject' && !window.confirm('Reject this payment?')) return;
    try {await actOnSubscription(id, action);await load();} catch (e) {setError(apiMessage(e, 'Could not update the payment.'));}
  };

  if (!data) return error ? <p className="text-sm text-danger">{error}</p> : null;

  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-forest">Yearly payments {data.year}</h3>
      {error && <p className="mb-2 text-sm text-danger" role="alert">{error}</p>}
      <p className="mb-2 text-xs text-muted">
        Not yet paid for {data.year}: {data.unpaid.length ? data.unpaid.join(', ') : 'none'}
      </p>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead><tr className="bg-cream text-left text-[10px] tracking-wider text-muted">
            <th className="px-3 py-2">PARISH</th><th className="px-3 py-2">YEAR</th><th className="px-3 py-2">TRANSACTION ID</th>
            <th className="px-3 py-2">SENT BY</th><th className="px-3 py-2">STATUS</th><th className="px-3 py-2"></th>
          </tr></thead>
          <tbody className="divide-y divide-line">
            {data.payments.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">No payments yet.</td></tr>}
            {data.payments.map((p: any) =>
            <tr key={p.id}>
                <td className="px-3 py-2 font-medium text-ink">{p.parish}</td>
                <td className="px-3 py-2">{p.year}</td>
                <td className="px-3 py-2 font-mono">{p.reference}</td>
                <td className="px-3 py-2 text-muted">{p.by}</td>
                <td className="px-3 py-2"><span className={badge(p.status)}>{p.status}</span></td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {p.status === 'PENDING' &&
                <span className="inline-flex gap-3">
                      <button type="button" onClick={() => act(p.id, 'approve')} className="text-xs font-medium text-forest underline">Approve</button>
                      <button type="button" onClick={() => act(p.id, 'reject')} className="text-xs font-medium text-danger underline">Reject</button>
                    </span>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>);
}