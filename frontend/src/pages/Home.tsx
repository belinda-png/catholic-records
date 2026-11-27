import React, { ReactNode } from 'react';
import { ArrowRightIcon, BarChart3Icon, Building2Icon, ChurchIcon, FolderOpenIcon, ScrollTextIcon, UsersIcon, WalletIcon } from 'lucide-react';
import { SacramentIcon } from '../components/SacramentIcon';
import { useFinance } from '../contexts/FinanceContext';
import { useRecords } from '../contexts/RecordsContext';
import { useUI } from '../contexts/UIContext';
import { institutions } from '../data/institutions';
import { parishes } from '../data/parishes';
import { quarters } from '../data/quarters';
import { sacraments } from '../data/sacraments';
import { Quarter } from '../types/finance';
import { AppView, ReportType } from '../types/records';
import { toneClass } from '../utils/sacraments';

interface HomeProps {
  onNavigate: (view: AppView) => void;
  onOpenQuarter: (quarter: Quarter) => void;
  onOpenReport: (type: ReportType) => void;
}

const linkTile =
  'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-ink transition-colors duration-150 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500/30';

function ModuleCard({ icon, title, description, stat, onOpen, children }: { icon: ReactNode; title: string; description: string; stat: string; onOpen: () => void; children: ReactNode }) {
  return (
    <article className="flex flex-col rounded-2xl border border-line bg-paper">
      <div className="flex items-start gap-4 border-b border-line p-5 sm:p-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-forest text-gold-bright">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold text-forest">{title}</h2>
          <p className="text-sm text-muted">{description}</p>
          <p className="mt-2 text-xs font-medium text-gold">{stat}</p>
        </div>
        <button type="button" onClick={onOpen} aria-label={`Open ${title}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-forest transition-colors duration-150 hover:border-forest hover:bg-forest hover:text-white">
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 p-3 sm:p-4">{children}</div>
    </article>
  );
}

export function Home({ onNavigate, onOpenQuarter, onOpenReport }: HomeProps) {
  const { people, records, documents } = useRecords();
  const { returns } = useFinance();
  const { openSacrament, openDocuments } = useUI();
  const year = new Date().getFullYear();
  const submitted = returns.filter((r) => r.year === year && r.status === 'submitted').length;

  return (
    <div className="space-y-8">
      <header className="flex items-start gap-4">
        <span className="hidden h-16 w-16 shrink-0 place-items-center rounded-full bg-gold-soft text-gold sm:grid">
          <ChurchIcon className="h-7 w-7" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-gold">TORORO ARCHDIOCESE</p>
          <h1 className="text-3xl font-semibold tracking-tight text-forest sm:text-4xl">Archdiocese Records</h1>
          <p className="mt-1 text-sm text-muted">Sacraments, finance, reports and institutions for all {parishes.length} parishes, in one place.</p>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <ModuleCard
          icon={<ScrollTextIcon className="h-6 w-6" aria-hidden="true" />}
          title="Sacraments"
          description="Record and find baptisms, communions, confirmations and marriages."
          stat={`${people.length} baptised members · ${records.length} records`}
          onOpen={() => onNavigate('dashboard')}
        >
          <div className="grid grid-cols-2 gap-1">
            {sacraments.map((s) => (
              <button key={s.type} type="button" onClick={() => openSacrament(s.type)} className={linkTile}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${toneClass(s.type)}`}>
                  <SacramentIcon type={s.type} className="h-4 w-4" />
                </span>
                <span className="truncate">{s.label}</span>
              </button>
            ))}
            <button type="button" onClick={openDocuments} className={linkTile}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold"><FolderOpenIcon className="h-4 w-4" aria-hidden="true" /></span>
              <span className="truncate">Documents <span className="text-muted">· {documents.length}</span></span>
            </button>
            <button type="button" onClick={() => onNavigate('people')} className={linkTile}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-forest"><UsersIcon className="h-4 w-4" aria-hidden="true" /></span>
              <span className="truncate">People directory</span>
            </button>
            <button type="button" onClick={() => onNavigate('records')} className={linkTile}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-forest"><ScrollTextIcon className="h-4 w-4" aria-hidden="true" /></span>
              <span className="truncate">Sacramental records</span>
            </button>
          </div>
        </ModuleCard>

        <ModuleCard
          icon={<WalletIcon className="h-6 w-6" aria-hidden="true" />}
          title="Finance"
          description="Quarterly financial returns from each parish."
          stat={`${submitted} returns submitted in ${year}`}
          onOpen={() => onNavigate('finance')}
        >
          <div className="grid grid-cols-2 gap-2">
            {quarters.map((q) => (
              <button
                key={q.quarter}
                type="button"
                onClick={() => onOpenQuarter(q.quarter)}
                className="flex flex-col rounded-xl border border-line px-4 py-3.5 text-left transition-colors duration-150 hover:border-forest/40 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500/30"
              >
                <span className="text-xs font-semibold text-gold">Q{q.quarter}</span>
                <span className="font-semibold text-forest">{q.name}</span>
                <span className="text-xs text-muted">{q.range}</span>
              </button>
            ))}
          </div>
        </ModuleCard>

        <ModuleCard
          icon={<BarChart3Icon className="h-6 w-6" aria-hidden="true" />}
          title="Reports"
          description="Select which report you are looking for."
          stat="Sacraments · Finance · Institutions"
          onOpen={() => onNavigate('reports')}
        >
          <div className="space-y-1">
            {[
              { type: 'sacraments' as ReportType, label: 'Sacraments report', hint: 'Counts per parish for the year', icon: <ScrollTextIcon className="h-4 w-4" aria-hidden="true" /> },
              { type: 'finance' as ReportType, label: 'Finance report', hint: 'Income & expenditure by quarter', icon: <WalletIcon className="h-4 w-4" aria-hidden="true" /> },
              { type: 'institutions' as ReportType, label: 'Institutions report', hint: 'Schools, health units, seminaries', icon: <Building2Icon className="h-4 w-4" aria-hidden="true" /> },
            ].map((r) => (
              <button key={r.type} type="button" onClick={() => onOpenReport(r.type)} className={`${linkTile} w-full`}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-forest">{r.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{r.label}</span>
                  <span className="block truncate text-xs text-muted">{r.hint}</span>
                </span>
                <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              </button>
            ))}
          </div>
        </ModuleCard>

        <ModuleCard
          icon={<Building2Icon className="h-6 w-6" aria-hidden="true" />}
          title="Institutions"
          description="Catholic schools, health units and seminaries."
          stat={`${institutions.length} institutions across the archdiocese`}
          onOpen={() => onNavigate('institutions')}
        >
          <ul className="divide-y divide-line">
            {institutions.slice(0, 4).map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <span className="truncate text-ink">{i.name}</span>
                <span className="shrink-0 text-xs text-muted">{i.type}</span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onNavigate('institutions')} className="mt-1 inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-forest hover:text-gold">
            View all institutions <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>
        </ModuleCard>
      </div>
    </div>
  );
}
