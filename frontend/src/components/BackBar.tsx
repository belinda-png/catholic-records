import React from 'react';
import { ArrowLeftIcon } from 'lucide-react';

export function BackBar({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" onClick={onBack}
    className="mb-5 inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-3.5 py-2 text-sm font-medium text-forest transition-colors hover:bg-cream">
      <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" /> Back to {label}
    </button>);
}