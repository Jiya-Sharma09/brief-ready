import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  MailCheck,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { BriefReadyLogo } from './Logo';
import { api } from '../services/api';

export function AuthScreen({ onAuthenticated, onToast, settings }) {
  const [tab, setTab] = useState('login'); // 'login' | 'signup' | 'verify'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingUser, setPendingUser] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const user = await api.login({ email: email.trim(), password });
      onToast?.('Welcome back to BriefReady!', 'success');
      onAuthenticated(user);
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError('Enter your name, valid email, and a password of at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.register({ name: name.trim(), email: email.trim(), password });
      if (res.pendingVerification || !res.user) {
        setPendingUser({ name: name.trim(), email: email.trim() });
        setTab('verify');
        onToast?.('Verification email sent via Resend.', 'info');
      } else {
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err.message || 'Account creation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!pendingUser) return;
    setLoading(true);
    setError('');
    try {
      const user = await api.verifyEmail(pendingUser);
      onToast?.('Email verified — workspace ready!', 'success');
      onAuthenticated(user);
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoEnter = async () => {
    setLoading(true);
    try {
      const user = await api.login({ email: 'priya.nair@freelance.dev', password: 'demo-password' });
      onToast?.('Signed in with demo workspace', 'success');
      onAuthenticated(user);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 relative overflow-hidden bg-[var(--br-bg)]">
      {/* Subtle organic background waves */}
      <svg
        viewBox="0 0 1440 420"
        className="pointer-events-none fixed bottom-0 left-0 right-0 w-full h-64 opacity-70"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,210 C320,100 620,330 980,200 C1220,115 1350,235 1440,180 L1440,420 L0,420 Z"
          fill="#d7aa7b"
          fillOpacity="0.22"
        />
        <path
          d="M0,295 C300,220 580,380 910,275 C1180,190 1320,315 1440,260 L1440,420 L0,420 Z"
          fill="#9d5321"
          fillOpacity="0.2"
        />
      </svg>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-[28px] overflow-hidden br-card-elevated animate-fade-up">
        {/* Left espresso visual panel */}
        <div
          className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between text-[#fff8ef] relative overflow-hidden"
          style={{
            background:
              'linear-gradient(155deg, #6e3616 0%, #4b230e 58%, #311608 100%)',
          }}
        >
          <div
            className="pointer-events-none absolute -right-20 -bottom-20 w-72 h-72 rounded-full blur-3xl opacity-35"
            style={{ background: '#e09b5d' }}
          />
          <div className="relative z-10">
            <BriefReadyLogo variant="light" showTagline />
            <h2 className="mt-9 font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              Turn vague client emails into{' '}
              <span className="text-[#f0bc84]">clear technical scopes.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#f2dbc0]/85">
              Zero-assumption AI parsing cites exact client phrases, catches missing specs before you quote, and drafts your follow-up email in seconds.
            </p>
          </div>

          <div className="relative z-10 mt-8 space-y-2.5">
            <div className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 bg-[#fff8ef]/10 border border-[#f5d5b0]/15">
              <span className="w-7 h-7 rounded-full flex items-center justify-center bg-[#508341] text-white shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div className="text-xs">
                <p className="font-semibold text-[#fff8ef]">Confirmed Requirements</p>
                <p className="text-[#f0d5b5]/80">Exact cited phrases from the client brief</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 bg-[#fff8ef]/10 border border-[#f5d5b0]/15">
              <span className="w-7 h-7 rounded-full flex items-center justify-center bg-[#cf7d24] text-white shrink-0">
                <HelpCircle className="w-4 h-4" />
              </span>
              <div className="text-xs">
                <p className="font-semibold text-[#fff8ef]">Unclear Phrases Flagged</p>
                <p className="text-[#f0d5b5]/80">Catches subjective words like “fast” or “clean”</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 bg-[#fff8ef]/10 border border-[#f5d5b0]/15">
              <span className="w-7 h-7 rounded-full flex items-center justify-center bg-[#c64f3b] text-white shrink-0">
                <XCircle className="w-4 h-4" />
              </span>
              <div className="text-xs">
                <p className="font-semibold text-[#fff8ef]">Missing Details Exposed</p>
                <p className="text-[#f0d5b5]/80">Spots absent budget, tax, roles, or hosting</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-7 pt-5 border-t border-[#f5d5b0]/15 flex items-center gap-2 text-[11px] text-[#f0d5b5]/75">
            <ShieldCheck className="w-4 h-4 text-[#f0bc84]" />
            <span>
              Mode: <strong className="text-[#fff8ef]">{settings?.mode === 'live' ? 'Live Express API' : 'Local Demo Workspace'}</strong>
            </span>
          </div>
        </div>

        {/* Right form panel */}
        <div className="lg:col-span-7 p-7 sm:p-11 flex flex-col justify-center bg-[var(--br-surface)]">
          {tab === 'verify' ? (
            <div className="max-w-md mx-auto w-full text-center py-4">
              <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-[var(--br-primary-soft)] text-[var(--br-primary)] mb-5">
                <MailCheck className="w-8 h-8" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[var(--br-text)]">
                Verify your email
              </h3>
              <p className="mt-2 text-sm text-[var(--br-text-secondary)]">
                We sent a confirmation link via <strong>Resend</strong> to{' '}
                <span className="font-semibold text-[var(--br-primary)]">{pendingUser?.email}</span>.
              </p>

              <div className="mt-6 rounded-2xl p-4 bg-[var(--br-bg-elevated)] border border-[var(--br-border)] text-left text-xs text-[var(--br-text-secondary)]">
                {settings?.mode === 'live'
                  ? 'Open your inbox and click the verification link, or confirm below once verified.'
                  : 'Running in Demo Mode: click below to simulate completing Resend email verification and enter your workspace.'}
              </div>

              {error && (
                <p className="mt-4 text-xs font-medium text-[var(--br-missing-text)] bg-[var(--br-missing-bg)] border border-[var(--br-missing-border)] rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleVerify}
                disabled={loading}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-6 text-sm font-semibold br-btn-primary cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {settings?.mode === 'live' ? "I've Verified — Continue" : 'Simulate Verification & Enter'}
              </button>

              <button
                type="button"
                onClick={() => setTab('login')}
                className="mt-4 text-xs font-medium text-[var(--br-text-muted)] hover:text-[var(--br-primary)] cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <div className="max-w-md mx-auto w-full">
              {/* Segmented tab switcher */}
              <div className="inline-flex p-1 rounded-full bg-[var(--br-surface-soft)] border border-[var(--br-border)] mb-7">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setError('');
                  }}
                  className={`px-5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    tab === 'login'
                      ? 'bg-[var(--br-primary)] text-[#fffaf4] dark:text-[#211913] shadow-sm'
                      : 'text-[var(--br-text-secondary)] hover:text-[var(--br-text)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('signup');
                    setError('');
                  }}
                  className={`px-5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    tab === 'signup'
                      ? 'bg-[var(--br-primary)] text-[#fffaf4] dark:text-[#211913] shadow-sm'
                      : 'text-[var(--br-text-secondary)] hover:text-[var(--br-text)]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--br-text)]">
                {tab === 'login' ? 'Welcome back' : 'Start scoping smarter'}
              </h3>
              <p className="mt-1.5 text-sm text-[var(--br-text-secondary)]">
                {tab === 'login'
                  ? 'Access your saved project briefs and AI analysis history.'
                  : 'Create your freelance workspace with verified email access.'}
              </p>

              <form
                onSubmit={tab === 'login' ? handleLogin : handleSignup}
                className="mt-6 space-y-4"
              >
                {tab === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--br-text-secondary)] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Priya Nair"
                      className="w-full rounded-2xl px-4 py-3 text-sm br-input"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[var(--br-text-secondary)] mb-1.5">
                    Work Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@studio.dev"
                    className="w-full rounded-2xl px-4 py-3 text-sm br-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--br-text-secondary)] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={tab === 'signup' ? 'At least 6 characters' : '••••••••'}
                      className="w-full rounded-2xl px-4 py-3 pr-11 text-sm br-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--br-text-muted)] hover:text-[var(--br-text)] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium text-[var(--br-missing-text)] bg-[var(--br-missing-bg)] border border-[var(--br-missing-border)] rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-6 text-sm font-semibold br-btn-primary cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                  {tab === 'login' ? 'Sign In to Workspace' : 'Create Verified Account'}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3 text-[11px] text-[var(--br-text-muted)]">
                <div className="h-px flex-1 bg-[var(--br-border)]" />
                <span>or preview instantly</span>
                <div className="h-px flex-1 bg-[var(--br-border)]" />
              </div>

              <button
                type="button"
                onClick={handleDemoEnter}
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 px-5 text-xs font-semibold br-btn-secondary cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--br-primary)]" />
                Try Instant Demo Workspace
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
