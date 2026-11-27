import React, { useState } from 'react';
import { BarChart3Icon, Building2Icon, PrinterIcon, ScrollTextIcon, WalletIcon } from 'lucide-react';
import { ParishSelect } from '../components/ParishSelect';
import { FinanceReport } from '../components/reports/FinanceReport';
import { InstitutionReport } from '../components/reports/InstitutionReport';
import { SacramentReport } from '../components/reports/SacramentReport';
import { SectionHeader } from '../components/SectionHeader';
import { YearSelect } from '../components/YearSelect';
import { useUI } from '../contexts/UIContext';
import { ReportType } from '../types/records';
import { parishName } from '../utils/sacraments';
import { secondaryButton } from '../utils/styles';

interface ReportsProps {
  reportType: ReportType;
  onReportTypeChange: (type: ReportType) => void;
}

const reportOptions: { type: ReportType; label: string; description: string; icon: typeof WalletIcon }[] = [
  { type: 'sacraments', label: 'Sacraments', description: 'Baptisms, conversions, communions, confirmations and marriages per parish', icon: ScrollTextIcon },
  { type: 'finance', label: 'Finance', description: 'Quarterly income, expenditure and submission status', icon: WalletIcon },
  { type: 'institutions', label: 'Institutions', description: 'Schools, health units and seminaries by type', icon: Building2Icon },
];

export function Reports({ reportType, onReportTypeChange }: ReportsProps) {
  const { selectedParishId } = useUI();
  const [year, setYear] = useState(new Date().getFullYear());
  const active = reportOptions.find((o) => o.type === reportType) ?? reportOptions[0];

  return (
    <div className="space-y-8">
      <SectionHeader icon={<BarChart3Icon className="h-7 w-7" aria-hidden="true" />} title="Reports" description="Choose the report you are looking for." />

      <div role="radiogroup" aria-label="Report type" className="grid gap-3 sm:grid-cols-3 print:hidden">
        {reportOptions.map((o) => {
          const selected = o.type === reportType;
          const Icon = o.icon;
          return (
            <button
              key={o.type}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onReportTypeChange(o.type)}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500/30 ${
                selected ? 'border-forest bg-forest text-white' : 'border-line bg-paper hover:bg-cream'
              }`}
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${selected ? 'bg-white/15 text-gold-bright' : 'bg-gold-soft text-gold'}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className={`block font-semibold ${selected ? 'text-white' : 'text-forest'}`}>{o.label} report</span>
                <span className={`block text-xs ${selected ? 'text-white/75' : 'text-muted'}`}>{o.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <section aria-labelledby="report-title" className="rounded-2xl border border-line bg-paper">
        <div className="flex flex-col gap-4 border-b border-line px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 id="report-title" className="text-lg font-semibold text-forest">{active.label} report{reportType !== 'institutions' ? ` · ${year}` : ''}</h2>
            <p className="text-xs text-muted">{selectedParishId === 'all' ? 'All parishes of Tororo Archdiocese' : parishName(selectedParishId)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <ParishSelect id="report-parish" />
            {reportType !== 'institutions' && <YearSelect id="report-year" value={year} onChange={setYear} />}
            <button type="button" onClick={() => window.print()} className={secondaryButton}>
              <PrinterIcon className="h-4 w-4" /> Print
            </button>
          </div>
        </div>
        <div className="px-4 py-4 sm:px-6">
          {reportType === 'sacraments' && <SacramentReport parishId={selectedParishId} year={year} />}
          {reportType === 'finance' && <FinanceReport parishId={selectedParishId} year={year} />}
          {reportType === 'institutions' && <InstitutionReport parishId={selectedParishId} />}
        </div>
      </section>
    </div>
  );
}
