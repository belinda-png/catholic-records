import React, { ReactNode, useCallback, useEffect, useState } from 'react';
import { fetchSession, startPayment, verifyPayment } from '../api';
import { logout } from '../auth';
import { apiMessage } from '../utils/errors';
import { primaryButton, secondaryButton } from '../utils/styles';

interface Session {
  year: number; expires_at: string; days_left: number; renewal_window: boolean; is_admin: boolean;
  parish_name: string | null; parish_active: boolean; paid_current: boolean; paid_next: boolean;
  pending_years: number[]; amount: number; currency: string; payments_enabled: boolean;
}
type Msg = { kind: 'ok' | 'warn' | 'err'; text: string } | null;
const RENEW_KEY = 'renewing';

const Screen = ({ children }: { children: ReactNode }) =>
<div className="grid min-h-screen place-items-center bg-cream px-4">
    <div className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-paper p-6">{children}</div>
  </div>;

const tone = { ok: 'bg-sage text-sage-ink', warn: 'bg-amber-soft text-amber-ink', err: 'bg-red-50 text-danger' };

function PaymentScreen({ info, year, firstMessage, onRefresh }: { info: Session; year: number; firstMessage: Msg; onRefresh: () => Promise<unknown> }) {
  const [busy, setBusy] = useState<'' | 'pay' | 'check'>('');
  const [msg, setMsg] = useState<Msg>(firstMessage);
  const waiting = info.pending_years.includes(year);
  const amount = `${info.currency} ${info.amount.toLocaleString()}`;

  const check = useCallback(async (silent = false) => {
    if (!silent) {setBusy('check');setMsg(null);}
    try {
      const r = await verifyPayment({ year });
      if (r.status === 'PAID') {await onRefresh();return;}
      if (r.status === 'FAILED') setMsg({ kind: 'err', text: 'The payment did not go through. You can try again.' });else
      if (!silent) setMsg({ kind: 'warn', text: 'We have not received this payment yet. If you have paid, wait a moment and check again.' });
    } catch (e) {
      if (!silent) setMsg({ kind: 'warn', text: apiMessage(e, 'We could not check the payment right now. Please try again.') });
    }
    if (!silent) setBusy('');
  }, [year, onRefresh]);

  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => {check(true);}, 15000);
    return () => clearInterval(t);
  }, [waiting, check]);

  const pay = async () => {
    setBusy('pay');setMsg(null);
    try {
      const r = await startPayment(year);
      if (r.status === 'PAID') {await onRefresh();return;}
      window.location.href = r.link;
    } catch (e) {
      setMsg({ kind: 'err', text: apiMessage(e, 'Could not start the payment. Please try again.') });
      setBusy('');
    }
  };

  return (
    <Screen>
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-gold">TORORO ARCHDIOCESE</p>
        <h1 className="mt-1 text-xl font-semibold text-forest">Yearly subscription {year}</h1>
        {info.parish_name && <p className="text-sm text-muted">{info.parish_name}</p>}
      </div>
      <p className="text-3xl font-bold text-forest">{amount}</p>
      <p className="text-sm text-ink">Pay with mobile money. Access opens automatically as soon as the payment is confirmed.</p>

      {!info.payments_enabled &&
      <p className={`rounded-xl px-4 py-3 text-sm ${tone.warn}`}>Online payment is not set up yet. Please contact the administrator.</p>}
      {msg && <p className={`rounded-xl px-4 py-3 text-sm ${tone[msg.kind]}`} role="status">{msg.text}</p>}

      <button type="button" onClick={pay} disabled={!!busy || !info.payments_enabled} className={`${primaryButton} w-full justify-center disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500`}>
        {busy === 'pay' ? 'Opening payment…' : `Pay ${amount}`}
      </button>
      <button type="button" onClick={() => {check();}} disabled={!!busy} className={`${secondaryButton} w-full justify-center`}>
        {busy === 'check' ? 'Checking…' : 'I have paid. Check again'}
      </button>
      <button type="button" onClick={logout} className="w-full text-center text-xs text-muted underline">Sign out</button>
    </Screen>);
}

export function SessionGate({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState('');
  const [returnMsg, setReturnMsg] = useState<Msg>(null);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('renewDismissed') === '1');

  const load = useCallback(
    () => fetchSession().then((s) => {setInfo(s);setLoadError('');}).
    catch(() => setLoadError('Could not check your access. Check your connection and try again.')),
    []
  );
  useEffect(() => {load();}, [load]);

  // Coming back from the payment page
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const txRef = p.get('tx_ref');
    if (!txRef) return;
    const status = p.get('status');
    const id = p.get('transaction_id') || undefined;
    window.history.replaceState({}, '', window.location.pathname);
    if (status === 'cancelled') {setReturnMsg({ kind: 'warn', text: 'Payment cancelled. You can try again.' });return;}
    verifyPayment({ tx_ref: txRef, transaction_id: id }).
    then((r) => {
      if (r.status !== 'PAID') setReturnMsg({ kind: 'warn', text: 'We could not confirm your payment yet. Press "Check again" in a moment.' });
      return load();
    }).
    catch((e) => setReturnMsg({ kind: 'warn', text: apiMessage(e, 'We could not confirm your payment yet. Press "Check again".') }));
  }, [load]);

  useEffect(() => {
    if (!info) return;
    const t = setInterval(() => {if (Date.now() >= new Date(info.expires_at).getTime()) logout();}, 60000);
    return () => clearInterval(t);
  }, [info]);

  useEffect(() => {
    if (info && (info.paid_next || !info.renewal_window)) localStorage.removeItem(RENEW_KEY);
  }, [info]);

  if (loadError) {
    return (
      <Screen>
        <p className="text-sm text-danger">{loadError}</p>
        <button type="button" onClick={() => {load();}} className={`${primaryButton} w-full justify-center`}>Try again</button>
      </Screen>);
  }
  if (!info) return null;

  if (!info.is_admin && !info.parish_active) {
    return (
      <Screen>
        <h1 className="text-xl font-semibold text-forest">Parish access is switched off</h1>
        <p className="text-sm text-ink">Access for {info.parish_name} has been deactivated. Please contact the administrator.</p>
        <button type="button" onClick={logout} className={`${secondaryButton} w-full justify-center`}>Sign out</button>
      </Screen>);
  }

  let payYear: number | null = null;
  if (!info.is_admin) {
    if (!info.paid_current) payYear = info.year;else
    if (localStorage.getItem(RENEW_KEY) === '1' && info.renewal_window && !info.paid_next) payYear = info.year + 1;
  }
  if (payYear) return <PaymentScreen info={info} year={payYear} firstMessage={returnMsg} onRefresh={load} />;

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
              {info.is_admin ? ' You will need to sign in again.' : ' Renew now: the app will close, you sign in again, then pay for next year.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primaryButton} onClick={() => {localStorage.setItem(RENEW_KEY, '1');logout();}}>Renew now</button>
              <button type="button" className={secondaryButton} onClick={() => {sessionStorage.setItem('renewDismissed', '1');setDismissed(true);}}>Remind me later</button>
            </div>
          </div>
        </div>}
    </>);
}