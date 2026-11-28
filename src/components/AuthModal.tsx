import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import type { PublicAppState, UserPublic } from '../shared/types.ts';
import { bootstrapAdmin, loginUser, setAuthToken } from '../lib/api.ts';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  authStatus: PublicAppState['authStatus'];
  onAuthenticated: (user: UserPublic) => void;
}

export function AuthModal({
  open,
  onClose,
  authStatus,
  onAuthenticated,
}: AuthModalProps) {
  const isFirstRunSetup = !authStatus.hasAdmin && !authStatus.requiresEnvPasscode;

  const [mode, setMode] = useState<'claim' | 'login'>(
    isFirstRunSetup ? 'claim' : 'login',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const activeMode = isFirstRunSetup && mode === 'claim' ? 'claim' : 'login';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        activeMode === 'claim'
          ? await bootstrapAdmin({ name, email, password })
          : await loginUser({ email, password });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0B1220] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              {activeMode === 'claim' ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h2 id="auth-modal-title" className="font-display text-lg font-semibold text-white">
                {activeMode === 'claim' ? 'Claim Super Admin Account' : 'Sign In to CRICNEXA'}
              </h2>
              <p className="text-xs text-slate-400">
                {activeMode === 'claim'
                  ? 'First-run setup: create the Super Admin login for scoring and league management.'
                  : authStatus.requiresEnvPasscode
                    ? 'Enter your CRICNEXA email/password or server admin passcode.'
                    : 'Sign in with your Super Admin, Team Admin, Scorer, Coach, or Player account.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Close sign in dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isFirstRunSetup && (
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-[#060B14] p-1 border border-white/[0.06]">
            <button
              type="button"
              onClick={() => setMode('claim')}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                activeMode === 'claim'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              First-Run Setup
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                activeMode === 'login'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Existing Login
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {activeMode === 'claim' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="League Director"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          {(!authStatus.requiresEnvPasscode || activeMode === 'claim' || email.length > 0) && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address {authStatus.requiresEnvPasscode && activeMode === 'login' ? '(Optional for Admin Passcode)' : ''}
              </label>
              <input
                type="email"
                required={!authStatus.requiresEnvPasscode || activeMode === 'claim'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="coach@academy.org"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {authStatus.requiresEnvPasscode && activeMode === 'login' ? 'Password or Admin Passcode' : 'Password'}
            </label>
            <input
              type="password"
              required
              minLength={activeMode === 'claim' ? 6 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
            >
              {submitting
                ? 'Verifying...'
                : activeMode === 'claim'
                  ? 'Create Admin & Sign In'
                  : 'Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
