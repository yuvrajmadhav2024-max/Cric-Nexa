import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  MatchFormat,
  PlayerRole,
  PublicAppState,
  TournamentStatus,
  UserPublic,
  UserRole,
} from '../shared/types.ts';
import { apiRequest } from '../lib/api.ts';

interface AdminViewProps {
  state: PublicAppState;
  currentUser: UserPublic | null;
  onRequireAuth: () => void;
  onStateChanged: () => Promise<void>;
}

type AdminTab = 'players' | 'teams' | 'tournaments' | 'matches' | 'users';

export function AdminView({
  state,
  currentUser,
  onRequireAuth,
  onStateChanged,
}: AdminViewProps) {
  const [tab, setTab] = useState<AdminTab>('players');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    endpoint: string;
    label: string;
  } | null>(null);

  // Player Form
  const [pName, setPName] = useState('');
  const [pJersey, setPJersey] = useState('10');
  const [pAge, setPAge] = useState('');
  const [pTeam, setPTeam] = useState(state.teams[0]?.id ?? '');
  const [pRole, setPRole] = useState<PlayerRole>('Batsman');
  const [pBatStyle, setPBatStyle] = useState('Right-hand bat');
  const [pBowlStyle, setPBowlStyle] = useState('Right-arm medium');
  const [pDescription, setPDescription] = useState('');

  // Team Form
  const [tName, setTName] = useState('');
  const [tShort, setTShort] = useState('');
  const [tCity, setTCity] = useState('');
  const [tColor, setTColor] = useState('#10b981');

  // Tournament Form
  const [trName, setTrName] = useState('');
  const [trSeason, setTrSeason] = useState('2026-27 Season');
  const [trFormat, setTrFormat] = useState<MatchFormat>('T20');
  const [trStatus, setTrStatus] = useState<TournamentStatus>('ongoing');
  const [trTeams, setTrTeams] = useState<string[]>(state.teams.map((t) => t.id));

  // Match Edit Form
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [editResult, setEditResult] = useState('');
  const [editPotm, setEditPotm] = useState('');

  // Users List (Admin only)
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState<UserRole>('scorer');

  const isSuperAdmin =
    currentUser?.role === 'super_admin' || currentUser?.role === 'admin';
  const isAdmin = isSuperAdmin || currentUser?.role === 'team_admin';

  useEffect(() => {
    if (isAdmin && tab === 'users') {
      apiRequest<{ users: UserPublic[] }>('/api/admin/users')
        .then((res) => setUsers(res.users))
        .catch(() => {});
    }
  }, [isAdmin, tab]);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-white/[0.08] bg-[#0B1220] p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="font-display text-xl font-semibold text-white">
          Administrator Access Required
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          {currentUser
            ? `You are currently signed in as ${currentUser.name} (${currentUser.role.replace('_', ' ')}). Super Admins and Team Admins can manage rosters, tournaments, and scorecards.`
            : 'Sign in with a Super Admin or Team Admin account (or complete first-run admin setup) to manage players, teams, tournaments, matches, and scorer accounts.'}
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
        >
          <ShieldCheck className="h-4 w-4" />
          {!state.authStatus.hasAdmin && !state.authStatus.requiresEnvPasscode
            ? 'Claim Primary Admin Account'
            : 'Sign In as Administrator'}
        </button>
      </div>
    );
  }

  const runMutation = async (fn: () => Promise<void>, successText: string) => {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      await fn();
      setMessage(successText);
      await onStateChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPlayer = (e: FormEvent) => {
    e.preventDefault();
    runMutation(async () => {
      await apiRequest('/api/players', {
        method: 'POST',
        body: JSON.stringify({
          name: pName,
          jerseyNumber: Number(pJersey),
          age: pAge ? Number(pAge) : undefined,
          teamId: pTeam,
          role: pRole,
          battingStyle: pBatStyle,
          bowlingStyle: pBowlStyle,
          description: pDescription || undefined,
        }),
      });
      setPName('');
      setPAge('');
      setPDescription('');
    }, 'Player added to squad.');
  };

  const handleAddTeam = (e: FormEvent) => {
    e.preventDefault();
    runMutation(async () => {
      await apiRequest('/api/teams', {
        method: 'POST',
        body: JSON.stringify({
          name: tName,
          shortName: tShort,
          city: tCity,
          primaryColor: tColor,
        }),
      });
      setTName('');
      setTShort('');
      setTCity('');
    }, 'Team registered.');
  };

  const handleAddTournament = (e: FormEvent) => {
    e.preventDefault();
    runMutation(async () => {
      await apiRequest('/api/tournaments', {
        method: 'POST',
        body: JSON.stringify({
          name: trName,
          season: trSeason,
          format: trFormat,
          status: trStatus,
          teamIds: trTeams,
        }),
      });
      setTrName('');
    }, 'Tournament created.');
  };

  const handleAddUser = (e: FormEvent) => {
    e.preventDefault();
    runMutation(async () => {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: uName,
          email: uEmail,
          password: uPassword,
          role: uRole,
        }),
      });
      setUName('');
      setUEmail('');
      setUPassword('');
      const refreshed = await apiRequest<{ users: UserPublic[] }>('/api/admin/users');
      setUsers(refreshed.users);
    }, 'User account created.');
  };

  const teamsMap = new Map(state.teams.map((t) => [t.id, t]));

  return (
    <div className="space-y-6">
      {/* Admin Summary Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Registered Players', String(state.players.length)],
          ['Active Teams', String(state.teams.length)],
          ['Tournaments', String(state.tournaments.length)],
          ['Recorded Matches', String(state.matches.length)],
        ].map(([lbl, val]) => (
          <div
            key={lbl}
            className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-4"
          >
            <div className="text-xs text-slate-400">{lbl}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
              {val}
            </div>
          </div>
        ))}
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-1.5 w-fit">
        {(
          [
            ['players', 'Players'],
            ['teams', 'Teams & XI'],
            ['tournaments', 'Tournaments'],
            ['matches', 'Matches & Scorecards'],
            ['users', 'Users & Roles'],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              tab === key
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <Check className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Manage Players */}
      {tab === 'players' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddPlayer}
            className="lg:col-span-4 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-3.5 h-fit"
          >
            <h3 className="font-display text-base font-semibold text-white">
              Add New Player
            </h3>
            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Player full name"
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
            />
            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="number"
                required
                min={0}
                max={999}
                value={pJersey}
                onChange={(e) => setPJersey(e.target.value)}
                placeholder="Jersey #"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-xs text-white font-mono"
              />
              <input
                type="number"
                min={10}
                max={65}
                value={pAge}
                onChange={(e) => setPAge(e.target.value)}
                placeholder="Age"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-xs text-white font-mono"
              />
              <select
                value={pRole}
                onChange={(e) => setPRole(e.target.value as PlayerRole)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-2.5 py-2.5 text-xs text-white"
              >
                <option value="Batsman">Batsman</option>
                <option value="Bowler">Bowler</option>
                <option value="All-rounder">All-rounder</option>
                <option value="Wicketkeeper">Wicketkeeper</option>
              </select>
            </div>
            <select
              value={pTeam}
              onChange={(e) => setPTeam(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-xs text-white"
            >
              {state.teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={pBatStyle}
              onChange={(e) => setPBatStyle(e.target.value)}
              placeholder="Batting style"
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
            />
            <input
              type="text"
              value={pBowlStyle}
              onChange={(e) => setPBowlStyle(e.target.value)}
              placeholder="Bowling style"
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
            />
            <textarea
              rows={2}
              value={pDescription}
              onChange={(e) => setPDescription(e.target.value)}
              placeholder="Player profile summary (optional)"
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2 text-xs text-white resize-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Register Player
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-white/[0.07] bg-[#0B1220] overflow-hidden">
            <div className="border-b border-white/[0.06] px-5 py-3.5">
              <h3 className="font-display text-sm font-semibold text-white">
                Player Registry ({state.players.length})
              </h3>
            </div>
            <div className="divide-y divide-white/[0.05] max-h-[540px] overflow-y-auto">
              {state.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-white">
                      #{p.jerseyNumber} {p.name}
                    </div>
                    <div className="text-slate-400">
                      {p.role} · {teamsMap.get(p.teamId)?.name ?? 'No Team'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        endpoint: `/api/players/${p.id}`,
                        label: `Delete player "${p.name}"?`,
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    aria-label={`Delete ${p.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Manage Teams */}
      {tab === 'teams' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddTeam}
            className="lg:col-span-4 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-3.5 h-fit"
          >
            <h3 className="font-display text-base font-semibold text-white">
              Create New Team
            </h3>
            <input
              type="text"
              required
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              placeholder="Team Name (e.g. Northern Knights)"
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                maxLength={5}
                value={tShort}
                onChange={(e) => setTShort(e.target.value.toUpperCase())}
                placeholder="Code (e.g. NKT)"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white font-mono"
              />
              <input
                type="color"
                value={tColor}
                onChange={(e) => setTColor(e.target.value)}
                aria-label="Team Accent Color"
                className="h-[38px] w-full rounded-xl border border-white/10 bg-[#060B14] p-1"
              />
            </div>
            <input
              type="text"
              value={tCity}
              onChange={(e) => setTCity(e.target.value)}
              placeholder="Home City / Ground"
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Create Team
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {state.teams.map((t) => {
              const squad = state.players.filter((p) => p.teamId === t.id);
              return (
                <div
                  key={t.id}
                  className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-display text-base font-semibold text-white">
                        {t.name} ({t.shortName})
                      </div>
                      <div className="text-xs text-slate-400">
                        {t.city} · {squad.length} squad players
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          endpoint: `/api/teams/${t.id}`,
                          label: `Delete team "${t.name}"?`,
                        })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Captain
                      </label>
                      <select
                        value={t.captainId ?? ''}
                        onChange={(e) =>
                          runMutation(
                            () =>
                              apiRequest(`/api/teams/${t.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ captainId: e.target.value || null }),
                              }),
                            'Captain updated.',
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
                      >
                        <option value="">Unassigned</option>
                        {squad.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Vice-Captain
                      </label>
                      <select
                        value={t.viceCaptainId ?? ''}
                        onChange={(e) =>
                          runMutation(
                            () =>
                              apiRequest(`/api/teams/${t.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  viceCaptainId: e.target.value || null,
                                }),
                              }),
                            'Vice-captain updated.',
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
                      >
                        <option value="">Unassigned</option>
                        {squad.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Playing XI Toggle */}
                  {squad.length > 0 && (
                    <div className="border-t border-white/[0.06] pt-3">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                        <span>Playing XI Selection</span>
                        <span className="font-mono text-emerald-400 tabular-nums">
                          {t.playingXiIds.length}/11 selected
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {squad.map((p) => {
                          const inXi = t.playingXiIds.includes(p.id);
                          return (
                            <label
                              key={p.id}
                              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] cursor-pointer border ${
                                inXi
                                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                                  : 'border-white/[0.05] bg-[#060B14] text-slate-400'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={inXi}
                                onChange={() => {
                                  const nextXi = inXi
                                    ? t.playingXiIds.filter((id) => id !== p.id)
                                    : t.playingXiIds.length < 11
                                      ? [...t.playingXiIds, p.id]
                                      : t.playingXiIds;
                                  runMutation(
                                    () =>
                                      apiRequest(`/api/teams/${t.id}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({ playingXiIds: nextXi }),
                                      }),
                                    'Playing XI updated.',
                                  );
                                }}
                                className="accent-emerald-500"
                              />
                              <span className="truncate">
                                #{p.jerseyNumber} {p.name}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manage Tournaments */}
      {tab === 'tournaments' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddTournament}
            className="lg:col-span-5 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-3.5 h-fit"
          >
            <h3 className="font-display text-base font-semibold text-white">
              Create Tournament
            </h3>
            <input
              type="text"
              required
              value={trName}
              onChange={(e) => setTrName(e.target.value)}
              placeholder="Tournament Name"
              className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
            />
            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="text"
                value={trSeason}
                onChange={(e) => setTrSeason(e.target.value)}
                placeholder="Season"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
              />
              <select
                value={trFormat}
                onChange={(e) => setTrFormat(e.target.value as MatchFormat)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-2.5 py-2 text-xs text-white"
              >
                <option value="T20">T20</option>
                <option value="T10">T10</option>
                <option value="ODI">ODI</option>
              </select>
              <select
                value={trStatus}
                onChange={(e) => setTrStatus(e.target.value as TournamentStatus)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-2.5 py-2 text-xs text-white"
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 mb-1.5">
                Participating Teams
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {state.teams.map((t) => {
                  const checked = trTeams.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className="flex items-center gap-2 rounded-lg bg-[#060B14] px-2.5 py-2 text-xs text-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setTrTeams((prev) =>
                            checked
                              ? prev.filter((id) => id !== t.id)
                              : [...prev, t.id],
                          )
                        }
                        className="accent-emerald-500"
                      />
                      <span className="truncate">{t.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Create Tournament
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {state.tournaments.map((tr) => (
              <div
                key={tr.id}
                className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-emerald-400">
                    {tr.format} · {tr.season} · {tr.status.toUpperCase()}
                  </div>
                  <div className="font-display text-base font-semibold text-white">
                    {tr.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {tr.teamIds.length} Teams · {tr.startDate} to {tr.endDate}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={tr.championTeamId ?? ''}
                    aria-label="Set Tournament Champion"
                    onChange={(e) =>
                      runMutation(
                        () =>
                          apiRequest(`/api/tournaments/${tr.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              championTeamId: e.target.value || null,
                              status: e.target.value ? 'completed' : tr.status,
                            }),
                          }),
                        'Tournament champion updated.',
                      )
                    }
                    className="rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
                  >
                    <option value="">No Champion Yet</option>
                    {tr.teamIds.map((tid) => (
                      <option key={tid} value={tid}>
                        Champion: {teamsMap.get(tid)?.name ?? tid}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        endpoint: `/api/tournaments/${tr.id}`,
                        label: `Delete tournament "${tr.name}"?`,
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manage Matches & Edit Scorecards */}
      {tab === 'matches' && (
        <div className="space-y-3">
          {state.matches.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-emerald-400">
                    {m.status.toUpperCase()} · {m.format} · {m.date}
                  </div>
                  <div className="font-display text-base font-semibold text-white">
                    {m.title}
                  </div>
                  <div className="text-xs text-slate-400">
                    {m.resultSummary || 'In Progress / Scheduled'}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (editingMatchId === m.id) {
                        setEditingMatchId(null);
                      } else {
                        setEditingMatchId(m.id);
                        setEditResult(m.resultSummary ?? '');
                        setEditPotm(m.playerOfMatchId ?? '');
                      }
                    }}
                    className="rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/5"
                  >
                    {editingMatchId === m.id ? 'Close Editor' : 'Edit Scorecard Meta'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        endpoint: `/api/matches/${m.id}`,
                        label: `Delete match "${m.title}" and all its ball-by-ball records?`,
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {editingMatchId === m.id && (
                <div className="grid gap-3 border-t border-white/[0.06] pt-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={editResult}
                    onChange={(e) => setEditResult(e.target.value)}
                    placeholder="Official result summary"
                    className="rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
                  />
                  <select
                    value={editPotm}
                    onChange={(e) => setEditPotm(e.target.value)}
                    className="rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
                  >
                    <option value="">Select Player of the Match</option>
                    {state.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({teamsMap.get(p.teamId)?.shortName})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      runMutation(async () => {
                        await apiRequest(`/api/matches/${m.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({
                            resultSummary: editResult,
                            playerOfMatchId: editPotm || null,
                          }),
                        });
                        setEditingMatchId(null);
                      }, 'Match scorecard metadata updated.')
                    }
                    className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    Save Changes
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Manage Users */}
      {tab === 'users' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {isSuperAdmin ? (
            <form
              onSubmit={handleAddUser}
              className="lg:col-span-4 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-3.5 h-fit"
            >
              <h3 className="font-display text-base font-semibold text-white">
                Add CRICNEXA Account
              </h3>
              <input
                type="text"
                required
                value={uName}
                onChange={(e) => setUName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="email"
                required
                value={uEmail}
                onChange={(e) => setUEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="password"
                required
                minLength={6}
                value={uPassword}
                onChange={(e) => setUPassword(e.target.value)}
                placeholder="Password (6+ chars)"
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2.5 text-xs text-white"
              />
              <select
                value={uRole}
                onChange={(e) => setURole(e.target.value as UserRole)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-xs text-white"
              >
                <option value="scorer">Official Scorer</option>
                <option value="team_admin">Team Admin</option>
                <option value="coach">Coach</option>
                <option value="player">Player</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <UserPlus className="h-4 w-4" />
                Create User
              </button>
            </form>
          ) : (
            <div className="lg:col-span-4 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 text-xs text-slate-400 h-fit">
              Only Super Admins can create or remove user accounts.
            </div>
          )}

          <div className="lg:col-span-8 rounded-2xl border border-white/[0.07] bg-[#0B1220] overflow-hidden">
            <div className="border-b border-white/[0.06] px-5 py-3.5">
              <h3 className="font-display text-sm font-semibold text-white">
                Registered Accounts ({users.length})
              </h3>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-white">{u.name}</div>
                    <div className="text-slate-400">{u.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role === 'admin' ? 'super_admin' : u.role === 'viewer' ? 'player' : u.role}
                      disabled={!isSuperAdmin || u.id === currentUser.id}
                      onChange={(e) =>
                        runMutation(async () => {
                          await apiRequest(`/api/admin/users/${u.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ role: e.target.value }),
                          });
                          const refreshed = await apiRequest<{ users: UserPublic[] }>(
                            '/api/admin/users',
                          );
                          setUsers(refreshed.users);
                        }, 'User role updated.')
                      }
                      className="rounded-lg border border-white/10 bg-[#060B14] px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="super_admin">super_admin</option>
                      <option value="team_admin">team_admin</option>
                      <option value="scorer">scorer</option>
                      <option value="coach">coach</option>
                      <option value="player">player</option>
                    </select>
                    {isSuperAdmin && u.id !== currentUser.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            endpoint: `/api/admin/users/${u.id}`,
                            label: `Remove user "${u.name}"?`,
                          })
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0B1220] p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">
              Confirm Deletion
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {confirmDelete.label} This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDelete;
                  setConfirmDelete(null);
                  await runMutation(async () => {
                    await apiRequest(target.endpoint, { method: 'DELETE' });
                    if (tab === 'users') {
                      const refreshed = await apiRequest<{ users: UserPublic[] }>(
                        '/api/admin/users',
                      );
                      setUsers(refreshed.users);
                    }
                  }, 'Record deleted.');
                }}
                className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-400"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
