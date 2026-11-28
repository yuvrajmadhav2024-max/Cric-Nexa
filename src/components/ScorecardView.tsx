import { useState } from 'react';
import { ArrowLeft, Award, Check, Download, FileSpreadsheet, Printer, Share2 } from 'lucide-react';
import type { Match, Player, Team } from '../shared/types.ts';
import { computeInningsSummary } from '../shared/cricketEngine.ts';
import {
  exportMatchScorecardExcel,
  exportMatchScorecardPdf,
} from '../lib/exports.ts';
import { PerformanceBarChart, WormLineChart } from './Charts.tsx';

interface ScorecardViewProps {
  match: Match;
  players: Player[];
  teams: Team[];
  onBack?: () => void;
  onSelectPlayer?: (playerId: string) => void;
}

export function ScorecardView({
  match,
  players,
  teams,
  onBack,
  onSelectPlayer,
}: ScorecardViewProps) {
  const [selectedInnings, setSelectedInnings] = useState<number>(
    match.innings[0]?.inningsNumber ?? 1,
  );
  const [copiedShare, setCopiedShare] = useState(false);

  const playersMap = new Map(players.map((p) => [p.id, p]));
  const teamsMap = new Map(teams.map((t) => [t.id, t]));

  const summaries = match.innings.map((inn) => computeInningsSummary(inn, playersMap));
  const activeSummary =
    summaries.find((s) => s.inningsNumber === selectedInnings) ?? summaries[0];

  const potm = match.playerOfMatchId ? playersMap.get(match.playerOfMatchId) : undefined;
  const tossTeam = match.tossWinnerId ? teamsMap.get(match.tossWinnerId) : undefined;

  const handleShare = async () => {
    const scoreLines = summaries
      .map(
        (s) =>
          `${teamsMap.get(s.battingTeamId)?.shortName ?? 'Team'}: ${s.totalRuns}/${s.wickets} (${s.oversText} ov)`,
      )
      .join(' | ');
    const shareText = `CRICNEXA Match Report: ${match.title}\n${scoreLines}\n${match.resultSummary || 'In Progress'}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: match.title, text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2500);
      }
    } catch {
      // Share cancelled
    }
  };

  // Compute cumulative worm series for both innings
  const buildCumulative = (s?: (typeof summaries)[number]) => {
    if (!s) return [];
    let running = 0;
    return s.overSummaries.map((o) => {
      running += o.runs;
      return running;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Matches
            </button>
          )}
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              {match.title}
            </h2>
            <p className="text-xs text-slate-400">
              {match.format} · {match.oversLimit} Overs · {match.venue} · {match.date}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
          >
            {copiedShare ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
            {copiedShare ? 'Copied' : 'Share'}
          </button>
          <button
            type="button"
            onClick={() => exportMatchScorecardPdf(match, players, teams)}
            className="flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <Download className="h-3.5 w-3.5" />
            PDF Scorecard
          </button>
          <button
            type="button"
            onClick={() => exportMatchScorecardExcel(match, players, teams)}
            className="flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Match Header Summary */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 print-surface">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-400">
              {match.status === 'live'
                ? 'Live Match in Progress'
                : match.status === 'completed'
                  ? match.resultSummary || 'Match Completed'
                  : 'Scheduled Fixture'}
            </p>
            {tossTeam && (
              <p className="text-xs text-slate-400 print-muted">
                Toss: {tossTeam.name} elected to {match.tossDecision ?? 'bat'} first
              </p>
            )}
          </div>
          {potm && (
            <button
              type="button"
              onClick={() => onSelectPlayer?.(potm.id)}
              className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2 text-left hover:bg-amber-500/15"
            >
              <Award className="h-4 w-4 text-amber-400 shrink-0" />
              <div>
                <div className="text-[11px] text-amber-300/80">Player of the Match</div>
                <div className="text-xs font-semibold text-white">{potm.name}</div>
              </div>
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {summaries.map((sum) => {
            const team = teamsMap.get(sum.battingTeamId);
            return (
              <div
                key={sum.inningsNumber}
                className="flex items-center justify-between rounded-xl bg-[#060B14] px-4 py-3 border border-white/[0.05]"
              >
                <div>
                  <div className="text-xs text-slate-400">
                    Innings {sum.inningsNumber} · {team?.shortName ?? 'TEAM'}
                  </div>
                  <div className="font-display text-base font-semibold text-white">
                    {team?.name ?? 'Team'}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-xl font-bold text-emerald-400">
                    {sum.totalRuns}/{sum.wickets}
                  </div>
                  <div className="text-xs text-slate-400">
                    {sum.oversText} ov · RR {sum.runRate.toFixed(2)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Innings Tabs */}
      {summaries.length > 0 && activeSummary ? (
        <>
          <div className="flex items-center gap-1 rounded-xl border border-white/[0.07] bg-[#0B1220] p-1 w-fit no-print">
            {summaries.map((sum) => {
              const team = teamsMap.get(sum.battingTeamId);
              const active = activeSummary.inningsNumber === sum.inningsNumber;
              return (
                <button
                  key={sum.inningsNumber}
                  type="button"
                  onClick={() => setSelectedInnings(sum.inningsNumber)}
                  className={`rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {team?.shortName ?? `Inn ${sum.inningsNumber}`} Batting ({sum.totalRuns}/{sum.wickets})
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              {/* Batting Table */}
              <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0B1220] print-surface">
                <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
                  <h3 className="font-display text-sm font-semibold text-white print-text-dark">
                    {teamsMap.get(activeSummary.battingTeamId)?.name ?? 'Batting'} Scorecard
                  </h3>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    Extras: {activeSummary.extras.total} (wd {activeSummary.extras.wides}, nb{' '}
                    {activeSummary.extras.noBalls}, b {activeSummary.extras.byes}, lb{' '}
                    {activeSummary.extras.legByes})
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-slate-400">
                        <th className="px-5 py-3 font-medium">Batter</th>
                        <th className="px-3 py-3 font-medium">Dismissal</th>
                        <th className="px-3 py-3 text-right font-medium">R</th>
                        <th className="px-3 py-3 text-right font-medium">B</th>
                        <th className="px-3 py-3 text-right font-medium">4s</th>
                        <th className="px-3 py-3 text-right font-medium">6s</th>
                        <th className="px-5 py-3 text-right font-medium">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {activeSummary.battingCard.map((row) => {
                        const player = playersMap.get(row.playerId);
                        return (
                          <tr key={row.playerId} className="hover:bg-white/[0.02]">
                            <td className="px-5 py-2.5 font-medium text-white print-text-dark">
                              <button
                                type="button"
                                onClick={() => onSelectPlayer?.(row.playerId)}
                                className="hover:text-emerald-400 text-left"
                              >
                                {player?.name ?? row.playerId}
                                {!row.isOut && ' *'}
                              </button>
                            </td>
                            <td className="px-3 py-2.5 text-slate-400 print-muted">
                              {row.dismissalText}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-white tabular-nums print-text-dark">
                              {row.runs}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {row.balls}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {row.fours}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {row.sixes}
                            </td>
                            <td className="px-5 py-2.5 text-right font-mono text-emerald-400 tabular-nums">
                              {row.strikeRate.toFixed(1)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bowling Table */}
              <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0B1220] print-surface">
                <div className="border-b border-white/[0.06] px-5 py-3.5">
                  <h3 className="font-display text-sm font-semibold text-white print-text-dark">
                    {teamsMap.get(activeSummary.bowlingTeamId)?.name ?? 'Bowling'} Figures
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-slate-400">
                        <th className="px-5 py-3 font-medium">Bowler</th>
                        <th className="px-3 py-3 text-right font-medium">O</th>
                        <th className="px-3 py-3 text-right font-medium">M</th>
                        <th className="px-3 py-3 text-right font-medium">R</th>
                        <th className="px-3 py-3 text-right font-medium">W</th>
                        <th className="px-3 py-3 text-right font-medium">Econ</th>
                        <th className="px-5 py-3 text-right font-medium">Wd/Nb</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {activeSummary.bowlingCard.map((row) => {
                        const bowler = playersMap.get(row.playerId);
                        return (
                          <tr key={row.playerId} className="hover:bg-white/[0.02]">
                            <td className="px-5 py-2.5 font-medium text-white print-text-dark">
                              <button
                                type="button"
                                onClick={() => onSelectPlayer?.(row.playerId)}
                                className="hover:text-emerald-400 text-left"
                              >
                                {bowler?.name ?? row.playerId}
                              </button>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {row.overs}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {row.maidens}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {row.runsConceded}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-emerald-400 tabular-nums">
                              {row.wickets}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-200 tabular-nums">
                              {row.economy.toFixed(2)}
                            </td>
                            <td className="px-5 py-2.5 text-right font-mono text-slate-400 tabular-nums">
                              {row.wides}/{row.noBalls}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Column: Fall of Wickets, Over Chart, Highlights */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 print-surface">
                <h3 className="font-display text-sm font-semibold text-white mb-3">
                  Fall of Wickets
                </h3>
                {activeSummary.fallOfWickets.length === 0 ? (
                  <p className="text-xs text-slate-500">No wickets fell in this innings.</p>
                ) : (
                  <div className="space-y-2 divide-y divide-white/[0.05]">
                    {activeSummary.fallOfWickets.map((fow) => (
                      <div
                        key={fow.wicketNumber}
                        className="flex items-center justify-between pt-2 first:pt-0 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                            {fow.wicketNumber}-{fow.score}
                          </span>
                          <span className="ml-2 text-slate-200">
                            {playersMap.get(fow.batsmanId)?.name ?? fow.batsmanId}
                          </span>
                        </div>
                        <span className="font-mono text-slate-400 tabular-nums">
                          {fow.overs} ov
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 no-print">
                <h3 className="font-display text-sm font-semibold text-white mb-3">
                  Manhattan Over Runs
                </h3>
                <PerformanceBarChart
                  primaryLabel="Runs"
                  height={165}
                  data={activeSummary.overSummaries.map((ov) => ({
                    label: `O${ov.overNumber + 1}`,
                    value: ov.runs,
                    hint: `Over ${ov.overNumber + 1} (${ov.wickets} wkts)`,
                  }))}
                />
              </div>

              {summaries.length > 0 && (
                <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5 no-print">
                  <h3 className="font-display text-sm font-semibold text-white mb-3">
                    Run Progression Worm
                  </h3>
                  <WormLineChart
                    seriesA={buildCumulative(summaries[0])}
                    seriesB={summaries[1] ? buildCumulative(summaries[1]) : undefined}
                    labelA={teamsMap.get(summaries[0].battingTeamId)?.shortName ?? 'Inn 1'}
                    labelB={
                      summaries[1]
                        ? teamsMap.get(summaries[1].battingTeamId)?.shortName ?? 'Inn 2'
                        : undefined
                    }
                  />
                </div>
              )}

              {match.highlights && match.highlights.length > 0 && (
                <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-5">
                  <h3 className="font-display text-sm font-semibold text-white mb-2.5">
                    Match Highlights
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-300">
                    {match.highlights.map((h, i) => (
                      <li key={i} className="leading-relaxed">
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] p-8 text-center text-sm text-slate-400">
          This match is scheduled and scoring has not started yet.
        </div>
      )}
    </div>
  );
}
