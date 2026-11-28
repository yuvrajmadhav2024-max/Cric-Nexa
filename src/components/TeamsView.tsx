import { useState } from 'react';
import { ArrowLeftRight, Shield, Trophy, Users } from 'lucide-react';
import type { PublicAppState } from '../shared/types.ts';
import {
  computeAllPlayerCareers,
  computeTeamStats,
} from '../shared/cricketEngine.ts';
import { PlayerAvatar } from './PlayerAvatar.tsx';

interface TeamsViewProps {
  state: PublicAppState;
  onOpenPlayer: (playerId: string) => void;
}

export function TeamsView({ state, onOpenPlayer }: TeamsViewProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    state.teams[0]?.id ?? '',
  );
  const [compareTeamA, setCompareTeamA] = useState<string>(state.teams[0]?.id ?? '');
  const [compareTeamB, setCompareTeamB] = useState<string>(
    state.teams[1]?.id ?? state.teams[0]?.id ?? '',
  );

  const teamStats = computeTeamStats(state.teams, state.players, state.matches);
  const careers = computeAllPlayerCareers(state.players, state.teams, state.matches);
  const playersMap = new Map(state.players.map((p) => [p.id, p]));

  const selectedTeam =
    state.teams.find((t) => t.id === selectedTeamId) ?? state.teams[0];
  const selectedStats = selectedTeam ? teamStats.get(selectedTeam.id) : undefined;
  const squad = selectedTeam
    ? state.players.filter((p) => p.teamId === selectedTeam.id)
    : [];
  const teamTournaments = selectedTeam
    ? state.tournaments.filter((tr) => tr.teamIds.includes(selectedTeam.id))
    : [];

  const statA = teamStats.get(compareTeamA);
  const statB = teamStats.get(compareTeamB);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Team Selector List */}
        <div className="lg:col-span-4 space-y-3">
          {state.teams.map((t) => {
            const st = teamStats.get(t.id);
            const active = selectedTeam?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTeamId(t.id)}
                className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-emerald-500/50 bg-[#10192B]'
                    : 'border-white/[0.07] bg-[#0B1220] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-slate-950"
                      style={{ backgroundColor: t.primaryColor || '#10b981' }}
                    >
                      {t.shortName}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold text-white truncate">
                        {t.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {t.city} · {state.players.filter((p) => p.teamId === t.id).length} Players
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-xs font-semibold text-emerald-400">
                      {st?.winPct ?? 0}% Win
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {st?.won ?? 0}W - {st?.lost ?? 0}L
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Team Detail */}
        <div className="lg:col-span-8 space-y-6">
          {selectedTeam ? (
            <>
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-5">
                  <div>
                    <div className="text-xs font-medium text-emerald-400">
                      {selectedTeam.shortName} · {selectedTeam.city}
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-bold text-white">
                      {selectedTeam.name}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-300">
                      <span>
                        Captain:{' '}
                        <strong className="text-white">
                          {selectedTeam.captainId
                            ? playersMap.get(selectedTeam.captainId)?.name ?? 'Unassigned'
                            : 'Unassigned'}
                        </strong>
                      </span>
                      <span>
                        Vice-Captain:{' '}
                        <strong className="text-white">
                          {selectedTeam.viceCaptainId
                            ? playersMap.get(selectedTeam.viceCaptainId)?.name ?? 'Unassigned'
                            : 'Unassigned'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2.5 text-center font-mono tabular-nums">
                    {[
                      ['Played', String(selectedStats?.matches ?? 0)],
                      ['Won', String(selectedStats?.won ?? 0)],
                      ['Win %', `${selectedStats?.winPct ?? 0}%`],
                      [
                        'NRR',
                        selectedStats
                          ? selectedStats.nrr >= 0
                            ? `+${selectedStats.nrr.toFixed(3)}`
                            : selectedStats.nrr.toFixed(3)
                          : '0.000',
                      ],
                    ].map(([lbl, val]) => (
                      <div
                        key={lbl}
                        className="rounded-xl border border-white/[0.06] bg-[#060B14] px-3 py-2"
                      >
                        <div className="text-[10px] text-slate-400">{lbl}</div>
                        <div className="text-sm font-bold text-white">{val}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
                    <Trophy className="h-3.5 w-3.5 text-amber-400" />
                    Tournaments:
                  </span>
                  {teamTournaments.length === 0 ? (
                    <span>No tournament entries yet</span>
                  ) : (
                    teamTournaments.map((tr) => (
                      <span key={tr.id} className="text-slate-300">
                        {tr.name} ({tr.season})
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-emerald-400" />
                    <h3 className="font-display text-sm font-semibold text-white">
                      Team Squad & Playing XI ({selectedTeam.playingXiIds.length} Selected)
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">
                    Manage Playing XI in Admin Console
                  </span>
                </div>

                <div className="divide-y divide-white/[0.05]">
                  {squad.map((p) => {
                    const c = careers.get(p.id);
                    const isXi = selectedTeam.playingXiIds.includes(p.id);
                    const isCap = selectedTeam.captainId === p.id;
                    const isVc = selectedTeam.viceCaptainId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onOpenPlayer(p.id)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar
                            player={p}
                            size="sm"
                            accentColor={selectedTeam.primaryColor}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">
                              {p.name}
                              {isCap ? ' (C)' : isVc ? ' (VC)' : ''}
                            </div>
                            <div className="text-xs text-slate-400">
                              #{p.jerseyNumber} · {p.role} ·{' '}
                              <span className={isXi ? 'text-emerald-400' : 'text-slate-500'}>
                                {isXi ? 'Playing XI' : 'Reserve'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-5 font-mono text-xs tabular-nums shrink-0">
                          <div className="text-right">
                            <div className="text-white font-semibold">{c?.runs ?? 0}</div>
                            <div className="text-[10px] text-slate-500">RUNS</div>
                          </div>
                          <div className="text-right">
                            <div className="text-emerald-400 font-semibold">
                              {c?.wickets ?? 0}
                            </div>
                            <div className="text-[10px] text-slate-500">WKTS</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-10 text-center text-sm text-slate-400">
              <Shield className="mx-auto mb-2 h-6 w-6 text-slate-500" />
              No teams registered yet.
            </div>
          )}
        </div>
      </div>

      {/* Team Comparison Matrix */}
      {state.teams.length >= 2 && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-emerald-400" />
              <h3 className="font-display text-base font-semibold text-white">
                Team Comparison
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={compareTeamA}
                onChange={(e) => setCompareTeamA(e.target.value)}
                aria-label="Select first team to compare"
                className="rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
              >
                {state.teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <span className="text-xs text-slate-500">vs</span>
              <select
                value={compareTeamB}
                onChange={(e) => setCompareTeamB(e.target.value)}
                aria-label="Select second team to compare"
                className="rounded-xl border border-white/10 bg-[#060B14] px-3 py-2 text-xs text-white"
              >
                {state.teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs border-t border-white/[0.06] pt-3">
            {[
              ['Matches Played', statA?.matches ?? 0, statB?.matches ?? 0],
              ['Wins', statA?.won ?? 0, statB?.won ?? 0],
              ['Win %', `${statA?.winPct ?? 0}%`, `${statB?.winPct ?? 0}%`],
              ['Runs Scored', statA?.runsFor ?? 0, statB?.runsFor ?? 0],
              ['Runs Conceded', statA?.runsAgainst ?? 0, statB?.runsAgainst ?? 0],
              ['Net Run Rate', statA?.nrr.toFixed(3) ?? '0.000', statB?.nrr.toFixed(3) ?? '0.000'],
            ].map(([metric, aVal, bVal]) => (
              <div
                key={String(metric)}
                className="col-span-3 grid grid-cols-3 items-center py-2 border-b border-white/[0.04] last:border-b-0"
              >
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  {aVal}
                </span>
                <span className="text-center text-slate-400">{metric}</span>
                <span className="text-right font-mono font-semibold text-sky-400 tabular-nums">
                  {bVal}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
