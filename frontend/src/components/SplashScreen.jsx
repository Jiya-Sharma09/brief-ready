import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { BriefReadyMark } from './Logo';

export function SplashScreen({ onComplete }) {
  const [exiting, setExiting] = useState(false);

  const triggerExit = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(onComplete, 420);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      triggerExit();
    }, 2400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 22% 18%, #fdf7ef 0%, #f4e4d0 48%, #e4c4a1 100%)',
      }}
    >
      {/* Decorative organic waves */}
      <svg
        viewBox="0 0 1440 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute bottom-0 left-0 right-0 w-full h-56 sm:h-72 opacity-80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,190 C280,70 520,280 860,150 C1140,45 1300,200 1440,120 L1440,360 L0,360 Z"
          fill="#d2a173"
          fillOpacity="0.28"
        />
        <path
          d="M0,255 C320,170 600,320 960,210 C1200,140 1350,240 1440,205 L1440,360 L0,360 Z"
          fill="#b37442"
          fillOpacity="0.22"
        />
      </svg>

      {/* Top right warm orb */}
      <div
        className="pointer-events-none absolute -top-28 -right-28 w-96 h-96 rounded-full blur-3xl opacity-45"
        style={{ background: '#e7bc8f' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full blur-3xl opacity-35"
        style={{ background: '#d49a68' }}
      />

      {/* Main centered splash content */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-xl">
        <div className="relative mb-7">
          <div className="absolute inset-0 rounded-3xl bg-[#c8864c]/25 animate-pulse-ring" />
          <div
            className="relative flex items-center justify-center w-24 h-24 rounded-3xl border border-[#d6b28e]/65 shadow-xl animate-float-slow"
            style={{
              background:
                'linear-gradient(145deg, rgba(255,252,247,0.92) 0%, rgba(242,223,200,0.88) 100%)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <BriefReadyMark className="w-14 h-14 drop-shadow-sm" variant="warm" />
          </div>
        </div>

        <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-[#3d2314] animate-fade-up">
          Brief<span className="text-[#9e5420]">Ready</span>
        </h1>

        <p
          className="mt-3 text-base sm:text-lg text-[#6f4c35] font-medium animate-fade-up"
          style={{ animationDelay: '110ms' }}
        >
          From vague requests to clear project briefs
        </p>

        {/* Three signature pillar pills */}
        <div
          className="mt-7 flex flex-wrap items-center justify-center gap-2.5 animate-fade-up"
          style={{ animationDelay: '220ms' }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold bg-[#eaf3e6] text-[#2f5425] border border-[#bfd9b6] shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#508341]" /> Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold bg-[#fdf1e2] text-[#7b460c] border border-[#edd0ab] shadow-xs">
            <HelpCircle className="w-3.5 h-3.5 text-[#cf7d24]" /> Unclear
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold bg-[#fbe8e3] text-[#7d281b] border border-[#ecbfb4] shadow-xs">
            <XCircle className="w-3.5 h-3.5 text-[#c64f3b]" /> Missing
          </span>
        </div>

        {/* Loading bar */}
        <div
          className="mt-9 w-56 h-1.5 rounded-full bg-[#8c5228]/15 overflow-hidden animate-fade-up"
          style={{ animationDelay: '280ms' }}
        >
          <div
            className="h-full rounded-full animate-splash-progress"
            style={{
              background: 'linear-gradient(90deg, #d79a62 0%, #9a511e 100%)',
            }}
          />
        </div>

        <button
          type="button"
          onClick={triggerExit}
          className="mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-[#5a321a] border border-[#cda882] bg-[#fffaf3]/80 hover:bg-[#fffaf3] transition shadow-xs cursor-pointer animate-fade-up"
          style={{ animationDelay: '350ms' }}
        >
          Enter Workspace <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
