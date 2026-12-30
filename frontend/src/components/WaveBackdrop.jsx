import React from 'react';

export function WaveBackdrop({ subtle = false, className = '' }) {
  return (
    <div
      className={`pointer-events-none overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        preserveAspectRatio="none"
      >
        <path
          d="M0,250 C240,140 480,350 760,240 C1040,130 1240,280 1440,190 L1440,420 L0,420 Z"
          fill="currentColor"
          className={subtle ? 'text-[#d6ab7c]/18 dark:text-[#7c431f]/20' : 'text-[#d8a773]/30'}
        />
        <path
          d="M0,315 C260,235 510,395 820,290 C1100,195 1290,340 1440,275 L1440,420 L0,420 Z"
          fill="currentColor"
          className={subtle ? 'text-[#a8622b]/12 dark:text-[#5c2e14]/25' : 'text-[#9d5321]/28'}
        />
      </svg>
    </div>
  );
}

export function HeroClipboardIllustration({ className = 'w-28 h-28' }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g transform="rotate(8 60 60)">
        <rect
          x="26"
          y="20"
          width="68"
          height="84"
          rx="12"
          fill="#FFF8EE"
          stroke="#C87B3E"
          strokeWidth="3.5"
        />
        <rect x="44" y="11" width="32" height="16" rx="6" fill="#934A1A" />
        <circle cx="60" cy="19" r="3" fill="#FFF8EE" />
        <path d="M40 46L45 51L53 41" stroke="#508341" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="59" y="44" width="24" height="5" rx="2.5" fill="#D5B28C" />
        <path d="M40 64L45 69L53 59" stroke="#508341" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="59" y="62" width="24" height="5" rx="2.5" fill="#D5B28C" />
        <circle cx="46" cy="83" r="6" fill="#FDF1E2" stroke="#CF7D24" strokeWidth="2.5" />
        <path d="M46 80V83.5" stroke="#CF7D24" strokeWidth="2" strokeLinecap="round" />
        <circle cx="46" cy="86.2" r="1" fill="#CF7D24" />
        <rect x="59" y="80" width="20" height="5" rx="2.5" fill="#E6CCB0" />
      </g>
    </svg>
  );
}
