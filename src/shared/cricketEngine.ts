import type {
  Delivery,
  InningsState,
  Match,
  Player,
  Team,
  Tournament,
} from './types.ts';

export interface InningsBattingRow {
  playerId: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissalText: string;
  battingPosition: number;
}

export interface InningsBowlingRow {
  playerId: string;
  legalBalls: number;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overs: string;
  batsmanId: string;
  dismissalText: string;
}

export interface CommentaryItem {
  id: string;
  overLabel: string;
  text: string;
  isWicket: boolean;
  isBoundary: boolean;
  runs: number;
}

export interface InningsSummary {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  oversText: string;
  runRate: number;
  extras: {
    total: number;
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
  };
  battingCard: InningsBattingRow[];
  bowlingCard: InningsBowlingRow[];
  fallOfWickets: FallOfWicket[];
  partnership: {
    runs: number;
    balls: number;
  };
  overSummaries: {
    overNumber: number;
    runs: number;
    wickets: number;
    balls: { label: string; isWicket: boolean; isBoundary: boolean; isExtra: boolean }[];
  }[];
  commentaryFeed: CommentaryItem[];
  computedStrikerId: string;
  computedNonStrikerId: string;
  computedBowlerId: string;
  needsNewBowler: boolean;
  needsNewBatsman: boolean;
}

export interface PlayerCareerStats {
  playerId: string;
  matches: number;
  battingInnings: number;
  runs: number;
  ballsFaced: number;
  notOuts: number;
  fours: number;
  sixes: number;
  highestScore: number;
  highestNotOut: boolean;
  fifties: number;
  hundreds: number;
  battingAverage: number;
  strikeRate: number;
  battingConsistency: number;
  recentBatting: {
    matchId: string;
    date: string;
    runs: number;
    balls: number;
    notOut: boolean;
    opponent: string;
  }[];
  bowlingInnings: number;
  legalBallsBowled: number;
  oversBowled: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
  bowlingAverage: number;
  bowlingStrikeRate: number;
  bowlingConsistency: number;
  bestBowlingWickets: number;
  bestBowlingRuns: number;
  recentBowling: {
    matchId: string;
    date: string;
    wickets: number;
    runs: number;
    overs: string;
    opponent: string;
  }[];
  catches: number;
  runOuts: number;
  stumpings: number;
  totalDismissals: number;
  potmAwards: number;
  mvpPoints: number;
}

export interface TeamStats {
  teamId: string;
  matches: number;
  won: number;
  lost: number;
  tied: number;
  winPct: number;
  runsFor: number;
  oversForDecimal: number;
  runsAgainst: number;
  oversAgainstDecimal: number;
  nrr: number;
}

export interface TournamentStanding {
  teamId: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
  runsFor: number;
  oversForDecimal: number;
  runsAgainst: number;
  oversAgainstDecimal: number;
  nrr: number;
}

export function formatOvers(legalBalls: number): string {
  const completedOvers = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completedOvers}.${rem}`;
}

export function oversToDecimal(legalBalls: number): number {
  return legalBalls / 6;
}

export function isLegalDelivery(d: Delivery): boolean {
  return d.extraType !== 'wide' && d.extraType !== 'no_ball';
}

export function deliveryTotalRuns(d: Delivery): number {
  return d.runsOffBat + d.extraRuns;
}

export function deliveryBowlerRuns(d: Delivery): number {
  if (d.extraType === 'bye' || d.extraType === 'leg_bye') {
    return 0;
  }
  return d.runsOffBat + d.extraRuns;
}

export function buildAutoCommentary(
  d: Delivery,
  playersMap: Map<string, Player>,
): string {
  if (d.commentary && d.commentary.trim()) return d.commentary.trim();
  const bowler = playersMap.get(d.bowlerId)?.name ?? 'Bowler';
  const striker = playersMap.get(d.strikerId)?.name ?? 'Batter';
  const fielder = d.fielderId ? playersMap.get(d.fielderId)?.name ?? 'Fielder' : 'Fielder';

  if (d.isWicket) {
    if (d.wicketType === 'caught') {
      return `${bowler} to ${striker}, OUT! Caught by ${fielder}!`;
    }
    if (d.wicketType === 'bowled') {
      return `${bowler} to ${striker}, OUT! Clean bowled!`;
    }
    if (d.wicketType === 'lbw') {
      return `${bowler} to ${striker}, OUT! Trapped LBW in front!`;
    }
    if (d.wicketType === 'stumped') {
      return `${bowler} to ${striker}, OUT! Sharp stumping by ${fielder}!`;
    }
    if (d.wicketType === 'run_out') {
      return `${bowler} to ${striker}, OUT! Direct hit run out by ${fielder}!`;
    }
    return `${bowler} to ${striker}, OUT! Hit wicket!`;
  }

  if (d.extraType === 'wide') {
    return `${bowler} to ${striker}, Wide ball (${d.extraRuns} extra${d.extraRuns > 1 ? 's' : ''}).`;
  }
  if (d.extraType === 'no_ball') {
    return `${bowler} to ${striker}, No Ball! ${d.runsOffBat > 0 ? `${d.runsOffBat} off the bat.` : 'Free hit coming up.'}`;
  }
  if (d.extraType === 'bye') {
    return `${bowler} to ${striker}, ${d.extraRuns} bye${d.extraRuns === 1 ? '' : 's'}.`;
  }
  if (d.extraType === 'leg_bye') {
    return `${bowler} to ${striker}, ${d.extraRuns} leg bye${d.extraRuns === 1 ? '' : 's'}.`;
  }
  if (d.runsOffBat === 6) {
    return `${bowler} to ${striker}, SIX! Massive strike sent deep over the ropes!`;
  }
  if (d.runsOffBat === 4) {
    return `${bowler} to ${striker}, FOUR! Timed cleanly through the gap.`;
  }
  if (d.runsOffBat === 0) {
    return `${bowler} to ${striker}, dot ball, disciplined line.`;
  }
  return `${bowler} to ${striker}, ${d.runsOffBat} run${d.runsOffBat === 1 ? '' : 's'} taken.`;
}

export function computeInningsSummary(
  innings: InningsState,
  playersMap: Map<string, Player>,
): InningsSummary {
  let totalRuns = 0;
  let wickets = 0;
  let legalBalls = 0;
  let wides = 0;
  let noBalls = 0;
  let byes = 0;
  let legByes = 0;

  const battingMap = new Map<string, InningsBattingRow>();
  const bowlingMap = new Map<string, InningsBowlingRow>();
  const fallOfWickets: FallOfWicket[] = [];
  const commentaryFeed: CommentaryItem[] = [];

  const ensureBatter = (playerId: string) => {
    if (!playerId) return null;
    let row = battingMap.get(playerId);
    if (!row) {
      row = {
        playerId,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        dismissalText: 'not out',
        battingPosition: battingMap.size + 1,
      };
      battingMap.set(playerId, row);
    }
    return row;
  };

  const ensureBowler = (playerId: string) => {
    if (!playerId) return null;
    let row = bowlingMap.get(playerId);
    if (!row) {
      row = {
        playerId,
        legalBalls: 0,
        overs: '0.0',
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        economy: 0,
        wides: 0,
        noBalls: 0,
      };
      bowlingMap.set(playerId, row);
    }
    return row;
  };

  if (innings.strikerId) ensureBatter(innings.strikerId);
  if (innings.nonStrikerId) ensureBatter(innings.nonStrikerId);

  let partnershipRuns = 0;
  let partnershipBalls = 0;

  const overGroups = new Map<
    number,
    {
      bowlerId: string;
      legalCount: number;
      bowlerRuns: number;
      totalRuns: number;
      wickets: number;
      balls: { label: string; isWicket: boolean; isBoundary: boolean; isExtra: boolean }[];
    }
  >();

  let currentStriker = innings.strikerId;
  let currentNonStriker = innings.nonStrikerId;
  let currentBowler = innings.bowlerId;

  const getPlayerShort = (id?: string) => {
    if (!id) return 'Fielder';
    return playersMap.get(id)?.name ?? 'Player';
  };

  for (const d of innings.deliveries) {
    const batter = ensureBatter(d.strikerId);
    ensureBatter(d.nonStrikerId);
    const bowler = ensureBowler(d.bowlerId);

    currentStriker = d.strikerId;
    currentNonStriker = d.nonStrikerId;
    currentBowler = d.bowlerId;

    const legal = isLegalDelivery(d);
    const totalBallRuns = deliveryTotalRuns(d);
    const bowlerBallRuns = deliveryBowlerRuns(d);

    totalRuns += totalBallRuns;
    partnershipRuns += totalBallRuns;

    if (d.extraType === 'wide') wides += d.extraRuns;
    if (d.extraType === 'no_ball') noBalls += d.extraRuns;
    if (d.extraType === 'bye') byes += d.extraRuns;
    if (d.extraType === 'leg_bye') legByes += d.extraRuns;

    if (legal) {
      legalBalls += 1;
      partnershipBalls += 1;
      if (bowler) bowler.legalBalls += 1;
    }

    if (batter) {
      if (d.extraType !== 'wide') {
        batter.balls += 1;
        batter.runs += d.runsOffBat;
        if (d.runsOffBat === 4) batter.fours += 1;
        if (d.runsOffBat === 6) batter.sixes += 1;
      }
    }

    if (bowler) {
      bowler.runsConceded += bowlerBallRuns;
      if (d.extraType === 'wide') bowler.wides += 1;
      if (d.extraType === 'no_ball') bowler.noBalls += 1;
    }

    const currentOverIdx = Math.floor((legalBalls - (legal ? 1 : 0)) / 6);
    const overKey = d.overNumber ?? currentOverIdx;
    let og = overGroups.get(overKey);
    if (!og) {
      og = {
        bowlerId: d.bowlerId,
        legalCount: 0,
        bowlerRuns: 0,
        totalRuns: 0,
        wickets: 0,
        balls: [],
      };
      overGroups.set(overKey, og);
    }
    if (legal) og.legalCount += 1;
    og.bowlerRuns += bowlerBallRuns;
    og.totalRuns += totalBallRuns;

    let ballLabel = String(d.runsOffBat);
    if (d.extraType === 'wide') {
      ballLabel = d.extraRuns > 1 ? `${d.extraRuns}Wd` : 'Wd';
    } else if (d.extraType === 'no_ball') {
      ballLabel = d.runsOffBat > 0 ? `${d.runsOffBat}Nb` : 'Nb';
    } else if (d.extraType === 'bye') {
      ballLabel = `${d.extraRuns}B`;
    } else if (d.extraType === 'leg_bye') {
      ballLabel = `${d.extraRuns}Lb`;
    }
    if (d.isWicket) {
      ballLabel = totalBallRuns > 0 ? `W+${totalBallRuns}` : 'W';
    }

    og.balls.push({
      label: ballLabel,
      isWicket: d.isWicket,
      isBoundary: d.runsOffBat === 4 || d.runsOffBat === 6,
      isExtra: d.extraType !== 'none',
    });

    commentaryFeed.push({
      id: d.id,
      overLabel: formatOvers(legalBalls),
      text: buildAutoCommentary(d, playersMap),
      isWicket: d.isWicket,
      isBoundary: d.runsOffBat === 4 || d.runsOffBat === 6,
      runs: totalBallRuns,
    });

    let crossedRuns = d.runsOffBat;
    if (d.extraType === 'bye' || d.extraType === 'leg_bye') {
      crossedRuns += d.extraRuns;
    } else if (d.extraType === 'wide' || d.extraType === 'no_ball') {
      crossedRuns += Math.max(0, d.extraRuns - 1);
    }
    if (crossedRuns % 2 === 1) {
      const tmp = currentStriker;
      currentStriker = currentNonStriker;
      currentNonStriker = tmp;
    }

    if (d.isWicket) {
      wickets += 1;
      og.wickets += 1;
      const outId = d.dismissedPlayerId || d.strikerId;
      const outBatter = ensureBatter(outId);
      const bowlerName = getPlayerShort(d.bowlerId);
      const fielderName = getPlayerShort(d.fielderId);
      let dText = `b ${bowlerName}`;
      if (d.wicketType === 'caught') dText = `c ${fielderName} b ${bowlerName}`;
      else if (d.wicketType === 'lbw') dText = `lbw b ${bowlerName}`;
      else if (d.wicketType === 'stumped') dText = `st ${fielderName} b ${bowlerName}`;
      else if (d.wicketType === 'run_out') dText = `run out (${fielderName})`;
      else if (d.wicketType === 'hit_wicket') dText = `hit wkt b ${bowlerName}`;

      if (outBatter) {
        outBatter.isOut = true;
        outBatter.dismissalText = dText;
      }

      if (bowler && d.wicketType !== 'run_out') {
        bowler.wickets += 1;
      }

      fallOfWickets.push({
        wicketNumber: wickets,
        score: totalRuns,
        overs: formatOvers(legalBalls),
        batsmanId: outId,
        dismissalText: dText,
      });

      partnershipRuns = 0;
      partnershipBalls = 0;

      if (outId === currentStriker) {
        currentStriker = '';
      } else if (outId === currentNonStriker) {
        currentNonStriker = '';
      }
    }

    if (legal && legalBalls % 6 === 0) {
      const tmp = currentStriker;
      currentStriker = currentNonStriker;
      currentNonStriker = tmp;
    }
  }

  for (const [, og] of overGroups.entries()) {
    if (og.legalCount === 6 && og.bowlerRuns === 0) {
      const b = bowlingMap.get(og.bowlerId);
      if (b) b.maidens += 1;
    }
  }

  const battingCard = Array.from(battingMap.values())
    .sort((a, b) => a.battingPosition - b.battingPosition)
    .map((row) => ({
      ...row,
      strikeRate: row.balls > 0 ? Number(((row.runs / row.balls) * 100).toFixed(2)) : 0,
    }));

  const bowlingCard = Array.from(bowlingMap.values()).map((row) => ({
    ...row,
    overs: formatOvers(row.legalBalls),
    economy:
      row.legalBalls > 0
        ? Number((row.runsConceded / (row.legalBalls / 6)).toFixed(2))
        : 0,
  }));

  const overSummaries = Array.from(overGroups.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([overNumber, og]) => ({
      overNumber,
      runs: og.totalRuns,
      wickets: og.wickets,
      balls: og.balls,
    }));

  const extrasTotal = wides + noBalls + byes + legByes;
  const runRate =
    legalBalls > 0 ? Number((totalRuns / (legalBalls / 6)).toFixed(2)) : 0;

  const lastDelivery = innings.deliveries[innings.deliveries.length - 1];
  const justCompletedOver =
    Boolean(lastDelivery) &&
    isLegalDelivery(lastDelivery) &&
    legalBalls > 0 &&
    legalBalls % 6 === 0;

  const finalStriker = innings.strikerId || currentStriker;
  const finalNonStriker = innings.nonStrikerId || currentNonStriker;
  const finalBowler = innings.bowlerId || currentBowler;

  return {
    inningsNumber: innings.inningsNumber,
    battingTeamId: innings.battingTeamId,
    bowlingTeamId: innings.bowlingTeamId,
    totalRuns,
    wickets,
    legalBalls,
    oversText: formatOvers(legalBalls),
    runRate,
    extras: {
      total: extrasTotal,
      wides,
      noBalls,
      byes,
      legByes,
    },
    battingCard,
    bowlingCard,
    fallOfWickets,
    partnership: {
      runs: partnershipRuns,
      balls: partnershipBalls,
    },
    overSummaries,
    commentaryFeed: commentaryFeed.reverse(),
    computedStrikerId: finalStriker,
    computedNonStrikerId: finalNonStriker,
    computedBowlerId: finalBowler,
    needsNewBowler: justCompletedOver && !innings.isCompleted && finalBowler === currentBowler,
    needsNewBatsman: !currentStriker || !currentNonStriker,
  };
}

export function computeAllPlayerCareers(
  players: Player[],
  teams: Team[],
  matches: Match[],
): Map<string, PlayerCareerStats> {
  const playersMap = new Map(players.map((p) => [p.id, p]));
  const teamsMap = new Map(teams.map((t) => [t.id, t]));
  const statsMap = new Map<string, PlayerCareerStats>();

  for (const p of players) {
    statsMap.set(p.id, {
      playerId: p.id,
      matches: 0,
      battingInnings: 0,
      runs: 0,
      ballsFaced: 0,
      notOuts: 0,
      fours: 0,
      sixes: 0,
      highestScore: 0,
      highestNotOut: false,
      fifties: 0,
      hundreds: 0,
      battingAverage: 0,
      strikeRate: 0,
      battingConsistency: 0,
      recentBatting: [],
      bowlingInnings: 0,
      legalBallsBowled: 0,
      oversBowled: '0.0',
      maidens: 0,
      runsConceded: 0,
      wickets: 0,
      economy: 0,
      bowlingAverage: 0,
      bowlingStrikeRate: 0,
      bowlingConsistency: 0,
      bestBowlingWickets: 0,
      bestBowlingRuns: 0,
      recentBowling: [],
      catches: 0,
      runOuts: 0,
      stumpings: 0,
      totalDismissals: 0,
      potmAwards: 0,
      mvpPoints: 0,
    });
  }

  const sortedMatches = [...matches]
    .filter((m) => m.status === 'completed' || m.status === 'live')
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const match of sortedMatches) {
    const appearedInMatch = new Set<string>();
    if (match.playerOfMatchId) {
      const potm = statsMap.get(match.playerOfMatchId);
      if (potm) {
        potm.potmAwards += 1;
        potm.mvpPoints += 25;
      }
    }

    for (const inn of match.innings) {
      const summary = computeInningsSummary(inn, playersMap);
      const opponentTeam = teamsMap.get(inn.bowlingTeamId);
      const opponentShort = opponentTeam?.shortName ?? 'OPP';

      for (const bRow of summary.battingCard) {
        if (bRow.balls === 0 && !bRow.isOut && bRow.runs === 0) continue;
        appearedInMatch.add(bRow.playerId);
        const st = statsMap.get(bRow.playerId);
        if (!st) continue;
        st.battingInnings += 1;
        st.runs += bRow.runs;
        st.ballsFaced += bRow.balls;
        st.fours += bRow.fours;
        st.sixes += bRow.sixes;
        if (!bRow.isOut) st.notOuts += 1;
        if (bRow.runs >= 100) st.hundreds += 1;
        else if (bRow.runs >= 50) st.fifties += 1;

        if (
          bRow.runs > st.highestScore ||
          (bRow.runs === st.highestScore && !bRow.isOut && !st.highestNotOut)
        ) {
          st.highestScore = bRow.runs;
          st.highestNotOut = !bRow.isOut;
        }

        st.recentBatting.push({
          matchId: match.id,
          date: match.date,
          runs: bRow.runs,
          balls: bRow.balls,
          notOut: !bRow.isOut,
          opponent: opponentShort,
        });
      }

      const battingTeam = teamsMap.get(inn.battingTeamId);
      const bowlingOpponentShort = battingTeam?.shortName ?? 'OPP';

      for (const bowlRow of summary.bowlingCard) {
        if (bowlRow.legalBalls === 0 && bowlRow.wides === 0 && bowlRow.noBalls === 0) continue;
        appearedInMatch.add(bowlRow.playerId);
        const st = statsMap.get(bowlRow.playerId);
        if (!st) continue;
        st.bowlingInnings += 1;
        st.legalBallsBowled += bowlRow.legalBalls;
        st.maidens += bowlRow.maidens;
        st.runsConceded += bowlRow.runsConceded;
        st.wickets += bowlRow.wickets;

        if (
          bowlRow.wickets > st.bestBowlingWickets ||
          (bowlRow.wickets === st.bestBowlingWickets &&
            bowlRow.wickets > 0 &&
            (st.bestBowlingRuns === 0 || bowlRow.runsConceded < st.bestBowlingRuns))
        ) {
          st.bestBowlingWickets = bowlRow.wickets;
          st.bestBowlingRuns = bowlRow.runsConceded;
        }

        st.recentBowling.push({
          matchId: match.id,
          date: match.date,
          wickets: bowlRow.wickets,
          runs: bowlRow.runsConceded,
          overs: bowlRow.overs,
          opponent: bowlingOpponentShort,
        });
      }

      for (const d of inn.deliveries) {
        appearedInMatch.add(d.strikerId);
        appearedInMatch.add(d.nonStrikerId);
        appearedInMatch.add(d.bowlerId);
        if (d.isWicket && d.fielderId) {
          appearedInMatch.add(d.fielderId);
          const fielder = statsMap.get(d.fielderId);
          if (fielder) {
            if (d.wicketType === 'caught') fielder.catches += 1;
            else if (d.wicketType === 'run_out') fielder.runOuts += 1;
            else if (d.wicketType === 'stumped') fielder.stumpings += 1;
          }
        }
      }
    }

    for (const pid of appearedInMatch) {
      const st = statsMap.get(pid);
      if (st) st.matches += 1;
    }
  }

  for (const [, st] of statsMap.entries()) {
    const dismissals = st.battingInnings - st.notOuts;
    st.battingAverage =
      dismissals > 0
        ? Number((st.runs / dismissals).toFixed(2))
        : Number(st.runs.toFixed(2));
    st.strikeRate =
      st.ballsFaced > 0
        ? Number(((st.runs / st.ballsFaced) * 100).toFixed(2))
        : 0;

    // Batting consistency: % of innings scoring >= 15 runs
    if (st.recentBatting.length > 0) {
      const consistentInns = st.recentBatting.filter((r) => r.runs >= 15).length;
      st.battingConsistency = Math.round(
        (consistentInns / st.recentBatting.length) * 100,
      );
    }

    st.oversBowled = formatOvers(st.legalBallsBowled);
    st.economy =
      st.legalBallsBowled > 0
        ? Number((st.runsConceded / (st.legalBallsBowled / 6)).toFixed(2))
        : 0;
    st.bowlingAverage =
      st.wickets > 0 ? Number((st.runsConceded / st.wickets).toFixed(2)) : 0;
    st.bowlingStrikeRate =
      st.wickets > 0 ? Number((st.legalBallsBowled / st.wickets).toFixed(2)) : 0;

    // Bowling consistency: % of spells taking >= 1 wicket
    if (st.recentBowling.length > 0) {
      const wicketSpells = st.recentBowling.filter((r) => r.wickets >= 1).length;
      st.bowlingConsistency = Math.round(
        (wicketSpells / st.recentBowling.length) * 100,
      );
    }

    st.totalDismissals = st.catches + st.runOuts + st.stumpings;

    st.mvpPoints =
      st.mvpPoints +
      st.runs +
      st.wickets * 20 +
      st.totalDismissals * 10 +
      st.sixes * 2 +
      st.fours;

    st.recentBatting = st.recentBatting.slice(-10).reverse();
    st.recentBowling = st.recentBowling.slice(-10).reverse();
  }

  return statsMap;
}

export function computeTeamStats(
  teams: Team[],
  players: Player[],
  matches: Match[],
): Map<string, TeamStats> {
  const playersMap = new Map(players.map((p) => [p.id, p]));
  const result = new Map<string, TeamStats>();

  for (const t of teams) {
    result.set(t.id, {
      teamId: t.id,
      matches: 0,
      won: 0,
      lost: 0,
      tied: 0,
      winPct: 0,
      runsFor: 0,
      oversForDecimal: 0,
      runsAgainst: 0,
      oversAgainstDecimal: 0,
      nrr: 0,
    });
  }

  for (const m of matches) {
    if (m.status !== 'completed') continue;
    const teamA = result.get(m.teamAId);
    const teamB = result.get(m.teamBId);
    if (teamA) teamA.matches += 1;
    if (teamB) teamB.matches += 1;

    if (!m.winnerTeamId) {
      if (teamA) teamA.tied += 1;
      if (teamB) teamB.tied += 1;
    } else if (m.winnerTeamId === m.teamAId) {
      if (teamA) teamA.won += 1;
      if (teamB) teamB.lost += 1;
    } else if (m.winnerTeamId === m.teamBId) {
      if (teamB) teamB.won += 1;
      if (teamA) teamA.lost += 1;
    }

    for (const inn of m.innings) {
      const sum = computeInningsSummary(inn, playersMap);
      const effectiveOvers =
        sum.wickets >= 10 ? m.oversLimit : Math.max(0.1667, oversToDecimal(sum.legalBalls));
      const batTeam = result.get(inn.battingTeamId);
      const bowlTeam = result.get(inn.bowlingTeamId);
      if (batTeam) {
        batTeam.runsFor += sum.totalRuns;
        batTeam.oversForDecimal += effectiveOvers;
      }
      if (bowlTeam) {
        bowlTeam.runsAgainst += sum.totalRuns;
        bowlTeam.oversAgainstDecimal += effectiveOvers;
      }
    }
  }

  for (const [, st] of result.entries()) {
    st.winPct =
      st.matches > 0 ? Number(((st.won / st.matches) * 100).toFixed(1)) : 0;
    const forRate = st.oversForDecimal > 0 ? st.runsFor / st.oversForDecimal : 0;
    const againstRate =
      st.oversAgainstDecimal > 0 ? st.runsAgainst / st.oversAgainstDecimal : 0;
    st.nrr = Number((forRate - againstRate).toFixed(3));
  }

  return result;
}

export function computeTournamentStandings(
  tournament: Tournament,
  players: Player[],
  matches: Match[],
): TournamentStanding[] {
  const playersMap = new Map(players.map((p) => [p.id, p]));
  const standings = new Map<string, TournamentStanding>();

  for (const tid of tournament.teamIds) {
    standings.set(tid, {
      teamId: tid,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      points: 0,
      runsFor: 0,
      oversForDecimal: 0,
      runsAgainst: 0,
      oversAgainstDecimal: 0,
      nrr: 0,
    });
  }

  const tMatches = matches.filter(
    (m) => m.tournamentId === tournament.id && m.status === 'completed',
  );

  for (const m of tMatches) {
    const a = standings.get(m.teamAId);
    const b = standings.get(m.teamBId);
    if (a) a.played += 1;
    if (b) b.played += 1;

    if (!m.winnerTeamId) {
      if (a) {
        a.tied += 1;
        a.points += 1;
      }
      if (b) {
        b.tied += 1;
        b.points += 1;
      }
    } else if (m.winnerTeamId === m.teamAId) {
      if (a) {
        a.won += 1;
        a.points += 2;
      }
      if (b) b.lost += 1;
    } else if (m.winnerTeamId === m.teamBId) {
      if (b) {
        b.won += 1;
        b.points += 2;
      }
      if (a) a.lost += 1;
    }

    for (const inn of m.innings) {
      const sum = computeInningsSummary(inn, playersMap);
      const effectiveOvers =
        sum.wickets >= 10 ? m.oversLimit : Math.max(0.1667, oversToDecimal(sum.legalBalls));
      const bat = standings.get(inn.battingTeamId);
      const bowl = standings.get(inn.bowlingTeamId);
      if (bat) {
        bat.runsFor += sum.totalRuns;
        bat.oversForDecimal += effectiveOvers;
      }
      if (bowl) {
        bowl.runsAgainst += sum.totalRuns;
        bowl.oversAgainstDecimal += effectiveOvers;
      }
    }
  }

  return Array.from(standings.values())
    .map((s) => {
      const forRate = s.oversForDecimal > 0 ? s.runsFor / s.oversForDecimal : 0;
      const againstRate =
        s.oversAgainstDecimal > 0 ? s.runsAgainst / s.oversAgainstDecimal : 0;
      return {
        ...s,
        nrr: Number((forRate - againstRate).toFixed(3)),
      };
    })
    .sort((a, b) => b.points - a.points || b.nrr - a.nrr || b.won - a.won);
}

export function evaluateMatchCompletion(
  match: Match,
  playersMap: Map<string, Player>,
  teamsMap: Map<string, Team>,
): {
  shouldEndInnings: boolean;
  shouldCompleteMatch: boolean;
  winnerTeamId?: string;
  resultSummary?: string;
  suggestedPotmId?: string;
} {
  const inn1 = match.innings[0];
  const inn2 = match.innings[1];
  if (!inn1) {
    return { shouldEndInnings: false, shouldCompleteMatch: false };
  }
  const s1 = computeInningsSummary(inn1, playersMap);
  const maxBalls = match.oversLimit * 6;

  if (match.currentInnings === 1) {
    const ended = s1.wickets >= 10 || s1.legalBalls >= maxBalls || inn1.isCompleted;
    return { shouldEndInnings: ended, shouldCompleteMatch: false };
  }

  if (!inn2) {
    return { shouldEndInnings: false, shouldCompleteMatch: false };
  }
  const s2 = computeInningsSummary(inn2, playersMap);
  const target = s1.totalRuns + 1;
  const chased = s2.totalRuns >= target;
  const inn2Ended = chased || s2.wickets >= 10 || s2.legalBalls >= maxBalls || inn2.isCompleted;

  if (!inn2Ended) {
    return { shouldEndInnings: false, shouldCompleteMatch: false };
  }

  const team1Name = teamsMap.get(inn1.battingTeamId)?.name ?? 'Team 1';
  const team2Name = teamsMap.get(inn2.battingTeamId)?.name ?? 'Team 2';

  let winnerTeamId: string | undefined;
  let resultSummary = 'Match Tied';
  if (s2.totalRuns >= target) {
    winnerTeamId = inn2.battingTeamId;
    const wicketsLeft = Math.max(1, 10 - s2.wickets);
    resultSummary = `${team2Name} won by ${wicketsLeft} wicket${wicketsLeft === 1 ? '' : 's'}`;
  } else if (s1.totalRuns > s2.totalRuns) {
    winnerTeamId = inn1.battingTeamId;
    const runMargin = s1.totalRuns - s2.totalRuns;
    resultSummary = `${team1Name} won by ${runMargin} run${runMargin === 1 ? '' : 's'}`;
  }

  const impact = new Map<string, number>();
  for (const s of [s1, s2]) {
    for (const b of s.battingCard) {
      impact.set(b.playerId, (impact.get(b.playerId) ?? 0) + b.runs + b.sixes * 2 + b.fours);
    }
    for (const bw of s.bowlingCard) {
      impact.set(bw.playerId, (impact.get(bw.playerId) ?? 0) + bw.wickets * 22 + bw.maidens * 5);
    }
  }
  let suggestedPotmId: string | undefined;
  let bestScore = -1;
  for (const [pid, sc] of impact.entries()) {
    if (sc > bestScore) {
      bestScore = sc;
      suggestedPotmId = pid;
    }
  }

  return {
    shouldEndInnings: false,
    shouldCompleteMatch: true,
    winnerTeamId,
    resultSummary,
    suggestedPotmId,
  };
}
