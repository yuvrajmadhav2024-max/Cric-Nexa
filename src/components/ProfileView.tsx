import { useEffect, useState } from 'react';
import {
  CloudOff,
  Lock,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { PublicAppState, UserPublic, UserRole } from '../shared/types.ts';
import {
  getOfflineQueue,
  syncOfflineQueue,
  type OfflineMutation,
} from '../lib/offlineSync.ts';

interface ProfileViewProps {
  state: PublicAppState;
  currentUser: UserPublic | null;
  onRequireAuth: () => void;
  onSignOut: () => void;
  onOpenAdmin: () => void;
  onStateChanged: () => Promise<void>;
}

const ROLE_CAPABILITIES: {
  role: UserRole;
  title: string;
  summary: string;
}[] = [
  {
    role: 'super_admin',
    title: 'Super Admin',
    summary: 'Full platform control, user role management, rule settings, and record deletion.',
  },
  {
    role: 'team_admin',
    title: 'Team Admin',
    summary: 'Manage club rosters, Playing XI, tournaments, fixtures, and match scorecards.',
  },
  {
    role: 'scorer',
    title: 'Official Scorer',
    summary: 'Record live ball-by-ball deliveries, commentary, wickets, undo, and innings breaks.',
  },
  {
    role: 'coach',
    title: 'Coach',
    summary: 'Edit player profiles, review analytics, and set tactical Playing XI lineups.',
  },
  {
    role: 'player',
    title: 'Player',
    summary: 'View personal career forms, match scorecards, leaderboards, and team schedules.',
  },
];

export function ProfileView({
  state,
  currentUser,
  onRequireAuth,
  onSignOut,
  onOpenAdmin,
  onStateChanged,
}: ProfileViewProps) {
  const [queue, setQueue] = useState<OfflineMutation[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const loadQueue = async () => {
    const items = await getOfflineQueue();
    setQueue(items);
  };

  useEffect(() => {
    loadQueue();
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  const handleManualSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await syncOfflineQueue();
      await loadQueue();
      if (res.synced > 0) await onStateChanged();
      setSyncMsg(
        res.synced > 0
          ? `Synced ${res.synced} queued update${res.synced === 1 ? '' : 's'}.`
          : 'All local records are up to date.',
      );
    } finally {
      setSyncing(false);
    }
  };

  const canManageAdmin =
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'admin' ||
    currentUser?.role === 'team_admin';

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Account Card */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              {currentUser ? (
                <UserCheck className="h-6 w-6" />
              ) : (
                <Lock className="h-6 w-6" />
              )}
            </div>
            <div>
              <div className="text-xs text-emerald-400 font-medium">
                {currentUser
                  ? `Active Role · ${currentUser.role.replace('_', ' ').toUpperCase()}`
                  : 'Public Read-Only Viewer'}
              </div>
              <h2 className="font-display text-xl font-bold text-white">
                {currentUser ? currentUser.name : 'CRICNEXA Account'}
              </h2>
              <p className="text-xs text-slate-400">
                {currentUser
                  ? currentUser.email
                  : state.authStatus.hasAdmin
                    ? 'Sign in with your Super Admin, Team Admin, Scorer, Coach, or Player account.'
                    : 'Claim the primary Super Admin account to manage leagues and live scoring.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canManageAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                <ShieldCheck className="h-4 w-4" />
                Open Admin Console
              </button>
            )}
            {currentUser ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onRequireAuth}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                {!state.authStatus.hasAdmin && !state.authStatus.requiresEnvPasscode
                  ? 'Claim Super Admin'
                  : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Offline & Sync Status */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CloudOff className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Offline Scoring & Cloud Sync
              </h3>
              <p className="text-xs text-slate-400">
                Network: {isOnline ? 'Online' : 'Offline Mode Active'} · Pending queued deliveries:{' '}
                <span className="font-mono font-semibold text-white">{queue.length}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={syncing || !isOnline}
            onClick={handleManualSync}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#060B14] px-4 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40 disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>

        {syncMsg && <p className="text-xs text-emerald-400">{syncMsg}</p>}
      </div>

      {/* Role-Based Access Matrix */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] overflow-hidden">
        <div className="border-b border-white/[0.06] px-5 py-3.5">
          <h3 className="font-display text-sm font-semibold text-white">
            CRICNEXA Role Permissions
          </h3>
        </div>
        <div className="divide-y divide-white/[0.05]">
          {ROLE_CAPABILITIES.map((rc) => {
            const isCurrent =
              currentUser?.role === rc.role ||
              (currentUser?.role === 'admin' && rc.role === 'super_admin');
            return (
              <div
                key={rc.role}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{rc.title}</div>
                  <div className="text-slate-400">{rc.summary}</div>
                </div>
                {isCurrent && (
                  <span className="font-mono text-[11px] font-semibold text-emerald-400">
                    Active Role
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
