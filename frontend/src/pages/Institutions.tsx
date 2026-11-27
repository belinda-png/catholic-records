import React, { useMemo, useState } from 'react';
import { Building2Icon, SearchIcon } from 'lucide-react';
import { ParishSelect } from '../components/ParishSelect';
import { SectionHeader } from '../components/SectionHeader';
import { useUI } from '../contexts/UIContext';
import { institutions } from '../data/institutions';
import { InstitutionType } from '../types/institutions';
import { formatAmount } from '../utils/finance';
import { shortParishName } from '../utils/sacraments';

const types: ('All' | InstitutionType)[] = ['All', 'Primary school', 'Secondary school', 'Vocational institute', 'Seminary', 'Health centre', 'Hospital'];
const isHealth = (t: InstitutionType) => t === 'Health centre' || t === 'Hospital';

export function Institutions() {
  const { selectedParishId } = useUI();
  const [type, setType] = useState<'All' | InstitutionType>('All');
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return institutions.filter(
      (i) =>
        (selectedParishId === 'all' || i.parishId === selectedParishId) &&
        (type === 'All' || i.type === type) &&
        (!q || i.name.toLowerCase().includes(q) || i.head.toLowerCase().includes(q)),
    );
  }, [selectedParishId, type, query]);

  return (
    <div className="space-y-8">
      <SectionHeader
        icon={<Building2Icon className="h-7 w-7" aria-hidden="true" />}
        title="Institutions"
        description="Catholic schools, health units and seminaries founded by the parishes."
        actions={<ParishSelect id="inst-parish" />}
      />

      <section className="rounded-2xl border border-line bg-paper">
        <div className="flex flex-col gap-4 px-4 pt-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="Institution type" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            {types.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={type === t}
                type="button"
                onClick={() => setType(t)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors duration-150 ${type === t ? 'bg-forest font-medium text-white' : 'text-muted hover:bg-cream hover:text-ink'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="relative lg:w-64">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <label htmlFor="inst-search" className="sr-only">Search institutions</label>
            <input
              id="inst-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or head"
              className="w-full rounded-lg border border-line bg-paper py-2 pl-9 pr-3 text-sm outline-none transition-[border-color,box-shadow] duration-150 focus:border-forest-500 focus:ring-2 focus:ring-forest-500/15"
            />
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-muted">No institutions match this selection.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {visible.map((i) => (
              <li key={i.id} className="grid gap-1 px-4 py-4 sm:px-6 md:grid-cols-[2fr_1fr_1fr_1fr] md:items-center md:gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{i.name}</p>
                  <p className="text-xs text-muted">{i.type} · founded {i.founded}</p>
                </div>
                <p className="text-sm text-gold">{shortParishName(i.parishId)}</p>
                <p className="text-sm text-ink/80">{i.head}</p>
                <p className="text-sm tabular-nums text-muted md:text-right">
                  {formatAmount(i.capacity)} {isHealth(i.type) ? 'beds' : 'students'}
                </p>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-line px-4 py-3 text-[11px] text-muted sm:px-6">{visible.length} institutions</div>
      </section>
    </div>
  );
}
