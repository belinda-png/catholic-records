import React from 'react';
import { BarChart3Icon, BookOpenIcon, UsersIcon, WalletIcon } from 'lucide-react';
import { getUser } from '../auth';
import { useUI } from '../contexts/UIContext';
import { AppView } from '../types/records';

const cards: { view: AppView; title: string; text: string; Icon: typeof UsersIcon }[] = [
  { view: 'dashboard', title: 'Sacraments', text: 'Baptism, conversion, first holy communion, confirmation and marriage records', Icon: BookOpenIcon },
  { view: 'finance', title: 'Finance', text: 'Quarterly financial returns: income, expenditure and balances', Icon: WalletIcon },
  { view: 'reports', title: 'Reports', text: 'Sacrament and finance reports for one parish or all parishes', Icon: BarChart3Icon },
  { view: 'people', title: 'People directory', text: 'Search everyone baptised in the register', Icon: UsersIcon }
];

export function Home({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const user = getUser();
  const { isStaff } = useUI();
  const title = isStaff && user?.parish_name ? user.parish_name : 'Archdiocese of Tororo';

  return (
    <div className="space-y-10">
      <header className="pt-4 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-gold">ARCHDIOCESE OF <TORORO></TORORO></p>
        <h1 className="mt-2 text-3xl font-bold text-forest sm:text-5xl">{title}</h1>
        {user?.full_name && <p className="mt-3 text-sm text-muted">Welcome, {user.full_name}</p>}
      </header>

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2">
        {cards.map(({ view, title: t, text, Icon }) =>
        <button
          key={view}
          type="button"
          onClick={() => onNavigate(view)}
          className="group flex flex-col rounded-2xl border border-line bg-paper p-6 text-left transition hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500/30">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-sage text-sage-ink group-hover:bg-forest group-hover:text-white">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="mt-5 text-xl font-semibold text-forest">{t}</span>
            <span className="mt-1 text-sm text-muted">{text}</span>
          </button>
        )}
      </div>
    </div>);
}
