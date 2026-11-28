import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Edit3,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import type {
  Delivery,
  ExtraType,
  MatchFormat,
  PublicAppState,
  UserPublic,
  WicketType,
} from '../shared/types.ts';
import { computeInningsSummary } from '../shared/cricketEngine.ts';
import { apiRequest } from '../lib/api.ts';
import {
  enqueueOfflineMutation,
  getOfflineQueue,
  syncOfflineQueue,
} from '../lib/offlineSync.ts';

interface LiveScorerViewProps {
  state: PublicAppState;
  currentUser: UserPublic | null;
  onRequireAuth: () => void;
  onStateChanged: () => Promise<void>;
  initialMatchId?: string | null;
}

export function LiveScorerView({
  state,
  currentUser,
  onRequireAuth,
  onStateChanged,
  initialMatchId,
}: LiveScorerViewProps) {
  const activeMatches = state.matches.filter((m) => m.status !== 'completed');
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    initialMatchId || activeMatches[0]?.id || state.matches[0]?.id || '',
  );

  useEffect(() => {
    if (initialMatchId) {
      setSelectedMatchId(initialMatchId);
    } else if (
      !state.matches.some((m) => m.id === selectedMatchId) &&
      state.matches.length > 0
    ) {
      setSelectedMatchId(activeMatches[0]?.id || state.matches[0].id);
    }
  }, [initialMatchId, state.matches, selectedMatchId, activeMatches]);

  const match = state.matches.find((m) => m.id === selectedMatchId) ?? activeMatches[0];
  const playersMap = new Map(state.players.map((p) => [p.id, p]));
  const teamsMap = new Map(state.teams.map((t) => [t.id, t]));

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offlineCount, setOfflineCount] = useState(0);

  const [extraMode, setExtraMode] = useState<ExtraType>('none');
  const [customCommentary, setCustomCommentary] = useState('');
  const [wicketModalOpen, setWicketModalOpen] = useState(false);
  const [wicketType, setWicketType] = useState<WicketType>('caught');
  const [dismissedId, setDismissedId] = useState('');
  const [fielderId, setFielderId] = useState('');
  const [nextBatterId, setNextBatterId] = useState('');

  // Edit previous delivery modal
  const [editingDelivery, setEditingDelivery] = useState<Delivery | null>(null);
  const [editRuns, setEditRuns] = useState(0);
  const [editComment, setEditComment] = useState('');

  // Create Match Drawer
  const [showNewMatch, setShowNewMatch] = useState(false);
  const [newTeamA, setNewTeamA] = useState(state.teams[0]?.id ?? '');
  const [newTeamB, setNewTeamB] = useState(state.teams[1]?.id ?? '');
  const [newTournamentId, setNewTournamentId] = useState(state.tournaments[0]?.id ?? '');
  const [newFormat, setNewFormat] = useState<MatchFormat>(state.settings.defaultFormat);
  const [newOvers, setNewOvers] = useState<number>(state.settings.defaultOvers);
  const [newVenue, setNewVenue] = useState('M. Chinnaswamy Stadium');
  const [newTossWinner, setNewTossWinner] = useState(state.teams[0]?.id ?? '');
  const [newTossDecision, setNewTossDecision] = useState<'bat' | 'bowl'>('bat');

  useEffect(() => {
    getOfflineQueue().then((q) => setOfflineCount(q.length));
    const onOnline = async () => {
      const res = await syncOfflineQueue();
      setOfflineCount(res.remaining);
      if (res.synced > 0) await onStateChanged();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [onStateChanged]);

  const canScore =
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'team_admin' ||
    currentUser?.role === 'admin' ||
    currentUser?.role === 'scorer';

  const currentInnings = match?.innings.find(
    (i) => i.inningsNumber === match.currentInnings,
  );
  const innSummary = currentInnings
    ? computeInningsSummary(currentInnings, playersMap)
    : null;
  const inn1Summary = match?.innings[0]
    ? computeInningsSummary(match.innings[0], playersMap)
    : null;

  const battingTeam = currentInnings
    ? teamsMap.get(currentInnings.battingTeamId)
    : undefined;
  const bowlingTeam = currentInnings
    ? teamsMap.get(currentInnings.bowlingTeamId)
    : undefined;

  const battingSquad = state.players.filter(
    (p) => p.teamId === currentInnings?.battingTeamId,
  );
  const bowlingSquad = state.players.filter(
    (p) => p.teamId === currentInnings?.bowlingTeamId,
  );

  const dismissedIdsSet = new Set(
    innSummary?.battingCard.filter((b) => b.isOut).map((b) => b.playerId) ?? [],
  );

  const availableNextBatters = battingSquad.filter(
    (p) =>
      !dismissedIdsSet.has(p.id) &&
      p.id !== currentInnings?.strikerId &&
      p.id !== currentInnings?.nonStrikerId,
  );

  const guardScorer = (): boolean => {
    if (!canScore) {
      onRequireAuth();
      return false;
    }
    return true;
  };

  const handleScoreBall = async (runsOffBat: number) => {
    if (!match || !currentInnings || !guardScorer()) return;
    setError(null);
    setBusy(true);

    let extraRuns = 0;
    let actualBatRuns = runsOffBat;
    if (extraMode === 'wide') {
      extraRuns = state.settings.wideRuns + runsOffBat;
      actualBatRuns = 0;
    } else if (extraMode === 'no_ball') {
      extraRuns = state.settings.noBallRuns;
    } else if (extraMode === 'bye' || extraMode === 'leg_bye') {
      extraRuns = runsOffBat;
      actualBatRuns = 0;
    }

    const mutationId = `mut_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const payload = {
      clientMutationId: mutationId,
      runsOffBat: actualBatRuns,
      extraType: extraMode,
      extraRuns,
      isWicket: false,
      commentary: customCommentary.trim() || undefined,
    };

    try {
      await apiRequest(`/api/matches/${match.id}/deliveries`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setExtraMode('none');
      setCustomCommentary('');
      await onStateChanged();
    } catch (err) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await enqueueOfflineMutation({
          id: mutationId,
          url: `/api/matches/${match.id}/deliveries`,
          method: 'POST',
          body: payload,
          label: `Score ${actualBatRuns} runs`,
          createdAt: new Date().toISOString(),
        });
        const q = await getOfflineQueue();
        setOfflineCount(q.length);
        setExtraMode('none');
        setCustomCommentary('');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to score delivery.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmWicket = async (e: FormEvent) => {
    e.preventDefault();
    if (!match || !currentInnings || !guardScorer()) return;
    setError(null);
    setBusy(true);
    try {
      await apiRequest(`/api/matches/${match.id}/deliveries`, {
        method: 'POST',
        body: JSON.stringify({
          clientMutationId: `mut_${Date.now()}`,
          runsOffBat: 0,
          extraType: extraMode === 'wide' ? 'wide' : 'none',
          extraRuns: extraMode === 'wide' ? state.settings.wideRuns : 0,
          isWicket: true,
          wicketType,
          dismissedPlayerId: dismissedId || currentInnings.strikerId,
          fielderId: fielderId || undefined,
          nextBatterId,
          commentary: customCommentary.trim() || undefined,
        }),
      });
      setWicketModalOpen(false);
      setExtraMode('none');
      setCustomCommentary('');
      setNextBatterId('');
      await onStateChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record wicket.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEditedDelivery = async (e: FormEvent) => {
    e.preventDefault();
    if (!match || !editingDelivery || !guardScorer()) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(
        `/api/matches/${match.id}/deliveries/${editingDelivery.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            runsOffBat: editRuns,
            commentary: editComment,
          }),
        },
      );
      setEditingDelivery(null);
      await onStateChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update delivery.');
    } finally {
      setBusy(false);
    }
  };

  const handleUndo = async () => {
    if (!match || !guardScorer()) return;
    setError(null);
    setBusy(true);
    try {
      await apiRequest(`/api/matches/${match.id}/undo`, { method: 'POST' });
      await onStateChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot undo ball.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreaseAction = async (payload: Record<string, unknown>) => {
    if (!match || !guardScorer()) return;
    setError(null);
    setBusy(true);
    try {
      await apiRequest(`/api/matches/${match.id}/crease`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await onStateChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update match state.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateMatch = async (e: FormEvent) => {
    e.preventDefault();
    if (!guardScorer()) return;
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ match: { id: string } }>('/api/matches', {
        method: 'POST',
        body: JSON.stringify({
          teamAId: newTeamA,
          teamBId: newTeamB,
          tournamentId: newTournamentId || undefined,
          format: newFormat,
          oversLimit: newOvers,
          venue: newVenue,
          tossWinnerId: newTossWinner || newTeamA,
          tossDecision: newTossDecision,
          startImmediately: true,
        }),
      });
      setShowNewMatch(false);
      setSelectedMatchId(res.match.id);
      await onStateChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create match.');
    } finally {
      setBusy(false);
    }
  };

  const strikerStats = innSummary?.battingCard.find(
    (b) => b.playerId === currentInnings?.strikerId,
  );
  const nonStrikerStats = innSummary?.battingCard.find(
    (b) => b.playerId === currentInnings?.nonStrikerId,
  );
  const bowlerStats = innSummary?.bowlingCard.find(
    (b) => b.playerId === currentInnings?.bowlerId,
  );

  const currentOverSummary =
    innSummary?.overSummaries[innSummary.overSummaries.length - 1];

  const targetRuns =
    match?.currentInnings === 2 && inn1Summary ? inn1Summary.totalRuns + 1 : null;
  const runsRemaining =
    targetRuns !== null && innSummary
      ? Math.max(0, targetRuns - innSummary.totalRuns)
      : null;
  const ballsRemaining =
    match && innSummary
      ? Math.max(0, match.oversLimit * 6 - innSummary.legalBalls)
      : 0;
  const reqRunRate =
    runsRemaining !== null && ballsRemaining > 0
      ? ((runsRemaining / ballsRemaining) * 6).toFixed(2)
      : '0.00';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={match?.id ?? ''}
            onChange={(e) => setSelectedMatchId(e.target.value)}
            aria-label="Select match for live scoring"
            className="min-h-[42px] rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-white focus:border-emerald-500 focus:outline-none"
          >
            {state.matches.map((m) => (
              <option key={m.id} value={m.id}>
                [{m.status.toUpperCase()}] {m.title} ({m.date})
              </option>
            ))}
          </select>

          {offlineCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              <WifiOff className="h-3.5 w-3.5" />
              {offlineCount} queued offline
            </span>
          )}

          {!canScore && (
            <button
              type="button"
              onClick={onRequireAuth}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
            >
              <Lock className="h-3.5 w-3.5" />
              Sign in as Scorer or Admin to record balls
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (guardScorer()) setShowNewMatch(true);
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          New Live Match
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!match ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-10 text-center text-sm text-slate-400">
          No matches found. Create a new match to begin ball-by-ball scoring.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Live Scoreboard + Scoring Console */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3 text-xs text-slate-400">
                <span>
                  {match.title} · {match.venue}
                </span>
                <span className="font-mono text-emerald-400 tabular-nums">
                  {match.status === 'live'
                    ? `Innings ${match.currentInnings} · ${match.oversLimit} Ov`
                    : match.status.toUpperCase()}
                </span>
              </div>

              {innSummary ? (
                <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-slate-400">
                      {battingTeam?.name ?? 'Batting Team'}
                    </div>
                    <div className="mt-1 flex items-baseline gap-3 font-mono tabular-nums">
                      <span className="text-4xl font-bold text-white">
                        {innSummary.totalRuns}/{innSummary.wickets}
                      </span>
                      <span className="text-base text-emerald-400">
                        ({innSummary.oversText} / {match.oversLimit} ov)
                      </span>
                    </div>
                  </div>

                  <div className="text-right font-mono text-xs tabular-nums space-y-1">
                    <div className="text-slate-300">
                      CRR: <span className="text-white font-semibold">{innSummary.runRate.toFixed(2)}</span>
                    </div>
                    <div className="text-slate-400">
                      Partnership:{' '}
                      <span className="text-slate-200">
                        {innSummary.partnership.runs} ({innSummary.partnership.balls})
                      </span>
                    </div>
                    {targetRuns !== null && runsRemaining !== null && (
                      <div className="text-emerald-400 font-semibold">
                        Target {targetRuns} · Need {runsRemaining} off {ballsRemaining}b · RRR {reqRunRate}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm text-slate-300">Match is scheduled.</span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!guardScorer()) return;
                      await apiRequest(`/api/matches/${match.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: 'live' }),
                      });
                      await onStateChanged();
                    }}
                    className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
                  >
                    Start Innings 1
                  </button>
                </div>
              )}

              {currentInnings && innSummary && (
                <div className="mt-5 grid gap-3 sm:grid-cols-3 border-t border-white/[0.06] pt-4">
                  <div className="rounded-xl bg-[#060B14] p-3 border border-emerald-500/25">
                    <div className="flex items-center justify-between text-[11px] text-emerald-400 mb-1">
                      <span>Striker *</span>
                      <span className="font-mono tabular-nums">
                        SR {strikerStats?.strikeRate.toFixed(1) ?? '0.0'}
                      </span>
                    </div>
                    <select
                      disabled={!canScore || busy}
                      value={currentInnings.strikerId}
                      onChange={(e) => handleCreaseAction({ strikerId: e.target.value })}
                      className="w-full bg-transparent text-xs font-semibold text-white focus:outline-none"
                    >
                      <option value="" className="bg-[#0B1220]">Select striker</option>
                      {battingSquad
                        .filter((p) => !dismissedIdsSet.has(p.id) && p.id !== currentInnings.nonStrikerId)
                        .map((p) => (
                          <option key={p.id} value={p.id} className="bg-[#0B1220]">
                            {p.name}
                          </option>
                        ))}
                    </select>
                    <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                      {strikerStats?.runs ?? 0}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({strikerStats?.balls ?? 0})
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#060B14] p-3 border border-white/[0.06]">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span>Non-Striker</span>
                      <span className="font-mono tabular-nums">
                        SR {nonStrikerStats?.strikeRate.toFixed(1) ?? '0.0'}
                      </span>
                    </div>
                    <select
                      disabled={!canScore || busy}
                      value={currentInnings.nonStrikerId}
                      onChange={(e) => handleCreaseAction({ nonStrikerId: e.target.value })}
                      className="w-full bg-transparent text-xs font-semibold text-white focus:outline-none"
                    >
                      <option value="" className="bg-[#0B1220]">Select non-striker</option>
                      {battingSquad
                        .filter((p) => !dismissedIdsSet.has(p.id) && p.id !== currentInnings.strikerId)
                        .map((p) => (
                          <option key={p.id} value={p.id} className="bg-[#0B1220]">
                            {p.name}
                          </option>
                        ))}
                    </select>
                    <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                      {nonStrikerStats?.runs ?? 0}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({nonStrikerStats?.balls ?? 0})
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#060B14] p-3 border border-white/[0.06]">
                    <div className="flex items-center justify-between text-[11px] text-sky-400 mb-1">
                      <span>Bowler</span>
                      <span className="font-mono tabular-nums">
                        Econ {bowlerStats?.economy.toFixed(1) ?? '0.0'}
                      </span>
                    </div>
                    <select
                      disabled={!canScore || busy}
                      value={currentInnings.bowlerId}
                      onChange={(e) => handleCreaseAction({ bowlerId: e.target.value })}
                      className="w-full bg-transparent text-xs font-semibold text-white focus:outline-none"
                    >
                      <option value="" className="bg-[#0B1220]">Select bowler</option>
                      {bowlingSquad.map((p) => (
                        <option key={p.id} value={p.id} className="bg-[#0B1220]">
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                      {bowlerStats?.wickets ?? 0}-{bowlerStats?.runsConceded ?? 0}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({bowlerStats?.overs ?? '0.0'})
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {innSummary && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#060B14] px-3.5 py-2.5 border border-white/[0.05]">
                  <span className="text-xs text-slate-400">This Over</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(currentOverSummary?.balls ?? []).length === 0 ? (
                      <span className="text-xs text-slate-500">Over starting</span>
                    ) : (
                      currentOverSummary?.balls.map((b, idx) => (
                        <span
                          key={idx}
                          className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 font-mono text-xs font-semibold tabular-nums ${
                            b.isWicket
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              : b.isBoundary
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : b.isExtra
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : 'bg-[#10192B] text-slate-200 border border-white/10'
                          }`}
                        >
                          {b.label}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {match.status === 'live' && currentInnings && !currentInnings.isCompleted ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-white">
                    Ball-by-Ball Scorer
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleCreaseAction({ action: 'swap_strike' })}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/5"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      Swap Strike
                    </button>
                    <button
                      type="button"
                      disabled={busy || currentInnings.deliveries.length === 0}
                      onClick={handleUndo}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/10 disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Undo Ball
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5 rounded-xl bg-[#060B14] p-1 border border-white/[0.06]">
                  {(
                    [
                      ['none', 'Normal'],
                      ['wide', 'Wide'],
                      ['no_ball', 'No Ball'],
                      ['bye', 'Bye'],
                      ['leg_bye', 'Leg Bye'],
                    ] as [ExtraType, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setExtraMode(val)}
                      className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                        extraMode === val
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
                  {[0, 1, 2, 3, 4, 5, 6].map((runs) => (
                    <button
                      key={runs}
                      type="button"
                      disabled={busy}
                      onClick={() => handleScoreBall(runs)}
                      className={`min-h-[52px] rounded-xl font-mono text-lg font-bold tabular-nums transition-transform active:scale-95 ${
                        runs === 4 || runs === 6
                          ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                          : 'border border-white/10 bg-[#10192B] text-white hover:border-emerald-500/40 hover:bg-[#162238]'
                      }`}
                    >
                      {runs === 0 ? 'Dot' : runs}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (!guardScorer()) return;
                      setDismissedId(currentInnings.strikerId);
                      setFielderId(bowlingSquad[0]?.id ?? '');
                      setNextBatterId(availableNextBatters[0]?.id ?? '');
                      setWicketModalOpen(true);
                    }}
                    className="min-h-[52px] rounded-xl bg-rose-500/20 border border-rose-500/40 font-display text-sm font-bold text-rose-300 hover:bg-rose-500/30 active:scale-95 transition-transform"
                  >
                    OUT
                  </button>
                </div>

                <input
                  type="text"
                  value={customCommentary}
                  onChange={(e) => setCustomCommentary(e.target.value)}
                  placeholder="Optional custom commentary note for next delivery..."
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                  <span className="text-xs text-slate-400">
                    {extraMode === 'none'
                      ? 'Tap runs (Dot, 1-6) to record legal delivery.'
                      : `Extra active (${extraMode.replace('_', ' ')}): tap runs scored on this delivery.`}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCreaseAction({ action: 'end_innings' })}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5"
                  >
                    End Innings {match.currentInnings}
                  </button>
                </div>
              </div>
            ) : match.status === 'live' && currentInnings?.isCompleted && match.currentInnings === 1 ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
                <h3 className="font-display text-lg font-semibold text-white">
                  1st Innings Completed ({inn1Summary?.totalRuns}/{inn1Summary?.wickets})
                </h3>
                <p className="text-xs text-slate-300">
                  Target for {bowlingTeam?.name ?? 'Chasing Team'} is{' '}
                  <span className="font-mono font-bold text-emerald-300">
                    {(inn1Summary?.totalRuns ?? 0) + 1}
                  </span>{' '}
                  runs in {match.oversLimit} overs.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleCreaseAction({ action: 'start_second_innings' })}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Start 2nd Innings Chase
                </button>
              </div>
            ) : match.status === 'completed' ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-[#0B1220] p-6 text-center space-y-2">
                <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-400" />
                <h3 className="font-display text-lg font-semibold text-white">
                  Match Completed
                </h3>
                <p className="text-sm font-medium text-emerald-400">
                  {match.resultSummary}
                </p>
              </div>
            ) : null}
          </div>

          {/* Right: Live Batting Card + Ball-by-Ball Commentary & Edit History */}
          <div className="lg:col-span-5 space-y-5">
            {innSummary && currentInnings && (
              <>
                <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] overflow-hidden">
                  <div className="border-b border-white/[0.06] px-4 py-3 flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-white">
                      Live Batting Card
                    </h3>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      Extras: {innSummary.extras.total}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/[0.06] text-slate-400">
                          <th className="px-4 py-2 font-medium">Batter</th>
                          <th className="px-2 py-2 text-right font-medium">R</th>
                          <th className="px-2 py-2 text-right font-medium">B</th>
                          <th className="px-2 py-2 text-right font-medium">4s/6s</th>
                          <th className="px-4 py-2 text-right font-medium">SR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04]">
                        {innSummary.battingCard.map((b) => (
                          <tr key={b.playerId}>
                            <td className="px-4 py-2">
                              <div className="font-medium text-white">
                                {playersMap.get(b.playerId)?.name ?? b.playerId}
                                {b.playerId === currentInnings?.strikerId ? ' *' : ''}
                              </div>
                              <div className="text-[11px] text-slate-500">{b.dismissalText}</div>
                            </td>
                            <td className="px-2 py-2 text-right font-mono font-semibold text-white tabular-nums">
                              {b.runs}
                            </td>
                            <td className="px-2 py-2 text-right font-mono text-slate-300 tabular-nums">
                              {b.balls}
                            </td>
                            <td className="px-2 py-2 text-right font-mono text-slate-400 tabular-nums">
                              {b.fours}/{b.sixes}
                            </td>
                            <td className="px-4 py-2 text-right font-mono text-emerald-400 tabular-nums">
                              {b.strikeRate.toFixed(1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Ball-by-Ball Commentary & Edit History */}
                <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-white">
                      Ball-by-Ball Commentary
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      Click edit to correct history
                    </span>
                  </div>
                  {innSummary.commentaryFeed.length === 0 ? (
                    <p className="text-xs text-slate-500">No balls bowled in this innings yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {innSummary.commentaryFeed.map((c) => {
                        const rawDel = currentInnings.deliveries.find((d) => d.id === c.id);
                        return (
                          <div
                            key={c.id}
                            className="flex items-start justify-between gap-2 rounded-xl bg-[#060B14] px-3 py-2.5 border border-white/[0.04]"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span
                                className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                                  c.isWicket
                                    ? 'text-rose-400'
                                    : c.isBoundary
                                      ? 'text-emerald-400'
                                      : 'text-slate-400'
                                }`}
                              >
                                {c.overLabel}
                              </span>
                              <p className="text-xs text-slate-200 leading-relaxed">
                                {c.text}
                              </p>
                            </div>
                            {canScore && rawDel && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDelivery(rawDel);
                                  setEditRuns(rawDel.runsOffBat);
                                  setEditComment(rawDel.commentary ?? c.text);
                                }}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-white/5 hover:text-emerald-400"
                                aria-label="Edit delivery"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Edit Delivery History Modal */}
      {editingDelivery && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEditedDelivery}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0B1220] p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-white">
              Edit Delivery Record
            </h3>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Runs Off Bat (0-6)</label>
              <input
                type="number"
                min={0}
                max={6}
                value={editRuns}
                onChange={(e) => setEditRuns(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Commentary</label>
              <textarea
                rows={3}
                value={editComment}
                onChange={(e) => setEditComment(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingDelivery(null)}
                className="rounded-xl px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-slate-950"
              >
                Save Correction
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Wicket Modal */}
      {wicketModalOpen && currentInnings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmWicket}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0B1220] p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-white">
              Record Wicket
            </h3>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Dismissal Type</label>
              <select
                value={wicketType}
                onChange={(e) => setWicketType(e.target.value as WicketType)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
              >
                <option value="caught">Caught</option>
                <option value="bowled">Bowled</option>
                <option value="lbw">LBW</option>
                <option value="run_out">Run Out</option>
                <option value="stumped">Stumped</option>
                <option value="hit_wicket">Hit Wicket</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Batter Out</label>
              <select
                value={dismissedId}
                onChange={(e) => setDismissedId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
              >
                {[currentInnings.strikerId, currentInnings.nonStrikerId]
                  .filter(Boolean)
                  .map((id) => (
                    <option key={id} value={id}>
                      {playersMap.get(id)?.name ?? id}
                    </option>
                  ))}
              </select>
            </div>

            {(wicketType === 'caught' || wicketType === 'run_out' || wicketType === 'stumped') && (
              <div>
                <label className="block text-xs text-slate-300 mb-1">Fielder / Keeper</label>
                <select
                  value={fielderId}
                  onChange={(e) => setFielderId(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Select fielder</option>
                  {bowlingSquad.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-300 mb-1">Incoming Batter</label>
              <select
                value={nextBatterId}
                onChange={(e) => setNextBatterId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
              >
                <option value="">All out / Select later</option>
                {availableNextBatters.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setWicketModalOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-rose-500 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-400"
              >
                Confirm Wicket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Match Modal */}
      {showNewMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateMatch}
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0B1220] p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-white">
              Start New Live Match
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Home / Team A</label>
                <select
                  value={newTeamA}
                  onChange={(e) => setNewTeamA(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
                >
                  {state.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Away / Team B</label>
                <select
                  value={newTeamB}
                  onChange={(e) => setNewTeamB(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
                >
                  {state.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Format</label>
                <select
                  value={newFormat}
                  onChange={(e) => {
                    const f = e.target.value as MatchFormat;
                    setNewFormat(f);
                    if (f === 'T20') setNewOvers(20);
                    else if (f === 'T10') setNewOvers(10);
                    else if (f === 'ODI') setNewOvers(50);
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
                >
                  <option value="T20">T20</option>
                  <option value="T10">T10</option>
                  <option value="ODI">ODI</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Overs</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={newOvers}
                  onChange={(e) => setNewOvers(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Tournament</label>
                <select
                  value={newTournamentId}
                  onChange={(e) => setNewTournamentId(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Friendly / Exhibition</option>
                  {state.tournaments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Toss Winner</label>
                <select
                  value={newTossWinner}
                  onChange={(e) => setNewTossWinner(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
                >
                  <option value={newTeamA}>{teamsMap.get(newTeamA)?.name ?? 'Team A'}</option>
                  <option value={newTeamB}>{teamsMap.get(newTeamB)?.name ?? 'Team B'}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Toss Decision</label>
                <select
                  value={newTossDecision}
                  onChange={(e) => setNewTossDecision(e.target.value as 'bat' | 'bowl')}
                  className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
                >
                  <option value="bat">Bat First</option>
                  <option value="bowl">Bowl First</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Venue</label>
              <input
                type="text"
                required
                value={newVenue}
                onChange={(e) => setNewVenue(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060B14] px-3 py-2.5 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowNewMatch(false)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Create & Start Scoring
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
