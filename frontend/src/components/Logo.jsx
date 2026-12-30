import React from 'react';

export function BriefReadyMark({ className = 'w-8 h-8', variant = 'warm' }) {
  const fills =
    variant === 'light'
      ? ['#fff8ef', '#f3d9ba', '#e5b37c']
      : ['#c87b3e', '#934a1a', '#5a2b10'];

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 4.5L35 12.5L20 20.5L5 12.5L20 4.5Z"
        fill={fills[0]}
      />
      <path
        d="M5 19.5L20 27.5L35 19.5L31.4 17.6L20 23.7L8.6 17.6L5 19.5Z"
        fill={fills[1]}
      />
      <path
        d="M5 26.5L20 34.5L35 26.5L31.4 24.6L20 30.7L8.6 24.6L5 26.5Z"
        fill={fills[2]}
      />
    </svg>
  );
}

export function BriefReadyLogo({ size = 'md', variant = 'warm', showTagline = false }) {
  const markSize = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-lg' : 'text-xl';
  const textColor = variant === 'light' ? 'text-[#fff8ef]' : 'text-[var(--br-text)]';
  const tagColor = variant === 'light' ? 'text-[#f2d6b6]/90' : 'text-[var(--br-text-muted)]';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <BriefReadyMark className={`${markSize} shrink-0`} variant={variant} />
      <div className="leading-tight">
        <span className={`font-display font-extrabold tracking-tight ${textSize} ${textColor}`}>
          Brief<span className={variant === 'light' ? 'text-[#f0bc84]' : 'text-[var(--br-primary)]'}>Ready</span>
        </span>
        {showTagline && (
          <p className={`text-xs font-medium mt-0.5 ${tagColor}`}>
            Zero-assumption requirement scoping
          </p>
        )}
      </div>
    </div>
  );
}
