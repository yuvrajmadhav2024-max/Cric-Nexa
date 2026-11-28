import { useState } from 'react';
import { Award, Calendar, Trophy } from 'lucide-react';
import type { PublicAppState } from '../shared/types.ts';
import {
  computeAllPlayerCareers,
  computeTournamentStandings,
} from '../shared/cricketEngine.ts';

interface TournamentsViewProps {
  state: PublicAppState;
  onOpenMatch: (matchId: string) => void;
  onOpenPlayer: (playerId: string) => void;
}

export function TournamentsView({
  state,
  onOpenMatch,
  onOpenPlayer,
}: TournamentsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    state.tournaments[0]?.id ?? '',
  );

  const selected =
    state.tournaments.find((t) => t.id === selectedId) ?? state.tournaments[0];
  const teamsMap = new Map(state.teams.map((t) => [t.id, t]));

  const standings = selected
    ? computeTournamentStandings(selected, state.players, state.matches)
    : [];

  const tourMatches = selected
    ? state.matches.filter((m) => m.tournamentId === selected.id)
    : [];

  // Player rankings scoped to this tournament's matches
  const tourCareers = selected
    ? computeAllPlayerCareers(state.players, state.teams, tourMatches)
    : new Map();

  const topBatters = [...state.players]
    .map((p) => ({ player: p, st: tourCareers.get(p.id) }))
    .filter((x) => x.st && x.st.runs > 0)
    .sort((a, b) => (b.st?.runs ?? 0) - (a.st?.runs ?? 0))
    .slice(0, 5);

  const topBowlers = [...state.players]
    .map((p) => ({ player: p, st: tourCareers.get(p.id) }))
    .filter((x) => x.st && x.st.wickets > 0)
    .sort((a, b) => (b.st?.wickets ?? 0) - (a.st?.wickets ?? 0))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Tournament Selector Tabs */}
      <div className="flex flex-wrap gap-3">
        {state.tournaments.map((tr) => {
          const active = selected?.id === tr.id;
          return (
            <button
              key={tr.id}
              type="button"
              onClick={() => setSelectedId(tr.id)}
              className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
                active
                  ? 'border-emerald-500/50 bg-[#10192B]'
                  : 'border-white/[0.07] bg-[#0B1220] hover:border-white/20'
              }`}
            >
              <div className="text-[11px] text-emerald-400">
                {tr.format} · {tr.season} · {tr.status.toUpperCase()}
              </div>
              <div className="font-display text-sm font-semibold text-white">
                {tr.name}
              </div>
            </button>
          );
        })}
      </div>

      {!selected ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-10 text-center text-sm text-slate-400">
          No tournaments created yet. Create one in the Admin Panel.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tournament Header */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                  {selected.startDate} to {selected.endDate} · {selected.format}
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  {selected.name}
                </h2>
                {selected.description && (
                  <p className="mt-1 text-xs text-slate-400 max-w-2xl">
                    {selected.description}
                  </p>
                )}
              </div>

              {selected.championTeamId && (
                <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                  <Trophy className="h-5 w-5 text-amber-400" />
                  <div>
                    <div className="text-[11px] text-amber-300/80">
                      Tournament Champion
                    </div>
                    <div className="font-display text-sm font-bold text-white">
                      {teamsMap.get(selected.championTeamId)?.name ?? 'Champion'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Points Table + Fixtures */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-white/[0.07] bg-[#0B1220] overflow-hidden">
              <div className="border-b border-white/[0.06] px-5 py-3.5">
                <h3 className="font-display text-sm font-semibold text-white">
                  Points Table & Net Run Rate
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-slate-400">
                      <th className="px-5 py-3 font-medium">Pos / Team</th>
                      <th className="px-3 py-3 text-right font-medium">P</th>
                      <th className="px-3 py-3 text-right font-medium">W</th>
                      <th className="px-3 py-3 text-right font-medium">L</th>
                      <th className="px-3 py-3 text-right font-medium">T</th>
                      <th className="px-3 py-3 text-right font-medium">NRR</th>
                      <th className="px-5 py-3 text-right font-medium">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {standings.map((row, idx) => {
                      const team = teamsMap.get(row.teamId);
                      return (
                        <tr key={row.teamId} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-3 font-medium text-white">
                            <span className="mr-2 font-mono text-slate-500">
                              0{idx + 1}
                            </span>
                            {team?.name ?? row.teamId}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-300">
                            {row.played}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-400">
                            {row.won}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-300">
                            {row.lost}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-300">
                            {row.tied}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-200">
                            {row.nrr >= 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                          </td>
                          <td className="px-5 py-3 text-right font-mono font-bold tabular-nums text-white">
                            {row.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
              <h3 className="font-display text-sm font-semibold text-white mb-3">
                Fixtures & Results ({tourMatches.length})
              </h3>
              {tourMatches.length === 0 ? (
                <p className="text-xs text-slate-500">No matches assigned to this tournament yet.</p>
              ) : (
                <div className="divide-y divide-white/[0.05]">
                  {tourMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onOpenMatch(m.id)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-white/[0.02] px-1 rounded"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {m.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {m.date} · {m.resultSummary || m.status.toUpperCase()}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-emerald-400 shrink-0">
                        Scorecard
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Tournament Leaders */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-sm font-semibold text-white">
                  Tournament Top Run Scorers
                </h3>
                <Award className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="divide-y divide-white/[0.05]">
                {topBatters.map(({ player, st }, idx) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => onOpenPlayer(player.id)}
                    className="flex w-full items-center justify-between py-2.5 text-xs hover:bg-white/[0.02] px-1 rounded"
                  >
                    <span className="text-white font-medium">
                      {idx + 1}. {player.name}{' '}
                      <span className="text-slate-500">
                        ({teamsMap.get(player.teamId)?.shortName})
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                      {st?.runs} runs · SR {st?.strikeRate.toFixed(1)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-sm font-semibold text-white">
                  Tournament Top Wicket Takers
                </h3>
                <Award className="h-4 w-4 text-sky-400" />
              </div>
              <div className="divide-y divide-white/[0.05]">
                {topBowlers.map(({ player, st }, idx) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => onOpenPlayer(player.id)}
                    className="flex w-full items-center justify-between py-2.5 text-xs hover:bg-white/[0.02] px-1 rounded"
                  >
                    <span className="text-white font-medium">
                      {idx + 1}. {player.name}{' '}
                      <span className="text-slate-500">
                        ({teamsMap.get(player.teamId)?.shortName})
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-sky-400 tabular-nums">
                      {st?.wickets} wkts · Econ {st?.economy.toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
