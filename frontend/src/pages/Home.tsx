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

  const card = 'rounded-2xl border border-line bg-paper p-6';
  const link = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-forest transition-colors hover:bg-cream';
  const dot = <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />;

  const linkCard = (view: AppView, name: string, text: string, Icon: typeof UsersIcon) =>
  <button key={view} type="button" onClick={() => onNavigate(view)}
  className={`${card} group flex items-center gap-4 text-left transition hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500/30`}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sage text-sage-ink group-hover:bg-forest group-hover:text-white">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-xl font-semibold text-forest">{name}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
    </button>;

  return (
    <div className="space-y-10">
      <header className="pt-4 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-gold">TORORO ARCHDIOCESE</p>
        <h1 className="mt-2 text-3xl font-bold text-forest sm:text-5xl">{title}</h1>
        {user?.full_name && <p className="mt-3 text-sm text-muted">Welcome, {user.full_name}</p>}
      </header>

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2">
        <article className={`${card} sm:row-span-3`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sage text-sage-ink"><BookOpenIcon className="h-6 w-6" aria-hidden="true" /></span>
              <div>
                <h2 className="text-xl font-semibold text-forest">Sacraments</h2>
                <p className="text-sm text-muted">Record or open the register</p>
              </div>
            </div>
            <button type="button" onClick={() => onNavigate('dashboard')} aria-label="Open the full sacraments dashboard"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-forest transition hover:border-forest hover:bg-forest hover:text-white">
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 divide-y divide-line">
            <button type="button" className={link} onClick={() => openSacrament('baptism')}>{dot} Baptism</button>
            <button type="button" className={link} onClick={() => openSacrament('conversion')}>{dot} Conversion</button>
            <button type="button" className={link} onClick={() => openSacrament('communion')}>{dot} First Holy Communion</button>
            <button type="button" className={link} onClick={() => openSacrament('confirmation')}>{dot} Confirmation</button>
            <button type="button" className={link} onClick={() => openSacrament('matrimony')}>{dot} Holy Matrimony</button>
            <button type="button" className={link} onClick={openDocuments}><FolderOpenIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> Documents</button>
            <button type="button" className={link} onClick={() => onNavigate('people')}><UsersIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> People directory</button>
            <button type="button" className={link} onClick={() => onNavigate('records')}><ScrollTextIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> Sacramental records</button>
          </div>
        </article>

        {linkCard('finance', 'Finance', 'Quarterly returns', WalletIcon)}
        {linkCard('reports', 'Reports', 'Sacraments, finance, institutions', BarChart3Icon)}
        {linkCard('institutions', 'Institutions', 'Schools, health units, seminaries', BuildingIcon)}
      </div>
    </div>);
}