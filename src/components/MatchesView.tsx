import { useState } from 'react';
import { Calendar, MapPin, Search } from 'lucide-react';
import type { MatchStatus, PublicAppState } from '../shared/types.ts';
import { computeInningsSummary } from '../shared/cricketEngine.ts';
import { ScorecardView } from './ScorecardView.tsx';

interface MatchesViewProps {
  state: PublicAppState;
  selectedMatchId: string | null;
  onSelectMatch: (matchId: string | null) => void;
  onSelectPlayer: (playerId: string) => void;
}

export function MatchesView({
  state,
  selectedMatchId,
  onSelectMatch,
  onSelectPlayer,
}: MatchesViewProps) {
  const [statusFilter, setStatusFilter] = useState<MatchStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');

  const playersMap = new Map(state.players.map((p) => [p.id, p]));
  const teamsMap = new Map(state.teams.map((t) => [t.id, t]));
  const tournamentsMap = new Map(state.tournaments.map((t) => [t.id, t]));

  const selectedMatch = selectedMatchId
    ? state.matches.find((m) => m.id === selectedMatchId)
    : undefined;

  if (selectedMatch) {
    return (
      <ScorecardView
        match={selectedMatch}
        players={state.players}
        teams={state.teams}
        onBack={() => onSelectMatch(null)}
        onSelectPlayer={onSelectPlayer}
      />
    );
  }

  const filtered = state.matches.filter((m) => {
    const okStatus = statusFilter === 'ALL' || m.status === statusFilter;
    const okSearch =
      !search.trim() ||
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.venue.toLowerCase().includes(search.toLowerCase());
    return okStatus && okSearch;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search matches or venues..."
            className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#0B1220] pl-10 pr-4 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0B1220] p-1">
          {(
            [
              ['ALL', 'All'],
              ['live', 'Live'],
              ['completed', 'Completed'],
              ['scheduled', 'Scheduled'],
            ] as const
          ).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === val
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-10 text-center text-sm text-slate-400">
          No matches found for this filter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((m) => {
            const tour = m.tournamentId ? tournamentsMap.get(m.tournamentId) : undefined;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMatch(m.id)}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 text-left hover:border-emerald-500/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="truncate">
                      {tour?.name ?? 'Exhibition'} · {m.format}
                    </span>
                    <span
                      className={`font-medium shrink-0 ${
                        m.status === 'live'
                          ? 'text-emerald-400'
                          : m.status === 'completed'
                            ? 'text-slate-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {m.status === 'live'
                        ? 'LIVE'
                        : m.status === 'completed'
                          ? 'Completed'
                          : 'Scheduled'}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-display text-base font-semibold text-white">
                    {m.title}
                  </h3>

                  <div className="mt-3 space-y-2">
                    {m.innings.length === 0 ? (
                      <div className="text-xs text-slate-400">
                        {teamsMap.get(m.teamAId)?.name} vs {teamsMap.get(m.teamBId)?.name}
                      </div>
                    ) : (
                      m.innings.map((inn) => {
                        const s = computeInningsSummary(inn, playersMap);
                        const team = teamsMap.get(inn.battingTeamId);
                        return (
                          <div
                            key={inn.inningsNumber}
                            className="flex items-center justify-between rounded-lg bg-[#060B14] px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-slate-200">
                              {team?.name ?? 'Team'}
                            </span>
                            <span className="font-mono font-semibold text-white tabular-nums">
                              {s.totalRuns}/{s.wickets}{' '}
                              <span className="text-slate-400 font-normal">
                                ({s.oversText} ov)
                              </span>
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-slate-400">
                  <span className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {m.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {m.venue}
                    </span>
                  </span>
                  <span className="text-emerald-400 font-medium">
                    {m.resultSummary || 'View Scorecard'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
