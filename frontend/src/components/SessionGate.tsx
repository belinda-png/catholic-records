import React, { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';
import { fetchSession, submitPayment } from '../api';
import { logout } from '../auth';
import { apiMessage } from '../utils/errors';
import { inputClass, primaryButton, secondaryButton } from '../utils/styles';

interface Session {
  year: number;
  expires_at: string;
  days_left: number;
  renewal_window: boolean;
  is_admin: boolean;
  parish_name: string | null;
  paid_current: boolean;
  paid_next: boolean;
  pending_years: number[];
  amount: number;
  currency: string;
  instructions: string;
}

const RENEW_KEY = 'renewing';

function PaymentScreen({ info, year, onRefresh }: { info: Session; year: number; onRefresh: () => Promise<unknown> }) {
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = info.pending_years.includes(year);
  const amount = info.amount > 0 ? `${info.currency} ${info.amount.toLocaleString()}` : '';

  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => {onRefresh();}, 30000);
    return () => clearInterval(t);
  }, [pending, onRefresh]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await submitPayment(year, reference.trim());
      await onRefresh();
    } catch (err) {
      setError(apiMessage(err, 'Could not send your payment details.'));
    }
    setBusy(false);
  };

  return (
    <div className="grid min-h-screen place-items-center bg-cream px-4">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-paper p-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-gold">TORORO ARCHDIOCESE</p>
          <h1 className="mt-1 text-xl font-semibold text-forest">Yearly subscription {year}</h1>
          {info.parish_name && <p className="text-sm text-muted">{info.parish_name}</p>}
        </div>

        {amount && <p className="text-2xl font-bold text-forest">{amount}</p>}
        <p className="whitespace-pre-line text-sm text-ink">
          {info.instructions || 'Ask the administrator for the payment details.'}
        </p>

        {pending ?
        <div className="space-y-3">
            <p className="rounded-xl bg-sage px-4 py-3 text-sm text-sage-ink">
              We received your payment details. You can continue as soon as the administrator confirms the payment.
            </p>
            <button type="button" onClick={() => {onRefresh();}} className={`${primaryButton} w-full justify-center`}>Check again</button>
          </div> :

        <form onSubmit={submit} className="space-y-3">
            <label className="block text-xs font-semibold text-muted">
              TRANSACTION ID FROM YOUR PAYMENT MESSAGE
              <input value={reference} onChange={(e) => setReference(e.target.value)} className={`${inputClass} mt-1 font-normal`} />
            </label>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <button type="submit" disabled={busy || reference.trim().length < 4} className={`${primaryButton} w-full justify-center disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500`}>
              {busy ? 'Sending…' : 'I have paid'}
            </button>
          </form>}

        <button type="button" onClick={logout} className={`${secondaryButton} w-full justify-center`}>Sign out</button>
      </div>
    </div>);
}

export function SessionGate({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState('');
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('renewDismissed') === '1');

  const load = useCallback(
    () => fetchSession().then((s) => {setInfo(s);setLoadError('');}).
    catch(() => setLoadError('Could not check your access. Check your connection and try again.')),
    []
  );
  useEffect(() => {load();}, [load]);

  // Close the session when the year turns
  useEffect(() => {
    if (!info) return;
    const t = setInterval(() => {
      if (Date.now() >= new Date(info.expires_at).getTime()) logout();
    }, 60000);
    return () => clearInterval(t);
  }, [info]);

  useEffect(() => {
    if (info && (info.paid_next || !info.renewal_window)) localStorage.removeItem(RENEW_KEY);
  }, [info]);

  if (loadError) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream px-4">
        <div className="max-w-sm space-y-3 text-center">
          <p className="text-sm text-danger">{loadError}</p>
          <button type="button" onClick={() => {load();}} className={primaryButton}>Try again</button>
        </div>
      </div>);
  }
  if (!info) return null;

  const renewing = localStorage.getItem(RENEW_KEY) === '1';
  let payYear: number | null = null;
  if (!info.is_admin) {
    if (!info.paid_current) payYear = info.year;else
    if (renewing && info.renewal_window && !info.paid_next) payYear = info.year + 1;
  }
  if (payYear) return <PaymentScreen info={info} year={payYear} onRefresh={load} />;

  const showPopup = info.renewal_window && !dismissed && (info.is_admin || !info.paid_next);

  return (
    <>
      {children}
      {showPopup &&
      <div className="fixed inset-0 z-[100] grid place-items-center bg-black/40 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-paper p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-forest">Your yearly access is ending</h2>
            <p className="text-sm text-ink">
              Your access ends on 31 December {info.year} ({info.days_left} {info.days_left === 1 ? 'day' : 'days'} left).
              {info.is_admin ?
            ' You will need to sign in again.' :
            ' Renew now to continue without interruption. The app will close and ask you to sign in again, then you can pay for next year.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primaryButton}
            onClick={() => {localStorage.setItem(RENEW_KEY, '1');logout();}}>
                Renew now
              </button>
              <button type="button" className={secondaryButton}
            onClick={() => {sessionStorage.setItem('renewDismissed', '1');setDismissed(true);}}>
                Remind me later
              </button>
            </div>
          </div>
        </div>}
    </>);
}