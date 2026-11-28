import { useState } from 'react';
import { Trophy } from 'lucide-react';
import type { PublicAppState } from '../shared/types.ts';
import { computeAllPlayerCareers } from '../shared/cricketEngine.ts';
import { PlayerAvatar } from './PlayerAvatar.tsx';

type LeaderboardKey =
  | 'runs'
  | 'sixes'
  | 'fours'
  | 'batAvg'
  | 'strikeRate'
  | 'wickets'
  | 'economy'
  | 'bestBowling'
  | 'catches'
  | 'potm'
  | 'mvp';

const LEADERBOARD_TABS: { key: LeaderboardKey; label: string }[] = [
  { key: 'mvp', label: 'MVP Rankings' },
  { key: 'runs', label: 'Highest Runs' },
  { key: 'sixes', label: 'Most Sixes' },
  { key: 'fours', label: 'Most Fours' },
  { key: 'batAvg', label: 'Batting Avg' },
  { key: 'strikeRate', label: 'Strike Rate' },
  { key: 'wickets', label: 'Most Wickets' },
  { key: 'economy', label: 'Best Economy' },
  { key: 'bestBowling', label: 'Best Bowling' },
  { key: 'catches', label: 'Most Catches' },
  { key: 'potm', label: 'POTM Awards' },
];

interface RecordsViewProps {
  state: PublicAppState;
  onOpenPlayer: (playerId: string) => void;
}

export function RecordsView({ state, onOpenPlayer }: RecordsViewProps) {
  const [activeTab, setActiveTab] = useState<LeaderboardKey>('mvp');
  const teamsMap = new Map(state.teams.map((t) => [t.id, t]));
  const careers = computeAllPlayerCareers(state.players, state.teams, state.matches);

  const rows = state.players
    .map((p) => ({ player: p, st: careers.get(p.id)! }))
    .filter((x) => {
      if (!x.st) return false;
      if (activeTab === 'economy') return x.st.legalBallsBowled >= 6;
      if (activeTab === 'strikeRate' || activeTab === 'batAvg') return x.st.ballsFaced >= 6;
      if (activeTab === 'bestBowling' || activeTab === 'wickets') return x.st.bowlingInnings > 0;
      return true;
    })
    .sort((a, b) => {
      switch (activeTab) {
        case 'runs':
          return b.st.runs - a.st.runs;
        case 'sixes':
          return b.st.sixes - a.st.sixes;
        case 'fours':
          return b.st.fours - a.st.fours;
        case 'batAvg':
          return b.st.battingAverage - a.st.battingAverage;
        case 'strikeRate':
          return b.st.strikeRate - a.st.strikeRate;
        case 'wickets':
          return b.st.wickets - a.st.wickets || a.st.economy - b.st.economy;
        case 'economy':
          return a.st.economy - b.st.economy;
        case 'bestBowling':
          return (
            b.st.bestBowlingWickets - a.st.bestBowlingWickets ||
            a.st.bestBowlingRuns - b.st.bestBowlingRuns
          );
        case 'catches':
          return b.st.catches - a.st.catches;
        case 'potm':
          return b.st.potmAwards - a.st.potmAwards || b.st.mvpPoints - a.st.mvpPoints;
        case 'mvp':
        default:
          return b.st.mvpPoints - a.st.mvpPoints;
      }
    });

  const formatMetric = (st: (typeof rows)[number]['st']) => {
    switch (activeTab) {
      case 'runs':
        return `${st.runs} runs`;
      case 'sixes':
        return `${st.sixes} sixes`;
      case 'fours':
        return `${st.fours} fours`;
      case 'batAvg':
        return `${st.battingAverage.toFixed(2)} avg`;
      case 'strikeRate':
        return `${st.strikeRate.toFixed(1)} SR`;
      case 'wickets':
        return `${st.wickets} wkts`;
      case 'economy':
        return `${st.economy.toFixed(2)} econ`;
      case 'bestBowling':
        return `${st.bestBowlingWickets}/${st.bestBowlingRuns}`;
      case 'catches':
        return `${st.catches} catches`;
      case 'potm':
        return `${st.potmAwards} awards`;
      case 'mvp':
      default:
        return `${st.mvpPoints} pts`;
    }
  };

  return (
    <div className="space-y-6">
      {/* Category Selector */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.07] bg-[#0B1220] p-2">
        {LEADERBOARD_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Leaderboard Table */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#0B1220] overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-base font-semibold text-white">
              {LEADERBOARD_TABS.find((t) => t.key === activeTab)?.label}
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Computed from {state.matches.length} recorded matches
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-slate-400">
                <th className="px-5 py-3 font-medium">Rank</th>
                <th className="px-4 py-3 font-medium">Player</th>
                <th className="px-3 py-3 font-medium">Team</th>
                <th className="px-3 py-3 text-right font-medium">Mat</th>
                <th className="px-3 py-3 text-right font-medium">Runs</th>
                <th className="px-3 py-3 text-right font-medium">Wkts</th>
                <th className="px-3 py-3 text-right font-medium">Catches</th>
                <th className="px-5 py-3 text-right font-medium">Primary Stat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map(({ player, st }, idx) => {
                const team = teamsMap.get(player.teamId);
                return (
                  <tr
                    key={player.id}
                    onClick={() => onOpenPlayer(player.id)}
                    className="cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-5 py-3 font-mono font-semibold text-slate-400 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <PlayerAvatar
                          player={player}
                          size="sm"
                          accentColor={team?.primaryColor}
                        />
                        <div>
                          <div className="font-medium text-white">{player.name}</div>
                          <div className="text-[11px] text-slate-400">{player.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-300">{team?.shortName ?? '-'}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-300">
                      {st.matches}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-200">
                      {st.runs}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-200">
                      {st.wickets}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-300">
                      {st.catches}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold text-emerald-400 tabular-nums">
                      {formatMetric(st)}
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
