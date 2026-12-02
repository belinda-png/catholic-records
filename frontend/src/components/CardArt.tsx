import React, { useState } from 'react';
import { ChurchLogo } from './ChurchLogo';

// The single church image used by every card. Change this one line if your file has another name.
export const CHURCH_IMAGE = '/church.jpg';

export function CardArt({ className = 'h-28', logo = true }: { className?: string; logo?: boolean }) {
  const [ok, setOk] = useState(true);
  return (
    <div className={`relative w-full shrink-0 overflow-hidden bg-forest ${className}`} aria-hidden="true">
      {ok && <img src={CHURCH_IMAGE} alt="" loading="lazy" onError={() => setOk(false)} className="absolute inset-0 h-full w-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-t from-forest/70 via-forest/10 to-transparent" />
      {logo && <ChurchLogo className="absolute bottom-3 left-4 h-11 w-11 rounded-full shadow ring-2 ring-white/80" />}
    </div>);
}