import React, { useState } from 'react';
import {
  CheckCircle2,
  LogIn,
  Moon,
  RotateCcw,
  Save,
  Server,
  Sparkles,
  Sun,
  User,
  UserRound,
} from 'lucide-react';
import { LENGTH_OPTIONS, TONE_MODES } from '../data/seedData';

export function SettingsView({
  user,
  isGuest = false,
  onOpenAuth,
  settings,
  onSaveSettings,
  darkMode,
  onToggleDarkMode,
  onReplaySplash,
  onResetDemoData,
  onToast,
}) {
  const [apiUrl, setApiUrl] = useState(settings.apiUrl);
  const [mode, setMode] = useState(settings.mode);
  const [defaultTone, setDefaultTone] = useState(settings.defaultTone);
  const [defaultLength, setDefaultLength] = useState(settings.defaultLength);

  const handleSave = (e) => {
    e.preventDefault();
    onSaveSettings({
      apiUrl: apiUrl.trim() || '/api',
      mode,
      defaultTone,
      defaultLength,
    });
    onToast?.('Workspace settings saved.', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--br-text)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--br-text-secondary)] mt-0.5">
          Manage your backend API connection, default email draft preferences, and workspace theme.
        </p>
      </div>

      {/* Account Card */}
      <div className="rounded-[24px] p-5 sm:p-6 br-card flex flex-wrap items-center justify-between gap-4">
        {isGuest ? (
          <>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[var(--br-surface-soft)] text-[var(--br-primary)]">
                <UserRound className="w-6 h-6" />
              </div>
              <div>
                <p className="font-display text-base font-bold text-[var(--br-text)]">
                  Guest Session
                </p>
                <p className="text-xs text-[var(--br-text-muted)] mt-0.5">
                  Temporary workspace · History is not saved
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth?.('signup')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold br-btn-primary cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In / Create Account
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[var(--br-primary)] text-[#fffaf4] dark:text-[#211913] text-lg font-bold">
                {(user?.username || user?.name || 'U').charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-base font-bold text-[var(--br-text)]">
                    {user?.username || user?.name || 'Freelance Developer'}
                  </p>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--br-confirmed-bg)] text-[var(--br-confirmed-text)] border border-[var(--br-confirmed-border)]">
                    <CheckCircle2 className="w-3 h-3" /> Signed In
                  </span>
                </div>
                <p className="text-xs text-[var(--br-text-muted)] mt-0.5">{user?.email}</p>
              </div>
            </div>
            <User className="w-5 h-5 text-[var(--br-text-muted)] hidden sm:block" />
          </>
        )}
      </div>

      {/* Backend & Defaults Form */}
      <form onSubmit={handleSave} className="rounded-[24px] p-5 sm:p-6 br-card space-y-5">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-[var(--br-primary-soft)] text-[var(--br-primary)]">
            <Server className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-[var(--br-text)]">
              Backend Connection
            </h2>
            <p className="text-xs text-[var(--br-text-muted)]">
              Switch to Live Express API once Node.js, PostgreSQL, and Gemini routes are running.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode('demo')}
            className={`text-left rounded-2xl p-4 border transition cursor-pointer ${
              mode === 'demo'
                ? 'bg-[var(--br-primary-soft)] border-[var(--br-primary)]'
                : 'bg-[var(--br-bg-elevated)] border-[var(--br-border)]'
            }`}
          >
            <p className="text-sm font-bold text-[var(--br-text)]">Demo Mode (Local)</p>
            <p className="text-xs text-[var(--br-text-secondary)] mt-1">
              Runs zero-assumption parsing and persists history in browser storage.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode('live')}
            className={`text-left rounded-2xl p-4 border transition cursor-pointer ${
              mode === 'live'
                ? 'bg-[var(--br-primary-soft)] border-[var(--br-primary)]'
                : 'bg-[var(--br-bg-elevated)] border-[var(--br-border)]'
            }`}
          >
            <p className="text-sm font-bold text-[var(--br-text)]">Live API Mode</p>
            <p className="text-xs text-[var(--br-text-secondary)] mt-1">
              Connects to Express + PostgreSQL + Gemini API + Resend endpoints.
            </p>
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--br-text-secondary)] mb-1.5">
            API Base URL
          </label>
          <input
            type="text"
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            placeholder="https://brief-ready-rl53.onrender.com/api"
            className="w-full rounded-2xl px-4 py-2.5 text-sm br-input font-mono-code"
          />
        </div>

        <div className="pt-4 border-t border-[var(--br-border)] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--br-text-secondary)] mb-2">
              Default Email Tone
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TONE_MODES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDefaultTone(t.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    defaultTone === t.id
                      ? 'br-btn-primary text-[#fffaf4]'
                      : 'br-btn-secondary'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--br-text-secondary)] mb-2">
              Default Email Length
            </label>
            <div className="flex flex-wrap gap-1.5">
              {LENGTH_OPTIONS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setDefaultLength(l.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    defaultLength === l.id
                      ? 'br-btn-primary text-[#fffaf4]'
                      : 'br-btn-secondary'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold br-btn-primary cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </div>
      </form>

      {/* Appearance & Demo Actions */}
      <div className="rounded-[24px] p-5 sm:p-6 br-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[var(--br-text)]">Theme</p>
            <p className="text-xs text-[var(--br-text-muted)]">
              Toggle between Warm Cream Light and Espresso Dark modes.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {darkMode ? 'Warm Light' : 'Espresso Dark'}
          </button>
        </div>

        <div className="h-px bg-[var(--br-border)]" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[var(--br-text)]">Splash Screen & Sample Data</p>
            <p className="text-xs text-[var(--br-text-muted)]">
              Replay the BriefReady intro splash screen{!isGuest ? ' or restore starter demo briefs.' : '.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReplaySplash}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--br-primary)]" /> Replay Splash
            </button>
            {!isGuest && (
              <button
                type="button"
                onClick={onResetDemoData}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Samples
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
