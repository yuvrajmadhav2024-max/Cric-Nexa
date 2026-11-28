import { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { PlayerRole, PublicAppState } from '../shared/types.ts';
import { computeAllPlayerCareers } from '../shared/cricketEngine.ts';
import { PerformanceBarChart } from './Charts.tsx';
import { PlayerAvatar } from './PlayerAvatar.tsx';

interface PlayersViewProps {
  state: PublicAppState;
  selectedPlayerId: string | null;
  onSelectPlayer: (id: string | null) => void;
  onOpenMatch: (matchId: string) => void;
}

export function PlayersView({
  state,
  selectedPlayerId,
  onSelectPlayer,
  onOpenMatch,
}: PlayersViewProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<PlayerRole | 'ALL'>('ALL');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');

  const teamsMap = new Map(state.teams.map((t) => [t.id, t]));
  const careers = computeAllPlayerCareers(state.players, state.teams, state.matches);

  const selectedPlayer = selectedPlayerId
    ? state.players.find((p) => p.id === selectedPlayerId)
    : undefined;

  if (selectedPlayer) {
    const career = careers.get(selectedPlayer.id)!;
    const team = teamsMap.get(selectedPlayer.teamId);

    const battingTrend = [...career.recentBatting]
      .reverse()
      .map((r) => ({
        label: r.opponent,
        value: r.runs,
        hint: `${r.date} vs ${r.opponent}: ${r.runs}${r.notOut ? '*' : ''} (${r.balls}b)`,
      }));

    const bowlingTrend = [...career.recentBowling]
      .reverse()
      .map((r) => ({
        label: r.opponent,
        value: r.wickets,
        hint: `${r.date} vs ${r.opponent}: ${r.wickets}/${r.runs} (${r.overs} ov)`,
      }));

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => onSelectPlayer(null)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Players
        </button>

        {/* Profile Header */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <PlayerAvatar
                player={selectedPlayer}
                size="xl"
                accentColor={team?.primaryColor}
              />
              <div>
                <div className="text-xs font-medium text-emerald-400">
                  #{selectedPlayer.jerseyNumber} · {selectedPlayer.role} ·{' '}
                  {team?.name ?? 'Free Agent'}
                  {selectedPlayer.age ? ` · Age ${selectedPlayer.age}` : ''}
                </div>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
                  {selectedPlayer.name}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {selectedPlayer.battingStyle} · {selectedPlayer.bowlingStyle}
                </p>
                {selectedPlayer.description && (
                  <p className="mt-1.5 text-xs text-slate-300 max-w-xl">
                    {selectedPlayer.description}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 text-center">
              {[
                ['Matches', String(career.matches)],
                ['Runs', String(career.runs)],
                ['Wickets', String(career.wickets)],
                ['Catches', String(career.catches)],
              ].map(([lbl, val]) => (
                <div
                  key={lbl}
                  className="rounded-xl border border-white/[0.06] bg-[#060B14] px-4 py-2.5"
                >
                  <div className="text-[11px] text-slate-400">{lbl}</div>
                  <div className="font-mono text-lg font-bold text-white tabular-nums">
                    {val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Career Statistics Tables */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
            <h3 className="font-display text-sm font-semibold text-white mb-3">
              Career Batting
            </h3>
            <div className="divide-y divide-white/[0.05] text-xs">
              {[
                ['Innings / Not Outs', `${career.battingInnings} / ${career.notOuts}`],
                ['Total Runs', String(career.runs)],
                ['Balls Faced', String(career.ballsFaced)],
                ['Highest Score', `${career.highestScore}${career.highestNotOut ? '*' : ''}`],
                ['Average', career.battingAverage.toFixed(2)],
                ['Strike Rate', career.strikeRate.toFixed(2)],
                ['Fours / Sixes', `${career.fours} / ${career.sixes}`],
                ['50s / 100s', `${career.fifties} / ${career.hundreds}`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2">
                  <span className="text-slate-400">{k}</span>
                  <span className="font-mono font-semibold text-white tabular-nums">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
            <h3 className="font-display text-sm font-semibold text-white mb-3">
              Career Bowling
            </h3>
            <div className="divide-y divide-white/[0.05] text-xs">
              {[
                ['Innings Bowled', String(career.bowlingInnings)],
                ['Overs / Legal Balls', `${career.oversBowled} (${career.legalBallsBowled})`],
                ['Runs Conceded', String(career.runsConceded)],
                ['Wickets', String(career.wickets)],
                ['Maidens', String(career.maidens)],
                ['Economy Rate', career.economy.toFixed(2)],
                ['Bowling Avg / SR', `${career.bowlingAverage.toFixed(2)} / ${career.bowlingStrikeRate.toFixed(1)}`],
                [
                  'Best Bowling',
                  career.bestBowlingWickets > 0
                    ? `${career.bestBowlingWickets}/${career.bestBowlingRuns}`
                    : '0/0',
                ],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2">
                  <span className="text-slate-400">{k}</span>
                  <span className="font-mono font-semibold text-white tabular-nums">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
            <h3 className="font-display text-sm font-semibold text-white mb-3">
              Fielding & Honors
            </h3>
            <div className="divide-y divide-white/[0.05] text-xs">
              {[
                ['Catches', String(career.catches)],
                ['Run-Outs', String(career.runOuts)],
                ['Stumpings', String(career.stumpings)],
                ['Total Dismissals', String(career.totalDismissals)],
                ['Player of the Match', String(career.potmAwards)],
                ['Career MVP Points', String(career.mvpPoints)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2">
                  <span className="text-slate-400">{k}</span>
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {v}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Performance Charts & Match Log */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold text-white">
              Recent Batting Form
            </h3>
            <PerformanceBarChart data={battingTrend} primaryLabel="Runs" height={175} />
            <div className="divide-y divide-white/[0.05] pt-2">
              {career.recentBatting.map((r, i) => (
                <button
                  key={`${r.matchId}-${i}`}
                  type="button"
                  onClick={() => onOpenMatch(r.matchId)}
                  className="flex w-full items-center justify-between py-2 text-xs hover:bg-white/[0.02] px-1 rounded"
                >
                  <span className="text-slate-300">
                    {r.date} · vs {r.opponent}
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {r.runs}
                    {r.notOut ? '*' : ''} ({r.balls}b)
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold text-white">
              Recent Bowling Spells
            </h3>
            <PerformanceBarChart data={bowlingTrend} primaryLabel="Wickets" height={175} />
            <div className="divide-y divide-white/[0.05] pt-2">
              {career.recentBowling.map((r, i) => (
                <button
                  key={`${r.matchId}-${i}`}
                  type="button"
                  onClick={() => onOpenMatch(r.matchId)}
                  className="flex w-full items-center justify-between py-2 text-xs hover:bg-white/[0.02] px-1 rounded"
                >
                  <span className="text-slate-300">
                    {r.date} · vs {r.opponent}
                  </span>
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {r.wickets}/{r.runs} ({r.overs} ov)
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filtered = state.players.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      String(p.jerseyNumber).includes(search.trim());
    const matchesRole = roleFilter === 'ALL' || p.role === roleFilter;
    const matchesTeam = teamFilter === 'ALL' || p.teamId === teamFilter;
    return matchesSearch && matchesRole && matchesTeam;
  });

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player or jersey #..."
            className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#0B1220] pl-10 pr-4 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0B1220] p-1">
            {(['ALL', 'Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'] as const).map(
              (r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    roleFilter === r
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {r === 'ALL' ? 'All Roles' : r}
                </button>
              ),
            )}
          </div>

          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter players by team"
            className="min-h-[40px] rounded-xl border border-white/10 bg-[#0B1220] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">All Teams</option>
            {state.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-10 text-center text-sm text-slate-400">
          No players match your current filter.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const c = careers.get(p.id);
            const team = teamsMap.get(p.teamId);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPlayer(p.id)}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#0B1220] p-4 text-left hover:border-emerald-500/40 transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <PlayerAvatar
                    player={p}
                    size="lg"
                    accentColor={team?.primaryColor}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-base font-semibold text-white truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      #{p.jerseyNumber} · {p.role} · {team?.shortName ?? 'CLB'}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 truncate">
                      {p.battingStyle}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/[0.06] pt-3 text-center font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-500">MAT</div>
                    <div className="text-xs font-semibold text-white">{c?.matches ?? 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">RUNS</div>
                    <div className="text-xs font-semibold text-white">{c?.runs ?? 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">WKTS</div>
                    <div className="text-xs font-semibold text-emerald-400">
                      {c?.wickets ?? 0}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">CT</div>
                    <div className="text-xs font-semibold text-white">
                      {c?.catches ?? 0}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
