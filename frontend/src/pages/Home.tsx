import React from 'react';
import {
  ArrowRightIcon, BarChart3Icon, BookOpenIcon, BuildingIcon, FolderOpenIcon, ScrollTextIcon, UsersIcon, WalletIcon
} from 'lucide-react';
import { getUser } from '../auth';
import { useUI } from '../contexts/UIContext';
import { AppView } from '../types/records';

export function Home({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const user = getUser();
  const { isStaff, openSacrament, openDocuments } = useUI();
  const title = isStaff && user?.parish_name ? user.parish_name : 'Archdiocese of Tororo';

  const item = 'flex items-center gap-2 rounded-xl border border-line bg-cream/50 px-3 py-2.5 text-left text-sm font-medium text-forest transition hover:border-gold/50 hover:bg-cream';
  const big = 'group flex flex-col rounded-2xl border border-line bg-paper p-6 text-left transition hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500/30';

  const simple = (view: AppView, name: string, text: string, Icon: typeof UsersIcon) =>
  <button key={view} type="button" onClick={() => onNavigate(view)} className={big}>
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-sage text-sage-ink group-hover:bg-forest group-hover:text-white">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="mt-5 text-xl font-semibold text-forest">{name}</span>
      <span className="mt-1 text-sm text-muted">{text}</span>
    </button>;

  return (
    <div className="space-y-10">
      <header className="pt-4 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-gold">ARCHDIOCESE OF TORORO</p>
        <h1 className="mt-2 text-3xl font-bold text-forest sm:text-5xl">{title}</h1>
        {user?.full_name && <p className="mt-3 text-sm text-muted">Welcome, {user.full_name}</p>}
      </header>

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-line bg-paper p-6 sm:col-span-2">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-sage text-sage-ink"><BookOpenIcon className="h-6 w-6" /></span>
              <div>
                <h2 className="text-xl font-semibold text-forest">Sacraments</h2>
                <p className="text-sm text-muted">Record a sacrament or open the register</p>
              </div>
            </div>
            <button type="button" onClick={() => onNavigate('dashboard')} aria-label="Open the full sacraments dashboard"
          className="grid h-10 w-10 place-items-center rounded-full border border-line text-forest transition hover:border-forest hover:bg-forest hover:text-white">
              <ArrowRightIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {/* <button type="button" className={item} onClick={() => openSacrament('baptism')}>Baptism</button>
            <button type="button" className={item} onClick={() => openSacrament('conversion')}>Conversion</button>
            <button type="button" className={item} onClick={() => openSacrament('communion')}>First Holy Communion</button>
            <button type="button" className={item} onClick={() => openSacrament('confirmation')}>Confirmation</button>
            <button type="button" className={item} onClick={() => openSacrament('matrimony')}>Holy Matrimony</button> */}
            {/* <button type="button" className={item} onClick={openDocuments}><FolderOpenIcon className="h-4 w-4" /> Documents</button> */}
            {/* <button type="button" className={item} onClick={() => onNavigate('people')}><UsersIcon className="h-4 w-4" /> People directory</button>
            <button type="button" className={item} onClick={() => onNavigate('records')}><ScrollTextIcon className="h-4 w-4" /> Sacramental records</button> */}
          </div>
        </section>

        {simple('finance', 'Finance', 'Quarterly financial returns: income, expenditure and balances', WalletIcon)}
        {simple('reports', 'Reports', 'Sacrament, finance and institution reports', BarChart3Icon)}
        {simple('institutions', 'Institutions', 'Catholic schools, health units and seminaries', BuildingIcon)}
      </div>
    </div>);
}