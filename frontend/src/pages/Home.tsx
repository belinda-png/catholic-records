import React, { useState } from 'react';
import {
  BarChart3Icon, BookOpenIcon, BuildingIcon, ChevronDownIcon, FolderOpenIcon, ScrollTextIcon, UsersIcon, WalletIcon
} from 'lucide-react';
import { getUser } from '../auth';
import { useUI } from '../contexts/UIContext';
import { AppView } from '../types/records';

export function Home({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const user = getUser();
  const { isStaff, openSacrament, openDocuments } = useUI();
  const [open, setOpen] = useState(false);
  const title = isStaff && user?.parish_name ? user.parish_name : 'Archdiocese of Tororo';

  const card = 'rounded-2xl border border-line bg-paper transition hover:border-gold/40 hover:shadow-md';
  const iconBox = 'grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sage text-sage-ink group-hover:bg-forest group-hover:text-white';
  const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500/30';
  const row = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-forest transition-colors hover:bg-cream';
  const dot = <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />;

  const linkCard = (view: AppView, name: string, text: string, Icon: typeof UsersIcon) =>
  <button key={view} type="button" onClick={() => onNavigate(view)}
  className={`${card} ${focus} group flex items-center gap-4 p-6 text-left hover:-translate-y-0.5`}>
      <span className={iconBox}><Icon className="h-6 w-6" aria-hidden="true" /></span>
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

      <div className="mx-auto grid max-w-4xl grid-cols-1 items-start gap-4 sm:grid-cols-2">
        <article className={card}>
          <div className="flex items-center">
            <button type="button" onClick={() => onNavigate('dashboard')}
            className={`${focus} group flex min-w-0 flex-1 items-center gap-4 rounded-l-2xl p-6 text-left`}>
              <span className={iconBox}><BookOpenIcon className="h-6 w-6" aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block text-xl font-semibold text-forest">Sacraments</span>
                <span className="block text-sm text-muted">Record or open the register</span>
              </span>
            </button>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
            aria-label={open ? 'Hide the sacraments list' : 'Show the sacraments list'}
            className={`${focus} mr-4 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-forest transition hover:border-forest hover:bg-forest hover:text-white`}>
              <ChevronDownIcon className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          </div>

          {open &&
          <div className="mx-4 mb-4 divide-y divide-line border-t border-line pt-2">
              <button type="button" className={row} onClick={() => openSacrament('baptism')}>{dot} Baptism</button>
              <button type="button" className={row} onClick={() => openSacrament('conversion')}>{dot} Conversion</button>
              <button type="button" className={row} onClick={() => openSacrament('communion')}>{dot} First Holy Communion</button>
              <button type="button" className={row} onClick={() => openSacrament('confirmation')}>{dot} Confirmation</button>
              <button type="button" className={row} onClick={() => openSacrament('matrimony')}>{dot} Holy Matrimony</button>
              <button type="button" className={row} onClick={openDocuments}>
                <FolderOpenIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> Documents
              </button>
              <button type="button" className={row} onClick={() => onNavigate('people')}>
                <UsersIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> People directory
              </button>
              <button type="button" className={row} onClick={() => onNavigate('records')}>
                <ScrollTextIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> Sacramental records
              </button>
            </div>}
        </article>

        {linkCard('finance', 'Finance', 'Quarterly returns', WalletIcon)}
        {linkCard('reports', 'Reports', 'Sacraments, finance, institutions', BarChart3Icon)}
        {linkCard('institutions', 'Institutions', 'Schools, health units, seminaries', BuildingIcon)}
      </div>
    </div>);
}