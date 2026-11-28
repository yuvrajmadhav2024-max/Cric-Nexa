import { ArrowUpRight, Award, CalendarClock, Play, Trophy } from 'lucide-react';
import type { PublicAppState } from '../shared/types.ts';
import {
  computeAllPlayerCareers,
  computeInningsSummary,
  computeTeamStats,
} from '../shared/cricketEngine.ts';
import { PerformanceBarChart } from './Charts.tsx';
import { PlayerAvatar } from './PlayerAvatar.tsx';

interface DashboardViewProps {
  state: PublicAppState;
  onNavigate: (tab: string) => void;
  onOpenMatch: (matchId: string) => void;
  onOpenPlayer: (playerId: string) => void;
}

export function DashboardView({
  state,
  onNavigate,
  onOpenMatch,
  onOpenPlayer,
}: DashboardViewProps) {
  const { teams, players, matches, tournaments } = state;
  const playersMap = new Map(players.map((p) => [p.id, p]));
  const teamsMap = new Map(teams.map((t) => [t.id, t]));
  const careers = computeAllPlayerCareers(players, teams, matches);
  const teamStats = computeTeamStats(teams, players, matches);

  const completedOrLiveMatches = matches.filter(
    (m) => m.status === 'completed' || m.status === 'live',
  );
  const scheduledMatches = matches.filter((m) => m.status === 'scheduled');
  const liveMatch = matches.find((m) => m.status === 'live');

  let totalRuns = 0;
  let totalBallsFaced = 0;
  let totalWickets = 0;
  let totalLegalBallsBowled = 0;
  let totalRunsConceded = 0;
  let totalDismissals = 0;

  for (const m of completedOrLiveMatches) {
    for (const inn of m.innings) {
      const s = computeInningsSummary(inn, playersMap);
      totalRuns += s.totalRuns;
      totalWickets += s.wickets;
      totalLegalBallsBowled += s.legalBalls;
      totalRunsConceded += s.totalRuns;
      for (const b of s.battingCard) {
        totalBallsFaced += b.balls;
        if (b.isOut) totalDismissals += 1;
      }
    }
  }

  const overallBatAvg =
    totalDismissals > 0 ? (totalRuns / totalDismissals).toFixed(2) : '0.00';
  const overallSr =
    totalBallsFaced > 0 ? ((totalRuns / totalBallsFaced) * 100).toFixed(1) : '0.0';
  const overallEcon =
    totalLegalBallsBowled > 0
      ? (totalRunsConceded / (totalLegalBallsBowled / 6)).toFixed(2)
      : '0.00';

  const completedMatches = matches.filter((m) => m.status === 'completed');
  const totalWins = completedMatches.filter((m) => Boolean(m.winnerTeamId)).length;
  const winPct =
    completedMatches.length > 0
      ? ((totalWins / completedMatches.length) * 100).toFixed(0)
      : '0';

  const rankedPlayers = [...players]
    .map((p) => ({ player: p, stats: careers.get(p.id)! }))
    .filter((x) => Boolean(x.stats))
    .sort((a, b) => b.stats.mvpPoints - a.stats.mvpPoints);

  const topSeasonPlayer = rankedPlayers[0];

  const matchChartData = [...completedOrLiveMatches]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-8)
    .map((m) => {
      const runs = m.innings.reduce(
        (acc, inn) => acc + computeInningsSummary(inn, playersMap).totalRuns,
        0,
      );
      const wkts = m.innings.reduce(
        (acc, inn) => acc + computeInningsSummary(inn, playersMap).wickets,
        0,
      );
      return {
        label: m.date.slice(5),
        value: runs,
        secondaryValue: wkts * 10,
        hint: `${m.title} · ${runs} runs, ${wkts} wkts`,
      };
    });

  const activeTournament =
    tournaments.find((t) => t.status === 'ongoing') ?? tournaments[0];

  return (
    <div className="space-y-6">
      {/* Hero Spotlight */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B1220]">
        <img
          src="/src/assets/images/hero_cricket_stadium_1795890199632.jpg"
          alt="Floodlit cricket stadium pitch"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060B14] via-[#060B14]/88 to-[#060B14]/55" />

        <div className="relative z-10 grid gap-6 p-6 lg:grid-cols-12 lg:items-center lg:p-8">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-medium text-emerald-400">
              {liveMatch
                ? `CRICNEXA Live · ${liveMatch.venue}`
                : 'CRICNEXA · Every Run. Every Wicket. Every Record.'}
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              {liveMatch ? liveMatch.title : state.settings.organizationName}
            </h2>
            <p className="max-w-xl text-sm text-slate-300 leading-relaxed">
              {liveMatch
                ? 'Ball-by-ball commentary, live batting strike rates, bowler economies, and partnership momentum update automatically.'
                : 'Real-time match scoring, automatic batting and bowling career records, net run rate tables, and downloadable season reports.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('scoring')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {liveMatch ? 'Open Live Score' : 'Start New Match'}
              </button>
              <button
                type="button"
                onClick={() =>
                  liveMatch ? onOpenMatch(liveMatch.id) : onNavigate('analytics')
                }
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-[#0B1220]/80 px-4 py-2.5 text-xs font-medium text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {liveMatch ? 'View Live Scorecard' : 'Explore Analytics'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {liveMatch && (
            <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#060B14]/85 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                <span className="flex items-center gap-2 font-medium text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  Live Scoreboard
                </span>
                <span className="font-mono tabular-nums">
                  {liveMatch.format} · {liveMatch.oversLimit} Ov
                </span>
              </div>
              <div className="space-y-2.5">
                {liveMatch.innings.map((inn) => {
                  const s = computeInningsSummary(inn, playersMap);
                  const team = teamsMap.get(inn.battingTeamId);
                  return (
                    <div
                      key={inn.inningsNumber}
                      className="flex items-center justify-between rounded-lg bg-[#0B1220] px-3.5 py-2.5"
                    >
                      <span className="text-sm font-semibold text-white">
                        {team?.name ?? 'Team'}
                      </span>
                      <span className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                        {s.totalRuns}/{s.wickets}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          ({s.oversText})
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {[
          {
            label: 'Total Matches',
            value: String(completedOrLiveMatches.length),
            sub: `${scheduledMatches.length} upcoming`,
          },
          {
            label: 'Total Runs',
            value: totalRuns.toLocaleString(),
            sub: `${totalBallsFaced} balls`,
          },
          {
            label: 'Total Wickets',
            value: String(totalWickets),
            sub: `${(totalLegalBallsBowled / 6).toFixed(1)} ov`,
          },
          {
            label: 'Batting Avg',
            value: overallBatAvg,
            sub: 'Runs / dismissal',
          },
          {
            label: 'Strike Rate',
            value: overallSr,
            sub: 'Runs / 100 balls',
          },
          {
            label: 'Bowling Econ',
            value: overallEcon,
            sub: 'Runs / over',
          },
          {
            label: 'Total Wins',
            value: `${totalWins} (${winPct}%)`,
            sub: `${completedMatches.length} decisive`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-4"
          >
            <div className="text-xs text-slate-400">{kpi.label}</div>
            <div className="mt-1.5 font-mono text-xl font-bold text-white tabular-nums">
              {kpi.value}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 truncate">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Main Analytics + Top Player */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Match Performance Trend
              </h3>
              <p className="text-xs text-slate-400">
                Aggregate match runs vs wicket impact (scaled ×10) across recent fixtures
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Runs
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
                Wickets (×10)
              </span>
            </div>
          </div>
          <PerformanceBarChart
            data={matchChartData}
            primaryLabel="Match Runs"
            secondaryLabel="Wickets×10"
            height={210}
          />
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Top Performing Player
              </h3>
              <Trophy className="h-4 w-4 text-amber-400" />
            </div>

            {topSeasonPlayer ? (
              <div className="mt-4 space-y-4">
                <button
                  type="button"
                  onClick={() => onOpenPlayer(topSeasonPlayer.player.id)}
                  className="flex w-full items-center gap-3.5 rounded-xl bg-[#060B14] p-3.5 border border-white/[0.06] hover:border-emerald-500/40 text-left transition-colors"
                >
                  <PlayerAvatar
                    player={topSeasonPlayer.player}
                    size="lg"
                    accentColor={teamsMap.get(topSeasonPlayer.player.teamId)?.primaryColor}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-lg font-bold text-white truncate">
                      {topSeasonPlayer.player.name}
                    </div>
                    <div className="text-xs text-slate-400">
                      {teamsMap.get(topSeasonPlayer.player.teamId)?.name ?? 'Club'} ·{' '}
                      {topSeasonPlayer.player.role}
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                      {topSeasonPlayer.stats.mvpPoints} MVP Pts
                    </div>
                  </div>
                </button>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#060B14] p-2.5 border border-white/[0.04]">
                    <div className="text-[11px] text-slate-400">Runs</div>
                    <div className="font-mono text-base font-bold text-white tabular-nums">
                      {topSeasonPlayer.stats.runs}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#060B14] p-2.5 border border-white/[0.04]">
                    <div className="text-[11px] text-slate-400">Wickets</div>
                    <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                      {topSeasonPlayer.stats.wickets}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#060B14] p-2.5 border border-white/[0.04]">
                    <div className="text-[11px] text-slate-400">Strike Rate</div>
                    <div className="font-mono text-base font-bold text-white tabular-nums">
                      {topSeasonPlayer.stats.strikeRate.toFixed(1)}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">
                Score matches to calculate seasonal MVP honors.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="mt-4 w-full rounded-xl border border-white/10 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/5 transition-colors"
          >
            View Full Leaderboards
          </button>
        </div>
      </div>

      {/* Rankings, Recent Matches, Upcoming & Tournament Updates */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base font-semibold text-white">
              Latest Player Performance
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('players')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              All Players
            </button>
          </div>
          <div className="divide-y divide-white/[0.05]">
            {rankedPlayers.slice(0, 5).map(({ player, stats }, idx) => (
              <button
                key={player.id}
                type="button"
                onClick={() => onOpenPlayer(player.id)}
                className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-white/[0.02] px-1 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-5 font-mono text-xs font-semibold text-slate-500 tabular-nums">
                    0{idx + 1}
                  </span>
                  <PlayerAvatar
                    player={player}
                    size="sm"
                    accentColor={teamsMap.get(player.teamId)?.primaryColor}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">
                      {player.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {teamsMap.get(player.teamId)?.shortName ?? 'CLB'} · {player.role}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-xs font-semibold text-emerald-400">
                    {stats.mvpPoints} pts
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {stats.runs}R · {stats.wickets}W
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-white">
                Recent Match Results & Upcoming
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('matches')}
                className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                All Matches
              </button>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {matches.slice(0, 4).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMatch(m.id)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-white/[0.02] px-1 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white truncate">
                      {m.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400 truncate">
                      {m.date} · {m.venue} ·{' '}
                      <span className={m.status === 'live' ? 'text-emerald-400 font-medium' : ''}>
                        {m.status === 'live'
                          ? 'Live Now'
                          : m.resultSummary || 'Scheduled Fixture'}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-500 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Tournament Updates & Club Win %
              </h3>
              {activeTournament ? (
                <button
                  type="button"
                  onClick={() => onNavigate('tournaments')}
                  className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  {activeTournament.name}
                </button>
              ) : (
                <Award className="h-4 w-4 text-emerald-400" />
              )}
            </div>
            <div className="space-y-2.5">
              {teams.map((t) => {
                const st = teamStats.get(t.id);
                return (
                  <div key={t.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{t.name}</span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {st?.won ?? 0}W - {st?.lost ?? 0}L ({st?.winPct ?? 0}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#060B14]">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${Math.min(100, st?.winPct ?? 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
