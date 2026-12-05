import React, { useEffect, useState } from 'react';
import {
  ArrowRightIcon, BarChart3Icon, BookOpenIcon, BuildingIcon, ChevronDownIcon, FolderOpenIcon,
  ScrollTextIcon, ShieldCheckIcon, UsersIcon, WalletIcon
} from 'lucide-react';
import { fetchAdminControl, fetchFinanceYear, fetchInstitutions } from '../api';
import { getUser } from '../auth';
import { ChurchLogo } from '../components/ChurchLogo';
import { useRecords } from '../contexts/RecordsContext';
import { useUI } from '../contexts/UIContext';
import { AppView } from '../types/records';
import { currentYear } from '../utils/finance';

export function Home({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const { people, records, parishes } = useRecords();
  const { isStaff, openSacrament, openDocuments } = useUI();
  const year = currentYear();

  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [institutions, setInstitutions] = useState<number | null>(null);
  const [waiting, setWaiting] = useState<number | null>(null);

  useEffect(() => {
    fetchFinanceYear(year).then((rows) => setSubmitted(rows.filter((r: any) => r.status === 'SUBMITTED').length)).catch(() => setSubmitted(null));
    fetchInstitutions().then((r) => setInstitutions(r.length)).catch(() => setInstitutions(null));
    if (isAdmin) {
      fetchAdminControl().then((d) => setWaiting(d.payments.filter((p: any) => p.status === 'PENDING').length)).catch(() => setWaiting(null));
    }
  }, [year, isAdmin]);

  const title = isStaff && user?.parish_name ? user.parish_name : 'Archdiocesan Records';
  const subtitle = isStaff ?
  'Sacraments, finance, reports and institutions for your parish, in one place.' :
  `Sacraments, finance, reports and institutions for all ${parishes.length} parishes, in one place.`;

  const card = 'relative overflow-hidden rounded-3xl border border-line bg-paper shadow-sm transition hover:border-gold/50 hover:shadow-lg';
  const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500/30';
  const tile = 'grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-forest text-white';
  const row = 'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-forest transition-colors hover:bg-cream';
  const dot = <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />;
  const mark = <ChurchLogo className="pointer-events-none absolute -bottom-8 -right-8 h-44 w-44 opacity-[0.07]" />;

  const body = (Icon: typeof UsersIcon, name: string, text: string, stat?: string) =>
  <>
      <span className={tile}><Icon className="h-10 w-10" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-3xl font-semibold text-forest">{name}</span>
        <span className="mt-1.5 block text-base leading-snug text-muted">{text}</span>
        {stat && <span className="mt-3 block text-sm font-semibold text-gold">{stat}</span>}
      </span>
    </>;

  const arrow =
  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-forest transition group-hover:border-forest group-hover:bg-forest group-hover:text-white">
      <ArrowRightIcon className="h-5 w-5" aria-hidden="true" />
    </span>;

  const linkCard = (view: AppView, Icon: typeof UsersIcon, name: string, text: string, stat?: string) =>
  <button key={view} type="button" onClick={() => onNavigate(view)}
  className={`${card} ${focus} group flex min-h-[14rem] items-center gap-6 p-9 text-left hover:-translate-y-1`}>
      {mark}
      {body(Icon, name, text, stat)}
      {arrow}
    </button>;

  return (
    <div className="space-y-12 pb-4">
      <header className="flex items-center gap-6">
        <ChurchLogo className="h-24 w-24 shrink-0 shadow-sm" />
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.25em] text-gold sm:text-2xl">ARCHDIOCESE OF TORORO</p>
          <h1 className="mt-1 text-4xl font-bold text-forest sm:text-5xl">{title}</h1>
          <p className="mt-2 text-base text-muted">{subtitle}</p>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <article className={card}>
          {mark}
          <div className="relative flex items-center">
            <button type="button" onClick={() => onNavigate('dashboard')}
            className={`${focus} group flex min-h-[14rem] min-w-0 flex-1 items-center gap-6 rounded-l-3xl p-9 text-left`}>
              {body(BookOpenIcon, 'Sacraments', 'Record and find baptisms, communions, confirmations and marriages.', `${people.length} baptised members · ${records.length} records`)}
            </button>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
            aria-label={open ? 'Hide the sacraments list' : 'Show the sacraments list'}
            className={`${focus} mr-7 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-forest transition hover:border-forest hover:bg-forest hover:text-white`}>
              <ChevronDownIcon className={`h-5 w-5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          </div>
          {open &&
          <div className="relative mx-6 mb-6 divide-y divide-line border-t border-line pt-2">
              <button type="button" className={row} onClick={() => openSacrament('baptism')}>{dot} Baptism</button>
              <button type="button" className={row} onClick={() => openSacrament('conversion')}>{dot} Conversion</button>
              <button type="button" className={row} onClick={() => openSacrament('communion')}>{dot} First Holy Communion</button>
              <button type="button" className={row} onClick={() => openSacrament('confirmation')}>{dot} Confirmation</button>
              <button type="button" className={row} onClick={() => openSacrament('matrimony')}>{dot} Holy Matrimony</button>
              <button type="button" className={row} onClick={openDocuments}><FolderOpenIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> Documents</button>
              <button type="button" className={row} onClick={() => onNavigate('people')}><UsersIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> People directory</button>
              <button type="button" className={row} onClick={() => onNavigate('records')}><ScrollTextIcon className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> Sacramental records</button>
            </div>}
        </article>

        {linkCard('finance', WalletIcon, 'Finance', 'Quarterly financial returns from each parish.',
        submitted === null ? undefined : `${submitted} ${submitted === 1 ? 'return' : 'returns'} submitted in ${year}`)}
        {linkCard('reports', BarChart3Icon, 'Reports', 'Sacrament, finance and institution reports to view and print.')}
        {linkCard('institutions', BuildingIcon, 'Institutions', 'Catholic schools, health units and seminaries.',
        institutions === null ? undefined : `${institutions} registered`)}
        {isAdmin && linkCard('admin', ShieldCheckIcon, 'Control room', 'Add parishes, approve payments and manage staff access.',
        waiting === null ? undefined : `${waiting} ${waiting === 1 ? 'payment' : 'payments'} waiting`)}
      </div>
    </div>);
}