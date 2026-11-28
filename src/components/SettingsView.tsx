import { useState, type FormEvent } from 'react';
import { Check, Lock, Save } from 'lucide-react';
import type { MatchFormat, PublicAppState, UserPublic } from '../shared/types.ts';
import { apiRequest } from '../lib/api.ts';

interface SettingsViewProps {
  state: PublicAppState;
  currentUser: UserPublic | null;
  onRequireAuth: () => void;
  onStateChanged: () => Promise<void>;
}

export function SettingsView({
  state,
  currentUser,
  onRequireAuth,
  onStateChanged,
}: SettingsViewProps) {
  const [orgName, setOrgName] = useState(state.settings.organizationName);
  const [defaultFormat, setDefaultFormat] = useState<MatchFormat>(
    state.settings.defaultFormat,
  );
  const [defaultOvers, setDefaultOvers] = useState(state.settings.defaultOvers);
  const [wideRuns, setWideRuns] = useState(state.settings.wideRuns);
  const [noBallRuns, setNoBallRuns] = useState(state.settings.noBallRuns);
  const [autoRotate, setAutoRotate] = useState(state.settings.autoRotateStrike);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await apiRequest('/api/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          organizationName: orgName,
          defaultFormat,
          defaultOvers,
          wideRuns,
          noBallRuns,
          autoRotateStrike: autoRotate,
        }),
      });
      await onStateChanged();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Organization & Scoring Rules
            </h2>
            <p className="text-xs text-slate-400">
              Configure default match formats, extra run penalties, and automatic strike rotation.
            </p>
          </div>
          {!isAdmin && (
            <button
              type="button"
              onClick={onRequireAuth}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin Sign In
            </button>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Academy / League Name
            </label>
            <input
              type="text"
              disabled={!isAdmin}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-sm text-white disabled:opacity-60"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Default Match Format
              </label>
              <select
                disabled={!isAdmin}
                value={defaultFormat}
                onChange={(e) => setDefaultFormat(e.target.value as MatchFormat)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-sm text-white disabled:opacity-60"
              >
                <option value="T20">T20</option>
                <option value="T10">T10</option>
                <option value="ODI">ODI</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Default Overs per Innings
              </label>
              <input
                type="number"
                min={1}
                max={50}
                disabled={!isAdmin}
                value={defaultOvers}
                onChange={(e) => setDefaultOvers(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-sm text-white font-mono disabled:opacity-60"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Wide Ball Penalty Runs
              </label>
              <select
                disabled={!isAdmin}
                value={wideRuns}
                onChange={(e) => setWideRuns(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-sm text-white font-mono disabled:opacity-60"
              >
                <option value={1}>1 Run</option>
                <option value={2}>2 Runs</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                No Ball Penalty Runs
              </label>
              <select
                disabled={!isAdmin}
                value={noBallRuns}
                onChange={(e) => setNoBallRuns(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-sm text-white font-mono disabled:opacity-60"
              >
                <option value={1}>1 Run</option>
                <option value={2}>2 Runs</option>
              </select>
            </div>
          </div>

          <label className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#060B14] px-4 py-3 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-white">
                Automatic Strike Rotation
              </div>
              <div className="text-xs text-slate-400">
                Swap striker and non-striker automatically on odd runs and end of over.
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={autoRotate}
              onChange={(e) => setAutoRotate(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}
        {saved && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            <Check className="h-4 w-4" />
            Settings saved successfully.
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving || !isAdmin}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Rules'}
          </button>
        </div>
      </form>
    </div>
  );
}
