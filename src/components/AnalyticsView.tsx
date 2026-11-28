import { useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import type { PublicAppState } from '../shared/types.ts';
import {
  computeAllPlayerCareers,
  computeInningsSummary,
  computeTeamStats,
} from '../shared/cricketEngine.ts';
import {
  exportSeasonAnalyticsExcel,
  exportSeasonAnalyticsPdf,
} from '../lib/exports.ts';
import { PerformanceBarChart } from './Charts.tsx';

interface AnalyticsViewProps {
  state: PublicAppState;
  onOpenPlayer: (playerId: string) => void;
}

export function AnalyticsView({ state, onOpenPlayer }: AnalyticsViewProps) {
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>('ALL');

  const scopedMatches =
    selectedTournamentId === 'ALL'
      ? state.matches
      : state.matches.filter((m) => m.tournamentId === selectedTournamentId);

  const playersMap = new Map(state.players.map((p) => [p.id, p]));
  const teamsMap = new Map(state.teams.map((t) => [t.id, t]));
  const careers = computeAllPlayerCareers(state.players, state.teams, scopedMatches);
  const teamStats = computeTeamStats(state.teams, state.players, scopedMatches);

  const topBattersChart = [...state.players]
    .map((p) => ({
      player: p,
      st: careers.get(p.id)!,
    }))
    .filter((x) => x.st && x.st.runs > 0)
    .sort((a, b) => b.st.runs - a.st.runs)
    .slice(0, 8)
    .map((x) => ({
      label: x.player.name.split(' ')[0],
      value: x.st.runs,
      secondaryValue: Math.round(x.st.strikeRate),
      hint: `${x.player.name}: ${x.st.runs} runs · SR ${x.st.strikeRate.toFixed(1)}`,
    }));

  const topBowlersChart = [...state.players]
    .map((p) => ({
      player: p,
      st: careers.get(p.id)!,
    }))
    .filter((x) => x.st && x.st.legalBallsBowled > 0)
    .sort((a, b) => b.st.wickets - a.st.wickets || a.st.economy - b.st.economy)
    .slice(0, 8)
    .map((x) => ({
      label: x.player.name.split(' ')[0],
      value: x.st.wickets,
      secondaryValue: Number(x.st.economy.toFixed(1)),
      hint: `${x.player.name}: ${x.st.wickets} wkts · Econ ${x.st.economy.toFixed(2)}`,
    }));

  const teamScoringChart = state.teams.map((t) => {
    const st = teamStats.get(t.id);
    return {
      label: t.shortName,
      value: st?.runsFor ?? 0,
      secondaryValue: st?.runsAgainst ?? 0,
      hint: `${t.name}: ${st?.runsFor ?? 0} scored / ${st?.runsAgainst ?? 0} conceded`,
    };
  });

  const matchProgression = [...scopedMatches]
    .filter((m) => m.status !== 'scheduled')
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m) => {
      const totalRuns = m.innings.reduce(
        (acc, inn) => acc + computeInningsSummary(inn, playersMap).totalRuns,
        0,
      );
      return {
        label: m.date.slice(5),
        value: totalRuns,
        hint: `${m.title}: ${totalRuns} combined runs`,
      };
    });

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <select
            value={selectedTournamentId}
            onChange={(e) => setSelectedTournamentId(e.target.value)}
            aria-label="Filter analytics by tournament"
            className="min-h-[42px] rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">All Seasons & Tournaments</option>
            {state.tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.season})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportSeasonAnalyticsPdf(
                state.players,
                state.teams,
                scopedMatches,
                state.tournaments,
              )
            }
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-4 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportSeasonAnalyticsExcel(state.players, state.teams, scopedMatches)
            }
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-4 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 print-surface">
          <h3 className="font-display text-base font-semibold text-white mb-1">
            Batting Volume vs Strike Rate
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Top 8 run scorers (green) alongside strike rate index (sky)
          </p>
          <PerformanceBarChart
            data={topBattersChart}
            primaryLabel="Runs"
            secondaryLabel="Strike Rate"
            height={210}
          />
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 print-surface">
          <h3 className="font-display text-base font-semibold text-white mb-1">
            Bowling Wickets vs Economy
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Leading wicket takers (green) compared against economy rate (sky)
          </p>
          <PerformanceBarChart
            data={topBowlersChart}
            primaryLabel="Wickets"
            secondaryLabel="Economy"
            height={210}
          />
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 print-surface">
          <h3 className="font-display text-base font-semibold text-white mb-1">
            Team Runs Scored vs Conceded
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Net attacking and defensive output by club
          </p>
          <PerformanceBarChart
            data={teamScoringChart}
            primaryLabel="Runs For"
            secondaryLabel="Runs Against"
            height={200}
          />
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 print-surface">
          <h3 className="font-display text-base font-semibold text-white mb-1">
            Match-by-Match Scoring Progression
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Combined match aggregate runs across the selected window
          </p>
          <PerformanceBarChart
            data={matchProgression}
            primaryLabel="Total Runs"
            height={200}
          />
        </div>
      </div>

      {/* Complete Season Ledger */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] overflow-hidden print-surface">
        <div className="border-b border-white/[0.06] px-5 py-3.5">
          <h3 className="font-display text-sm font-semibold text-white print-text-dark">
            Complete Season Player Matrix
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-slate-400">
                <th className="px-5 py-3 font-medium">Player</th>
                <th className="px-3 py-3 font-medium">Team</th>
                <th className="px-3 py-3 text-right font-medium">M</th>
                <th className="px-3 py-3 text-right font-medium">Runs</th>
                <th className="px-3 py-3 text-right font-medium">Avg</th>
                <th className="px-3 py-3 text-right font-medium">SR</th>
                <th className="px-3 py-3 text-right font-medium">Wkts</th>
                <th className="px-3 py-3 text-right font-medium">Econ</th>
                <th className="px-3 py-3 text-right font-medium">Dis</th>
                <th className="px-5 py-3 text-right font-medium">MVP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {state.players.map((p) => {
                const c = careers.get(p.id);
                return (
                  <tr
                    key={p.id}
                    onClick={() => onOpenPlayer(p.id)}
                    className="cursor-pointer hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-2.5 font-medium text-white print-text-dark">
                      {p.name}
                    </td>
                    <td className="px-3 py-2.5 text-slate-400">
                      {teamsMap.get(p.teamId)?.shortName ?? '-'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-300">
                      {c?.matches ?? 0}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-white">
                      {c?.runs ?? 0}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-300">
                      {(c?.battingAverage ?? 0).toFixed(1)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-300">
                      {(c?.strikeRate ?? 0).toFixed(1)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-400">
                      {c?.wickets ?? 0}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-300">
                      {(c?.economy ?? 0).toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-300">
                      {c?.totalDismissals ?? 0}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono font-semibold tabular-nums text-white">
                      {c?.mvpPoints ?? 0}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
