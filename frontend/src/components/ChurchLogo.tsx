import React, { useState } from 'react';

const SOURCES = ['/logo.png', '/icon-192.png'];

export function ChurchLogo({ className = 'h-24 w-24' }: { className?: string }) {
  const [i, setI] = useState(0);

  if (i < SOURCES.length) {
    return <img src={SOURCES[i]} alt="" className={`${className} rounded-full object-cover`} onError={() => setI(i + 1)} />;
  }
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Church logo">
      <circle cx="32" cy="32" r="31" fill="#0f3a2a" />
      <circle cx="32" cy="32" r="27.5" fill="none" stroke="#d9a441" strokeWidth="1.2" />
      <path d="M32 8v12M27.5 12.5h9" stroke="#d9a441" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M21 28l11-8 11 8z" fill="#d9a441" />
      <rect x="22" y="28" width="20" height="20" fill="#f6f3ea" />
      <rect x="13" y="36" width="9" height="12" fill="#f6f3ea" />
      <rect x="42" y="36" width="9" height="12" fill="#f6f3ea" />
      <path d="M28.5 48v-8a3.5 3.5 0 0 1 7 0v8z" fill="#0f3a2a" />
      <circle cx="32" cy="33" r="2.2" fill="#0f3a2a" />
      <path d="M10 48h44" stroke="#d9a441" strokeWidth="1.6" strokeLinecap="round" />
    </svg>);
}