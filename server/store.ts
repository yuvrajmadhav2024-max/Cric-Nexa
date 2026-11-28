import fs from 'node:fs';
import path from 'node:path';
import type {
  AppSettings,
  Delivery,
  ExtraType,
  InningsState,
  Match,
  Player,
  PublicAppState,
  Team,
  Tournament,
  WicketType,
} from '../src/shared/types.ts';
import { computeInningsSummary } from '../src/shared/cricketEngine.ts';
import { hasEnvAdminPasscode, type StoredUser } from './auth.ts';

export interface DatabaseState {
  users: StoredUser[];
  teams: Team[];
  players: Player[];
  tournaments: Tournament[];
  matches: Match[];
  settings: AppSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'cricket-pro-db.json');

interface BallSpec {
  runs: number;
  extra?: ExtraType;
  extraRuns?: number;
  wicket?: WicketType;
  fielderId?: string;
}

function buildSeedDeliveries(
  inningsNumber: 1 | 2,
  batOrder: string[],
  bowlers: string[],
  fielders: string[],
  oversSpecs: BallSpec[][],
): { deliveries: Delivery[]; finalStriker: string; finalNonStriker: string; finalBowler: string } {
  const deliveries: Delivery[] = [];
  let striker = batOrder[0];
  let nonStriker = batOrder[1];
  let nextBatIdx = 2;
  let lastBowler = bowlers[0];

  oversSpecs.forEach((overBalls, overIdx) => {
    const bowler = bowlers[overIdx % bowlers.length];
    lastBowler = bowler;
    let legalBall = 0;

    for (let i = 0; i < overBalls.length; i++) {
      const spec = overBalls[i];
      const extraType: ExtraType = spec.extra ?? 'none';
      const extraRuns = spec.extraRuns ?? (extraType === 'wide' || extraType === 'no_ball' ? 1 : 0);
      const isLegal = extraType !== 'wide' && extraType !== 'no_ball';
      if (isLegal) legalBall += 1;

      const d: Delivery = {
        id: `del_${inningsNumber}_${overIdx}_${i}_${Math.random().toString(36).slice(2, 7)}`,
        inningsNumber,
        overNumber: overIdx,
        ballInOver: isLegal ? legalBall : 0,
        strikerId: striker,
        nonStrikerId: nonStriker,
        bowlerId: bowler,
        runsOffBat: spec.runs,
        extraType,
        extraRuns,
        isWicket: Boolean(spec.wicket),
        wicketType: spec.wicket,
        dismissedPlayerId: spec.wicket ? striker : undefined,
        fielderId: spec.wicket
          ? spec.fielderId ?? fielders[(overIdx + i) % fielders.length]
          : undefined,
        timestamp: new Date(Date.now() - 86400000 + overIdx * 180000 + i * 20000).toISOString(),
      };
      deliveries.push(d);

      // Rotate strike on odd runs
      let crossed = spec.runs;
      if (extraType === 'bye' || extraType === 'leg_bye') crossed += extraRuns;
      else if (extraType === 'wide' || extraType === 'no_ball') crossed += Math.max(0, extraRuns - 1);
      if (crossed % 2 === 1) {
        const tmp = striker;
        striker = nonStriker;
        nonStriker = tmp;
      }

      // Bring in next batter on wicket
      if (spec.wicket && nextBatIdx < batOrder.length) {
        striker = batOrder[nextBatIdx];
        nextBatIdx += 1;
      }
    }

    // End of over strike swap if 6 legal balls completed
    if (legalBall === 6) {
      const tmp = striker;
      striker = nonStriker;
      nonStriker = tmp;
    }
  });

  return {
    deliveries,
    finalStriker: striker,
    finalNonStriker: nonStriker,
    finalBowler: lastBowler,
  };
}

function createInitialSeed(): DatabaseState {
  const now = '2026-10-01T09:00:00.000Z';

  const teams: Team[] = [
    {
      id: 'team_emerald',
      name: 'Emerald Strikers XI',
      shortName: 'EMS',
      city: 'Bengaluru',
      primaryColor: '#10b981',
      captainId: 'pl_ems_1',
      viceCaptainId: 'pl_ems_3',
      playerIds: ['pl_ems_1', 'pl_ems_2', 'pl_ems_3', 'pl_ems_4', 'pl_ems_5', 'pl_ems_6'],
      playingXiIds: ['pl_ems_1', 'pl_ems_2', 'pl_ems_3', 'pl_ems_4', 'pl_ems_5', 'pl_ems_6'],
      createdAt: now,
    },
    {
      id: 'team_navy',
      name: 'Royal Titans Club',
      shortName: 'RTC',
      city: 'Mumbai',
      primaryColor: '#38bdf8',
      captainId: 'pl_rtc_1',
      viceCaptainId: 'pl_rtc_2',
      playerIds: ['pl_rtc_1', 'pl_rtc_2', 'pl_rtc_3', 'pl_rtc_4', 'pl_rtc_5', 'pl_rtc_6'],
      playingXiIds: ['pl_rtc_1', 'pl_rtc_2', 'pl_rtc_3', 'pl_rtc_4', 'pl_rtc_5', 'pl_rtc_6'],
      createdAt: now,
    },
    {
      id: 'team_crimson',
      name: 'Deccan Falcons',
      shortName: 'DCF',
      city: 'Hyderabad',
      primaryColor: '#f59e0b',
      captainId: 'pl_dcf_1',
      viceCaptainId: 'pl_dcf_3',
      playerIds: ['pl_dcf_1', 'pl_dcf_2', 'pl_dcf_3', 'pl_dcf_4', 'pl_dcf_5', 'pl_dcf_6'],
      playingXiIds: ['pl_dcf_1', 'pl_dcf_2', 'pl_dcf_3', 'pl_dcf_4', 'pl_dcf_5', 'pl_dcf_6'],
      createdAt: now,
    },
    {
      id: 'team_azure',
      name: 'Coastal Mavericks',
      shortName: 'CMV',
      city: 'Chennai',
      primaryColor: '#6366f1',
      captainId: 'pl_cmv_1',
      viceCaptainId: 'pl_cmv_2',
      playerIds: ['pl_cmv_1', 'pl_cmv_2', 'pl_cmv_3', 'pl_cmv_4', 'pl_cmv_5', 'pl_cmv_6'],
      playingXiIds: ['pl_cmv_1', 'pl_cmv_2', 'pl_cmv_3', 'pl_cmv_4', 'pl_cmv_5', 'pl_cmv_6'],
      createdAt: now,
    },
  ];

  const players: Player[] = [
    // Emerald Strikers XI
    { id: 'pl_ems_1', name: 'Aarav Sharma', jerseyNumber: 18, teamId: 'team_emerald', role: 'Batsman', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm offbreak', createdAt: now },
    { id: 'pl_ems_2', name: 'Ishaan Verma', jerseyNumber: 7, teamId: 'team_emerald', role: 'Wicketkeeper', battingStyle: 'Left-hand bat', bowlingStyle: 'None', photoUrl: '/src/assets/images/player_avatar_keeper_1795890200410.jpg', createdAt: now },
    { id: 'pl_ems_3', name: 'Meera Nair', jerseyNumber: 11, teamId: 'team_emerald', role: 'All-rounder', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm medium', photoUrl: '/src/assets/images/player_avatar_allrounder_1795890200179.jpg', createdAt: now },
    { id: 'pl_ems_4', name: 'Kabir Malhotra', jerseyNumber: 14, teamId: 'team_emerald', role: 'Bowler', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm fast', photoUrl: '/src/assets/images/player_avatar_bowler_1795890200075.jpg', createdAt: now },
    { id: 'pl_ems_5', name: 'Devansh Patel', jerseyNumber: 24, teamId: 'team_emerald', role: 'All-rounder', battingStyle: 'Left-hand bat', bowlingStyle: 'Slow left-arm orthodox', createdAt: now },
    { id: 'pl_ems_6', name: 'Rohan Kulkarni', jerseyNumber: 99, teamId: 'team_emerald', role: 'Bowler', battingStyle: 'Right-hand bat', bowlingStyle: 'Left-arm fast-medium', createdAt: now },

    // Royal Titans Club
    { id: 'pl_rtc_1', name: 'Vikramaditya Rao', jerseyNumber: 45, teamId: 'team_navy', role: 'Batsman', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm legbreak', createdAt: now },
    { id: 'pl_rtc_2', name: 'Samarth Iyer', jerseyNumber: 33, teamId: 'team_navy', role: 'All-rounder', battingStyle: 'Left-hand bat', bowlingStyle: 'Right-arm fast-medium', createdAt: now },
    { id: 'pl_rtc_3', name: 'Nikhil Deshmukh', jerseyNumber: 1, teamId: 'team_navy', role: 'Wicketkeeper', battingStyle: 'Right-hand bat', bowlingStyle: 'None', createdAt: now },
    { id: 'pl_rtc_4', name: 'Pranav Menon', jerseyNumber: 21, teamId: 'team_navy', role: 'Bowler', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm fast', createdAt: now },
    { id: 'pl_rtc_5', name: 'Zaid Qureshi', jerseyNumber: 88, teamId: 'team_navy', role: 'Bowler', battingStyle: 'Left-hand bat', bowlingStyle: 'Left-arm wrist spin', createdAt: now },
    { id: 'pl_rtc_6', name: 'Tushar Gokhale', jerseyNumber: 12, teamId: 'team_navy', role: 'Batsman', battingStyle: 'Right-hand bat', bowlingStyle: 'None', createdAt: now },

    // Deccan Falcons
    { id: 'pl_dcf_1', name: 'Siddharth Reddy', jerseyNumber: 9, teamId: 'team_crimson', role: 'Batsman', battingStyle: 'Left-hand bat', bowlingStyle: 'Right-arm offbreak', createdAt: now },
    { id: 'pl_dcf_2', name: 'Harshvardhan Joshi', jerseyNumber: 19, teamId: 'team_crimson', role: 'Wicketkeeper', battingStyle: 'Right-hand bat', bowlingStyle: 'None', createdAt: now },
    { id: 'pl_dcf_3', name: 'Arjun Sengupta', jerseyNumber: 55, teamId: 'team_crimson', role: 'All-rounder', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm medium', createdAt: now },
    { id: 'pl_dcf_4', name: 'Farhan Siddiqui', jerseyNumber: 63, teamId: 'team_crimson', role: 'Bowler', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm fast', createdAt: now },
    { id: 'pl_dcf_5', name: 'Karanveer Gill', jerseyNumber: 27, teamId: 'team_crimson', role: 'Batsman', battingStyle: 'Right-hand bat', bowlingStyle: 'None', createdAt: now },
    { id: 'pl_dcf_6', name: 'Yashwant Chauhan', jerseyNumber: 74, teamId: 'team_crimson', role: 'Bowler', battingStyle: 'Left-hand bat', bowlingStyle: 'Slow left-arm orthodox', createdAt: now },

    // Coastal Mavericks
    { id: 'pl_cmv_1', name: 'Karthik Subramanian', jerseyNumber: 10, teamId: 'team_azure', role: 'Batsman', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm offbreak', createdAt: now },
    { id: 'pl_cmv_2', name: 'Anirudh Krishnan', jerseyNumber: 8, teamId: 'team_azure', role: 'All-rounder', battingStyle: 'Left-hand bat', bowlingStyle: 'Left-arm medium', createdAt: now },
    { id: 'pl_cmv_3', name: 'Dinesh Balasubramanian', jerseyNumber: 5, teamId: 'team_azure', role: 'Wicketkeeper', battingStyle: 'Right-hand bat', bowlingStyle: 'None', createdAt: now },
    { id: 'pl_cmv_4', name: 'Varun Sundaram', jerseyNumber: 42, teamId: 'team_azure', role: 'Bowler', battingStyle: 'Right-hand bat', bowlingStyle: 'Right-arm fast', createdAt: now },
    { id: 'pl_cmv_5', name: 'Gautam Natarajan', jerseyNumber: 77, teamId: 'team_azure', role: 'Bowler', battingStyle: 'Left-hand bat', bowlingStyle: 'Right-arm legbreak', createdAt: now },
    { id: 'pl_cmv_6', name: 'Raghavendra Bhat', jerseyNumber: 31, teamId: 'team_azure', role: 'Batsman', battingStyle: 'Right-hand bat', bowlingStyle: 'None', createdAt: now },
  ];

  const tournaments: Tournament[] = [
    {
      id: 'tour_premier_2026',
      name: 'National Club Premier Cup',
      season: '2026 Season',
      format: 'T20',
      startDate: '2026-10-05',
      endDate: '2026-11-15',
      status: 'completed',
      teamIds: ['team_emerald', 'team_navy', 'team_crimson', 'team_azure'],
      championTeamId: 'team_emerald',
      description: 'Premier 4-club T20 league featuring double-header rounds and championship analytics.',
    },
    {
      id: 'tour_masters_2026',
      name: 'Winter Floodlight Super Series',
      season: '2026-27 Season',
      format: 'T10',
      startDate: '2026-11-20',
      endDate: '2026-12-20',
      status: 'ongoing',
      teamIds: ['team_emerald', 'team_navy', 'team_crimson', 'team_azure'],
      description: 'High-tempo 10-over floodlight series testing powerplay strike rates and death bowling.',
    },
  ];

  const emsBat = ['pl_ems_1', 'pl_ems_2', 'pl_ems_3', 'pl_ems_5', 'pl_ems_4', 'pl_ems_6'];
  const emsBowl = ['pl_ems_4', 'pl_ems_6', 'pl_ems_3', 'pl_ems_5'];
  const rtcBat = ['pl_rtc_1', 'pl_rtc_6', 'pl_rtc_2', 'pl_rtc_3', 'pl_rtc_4', 'pl_rtc_5'];
  const rtcBowl = ['pl_rtc_4', 'pl_rtc_5', 'pl_rtc_2'];
  const dcfBat = ['pl_dcf_1', 'pl_dcf_5', 'pl_dcf_3', 'pl_dcf_2', 'pl_dcf_4', 'pl_dcf_6'];
  const dcfBowl = ['pl_dcf_4', 'pl_dcf_6', 'pl_dcf_3'];
  const cmvBat = ['pl_cmv_1', 'pl_cmv_6', 'pl_cmv_2', 'pl_cmv_3', 'pl_cmv_4', 'pl_cmv_5'];
  const cmvBowl = ['pl_cmv_4', 'pl_cmv_5', 'pl_cmv_2'];

  // Match 1: EMS vs RTC (Completed T20 - 5 overs compressed club showcase)
  const m1i1 = buildSeedDeliveries(1, emsBat, rtcBowl, rtcBat, [
    [{ runs: 4 }, { runs: 1 }, { runs: 6 }, { runs: 0 }, { runs: 2 }, { runs: 4 }],
    [{ runs: 1 }, { runs: 4 }, { runs: 0, extra: 'wide', extraRuns: 1 }, { runs: 6 }, { runs: 1 }, { runs: 0, wicket: 'caught', fielderId: 'pl_rtc_3' }, { runs: 2 }],
    [{ runs: 4 }, { runs: 6 }, { runs: 1 }, { runs: 4 }, { runs: 1 }, { runs: 6 }],
    [{ runs: 2 }, { runs: 1 }, { runs: 4 }, { runs: 0, wicket: 'bowled' }, { runs: 4 }, { runs: 1 }],
    [{ runs: 6 }, { runs: 4 }, { runs: 2 }, { runs: 1 }, { runs: 6 }, { runs: 4 }],
  ]);
  const m1i2 = buildSeedDeliveries(2, rtcBat, emsBowl, emsBat, [
    [{ runs: 1 }, { runs: 4 }, { runs: 0 }, { runs: 2 }, { runs: 0, wicket: 'lbw' }, { runs: 1 }],
    [{ runs: 6 }, { runs: 4 }, { runs: 1 }, { runs: 0 }, { runs: 2 }, { runs: 1 }],
    [{ runs: 0 }, { runs: 0, wicket: 'caught', fielderId: 'pl_ems_2' }, { runs: 4 }, { runs: 1 }, { runs: 6 }, { runs: 2 }],
    [{ runs: 1 }, { runs: 4 }, { runs: 2 }, { runs: 0, wicket: 'bowled' }, { runs: 1 }, { runs: 4 }],
    [{ runs: 6 }, { runs: 2 }, { runs: 4 }, { runs: 1 }, { runs: 2 }, { runs: 1 }],
  ]);

  // Match 2: DCF vs CMV (Completed)
  const m2i1 = buildSeedDeliveries(1, dcfBat, cmvBowl, cmvBat, [
    [{ runs: 4 }, { runs: 2 }, { runs: 0 }, { runs: 4 }, { runs: 1 }, { runs: 6 }],
    [{ runs: 1 }, { runs: 0, wicket: 'caught', fielderId: 'pl_cmv_3' }, { runs: 4 }, { runs: 2 }, { runs: 1 }, { runs: 4 }],
    [{ runs: 6 }, { runs: 1 }, { runs: 4 }, { runs: 1 }, { runs: 0 }, { runs: 2 }],
    [{ runs: 1 }, { runs: 4 }, { runs: 6 }, { runs: 2 }, { runs: 0, wicket: 'run_out', fielderId: 'pl_cmv_2' }, { runs: 1 }],
    [{ runs: 4 }, { runs: 2 }, { runs: 1 }, { runs: 6 }, { runs: 1 }, { runs: 4 }],
  ]);
  const m2i2 = buildSeedDeliveries(2, cmvBat, dcfBowl, dcfBat, [
    [{ runs: 4 }, { runs: 1 }, { runs: 4 }, { runs: 2 }, { runs: 1 }, { runs: 6 }],
    [{ runs: 2 }, { runs: 4 }, { runs: 1 }, { runs: 0, wicket: 'bowled' }, { runs: 4 }, { runs: 2 }],
    [{ runs: 6 }, { runs: 4 }, { runs: 1 }, { runs: 4 }, { runs: 2 }, { runs: 1 }],
    [{ runs: 4 }, { runs: 6 }, { runs: 2 }, { runs: 1 }, { runs: 4 }, { runs: 6 }],
    [{ runs: 4 }, { runs: 2 }, { runs: 6 }],
  ]);

  // Match 3: EMS vs DCF (Completed Final)
  const m3i1 = buildSeedDeliveries(1, emsBat, dcfBowl, dcfBat, [
    [{ runs: 6 }, { runs: 4 }, { runs: 1 }, { runs: 4 }, { runs: 2 }, { runs: 6 }],
    [{ runs: 4 }, { runs: 1 }, { runs: 6 }, { runs: 4 }, { runs: 1 }, { runs: 2 }],
    [{ runs: 0, wicket: 'caught', fielderId: 'pl_dcf_2' }, { runs: 4 }, { runs: 6 }, { runs: 1 }, { runs: 4 }, { runs: 2 }],
    [{ runs: 6 }, { runs: 4 }, { runs: 2 }, { runs: 1 }, { runs: 4 }, { runs: 6 }],
    [{ runs: 4 }, { runs: 6 }, { runs: 1 }, { runs: 4 }, { runs: 6 }, { runs: 4 }],
  ]);
  const m3i2 = buildSeedDeliveries(2, dcfBat, emsBowl, emsBat, [
    [{ runs: 0 }, { runs: 0 }, { runs: 0 }, { runs: 0 }, { runs: 0 }, { runs: 0 }], // Maiden over by Kabir!
    [{ runs: 4 }, { runs: 1 }, { runs: 0, wicket: 'bowled' }, { runs: 2 }, { runs: 4 }, { runs: 1 }],
    [{ runs: 6 }, { runs: 4 }, { runs: 0, wicket: 'stumped', fielderId: 'pl_ems_2' }, { runs: 1 }, { runs: 2 }, { runs: 4 }],
    [{ runs: 1 }, { runs: 4 }, { runs: 6 }, { runs: 0, wicket: 'caught', fielderId: 'pl_ems_3' }, { runs: 2 }, { runs: 1 }],
    [{ runs: 4 }, { runs: 2 }, { runs: 1 }, { runs: 4 }, { runs: 0, wicket: 'lbw' }, { runs: 2 }],
  ]);

  // Match 4: Live T10 Match (EMS vs RTC, Innings 1 completed, Innings 2 in progress!)
  const m4i1 = buildSeedDeliveries(1, rtcBat, emsBowl, emsBat, [
    [{ runs: 4 }, { runs: 1 }, { runs: 6 }, { runs: 2 }, { runs: 0 }, { runs: 4 }],
    [{ runs: 1 }, { runs: 4 }, { runs: 0, wicket: 'caught', fielderId: 'pl_ems_2' }, { runs: 6 }, { runs: 1 }, { runs: 2 }],
    [{ runs: 4 }, { runs: 2 }, { runs: 1 }, { runs: 6 }, { runs: 4 }, { runs: 1 }],
    [{ runs: 2 }, { runs: 4 }, { runs: 1 }, { runs: 0, wicket: 'bowled' }, { runs: 6 }, { runs: 4 }],
    [{ runs: 1 }, { runs: 6 }, { runs: 4 }, { runs: 2 }, { runs: 4 }, { runs: 6 }],
  ]);
  const m4i2 = buildSeedDeliveries(2, emsBat, rtcBowl, rtcBat, [
    [{ runs: 4 }, { runs: 2 }, { runs: 6 }, { runs: 1 }, { runs: 4 }, { runs: 1 }],
    [{ runs: 1 }, { runs: 4 }, { runs: 0 }, { runs: 6 }, { runs: 2 }],
  ]);

  const playersMap = new Map(players.map((p) => [p.id, p]));

  const makeInnings = (
    inningsNumber: 1 | 2,
    battingTeamId: string,
    bowlingTeamId: string,
    battingOrderIds: string[],
    built: ReturnType<typeof buildSeedDeliveries>,
    isCompleted: boolean,
  ): InningsState => ({
    inningsNumber,
    battingTeamId,
    bowlingTeamId,
    battingOrderIds,
    strikerId: built.finalStriker,
    nonStrikerId: built.finalNonStriker,
    bowlerId: built.finalBowler,
    deliveries: built.deliveries,
    isCompleted,
  });

  const m1Innings = [
    makeInnings(1, 'team_emerald', 'team_navy', emsBat, m1i1, true),
    makeInnings(2, 'team_navy', 'team_emerald', rtcBat, m1i2, true),
  ];
  const m2Innings = [
    makeInnings(1, 'team_crimson', 'team_azure', dcfBat, m2i1, true),
    makeInnings(2, 'team_azure', 'team_crimson', cmvBat, m2i2, true),
  ];
  const m3Innings = [
    makeInnings(1, 'team_emerald', 'team_crimson', emsBat, m3i1, true),
    makeInnings(2, 'team_crimson', 'team_emerald', dcfBat, m3i2, true),
  ];
  const m4Innings = [
    makeInnings(1, 'team_navy', 'team_emerald', rtcBat, m4i1, true),
    makeInnings(2, 'team_emerald', 'team_navy', emsBat, m4i2, false),
  ];

  const m1s1 = computeInningsSummary(m1Innings[0], playersMap).totalRuns;
  const m1s2 = computeInningsSummary(m1Innings[1], playersMap).totalRuns;
  const m3s1 = computeInningsSummary(m3Innings[0], playersMap).totalRuns;
  const m3s2 = computeInningsSummary(m3Innings[1], playersMap).totalRuns;

  const matches: Match[] = [
    {
      id: 'match_1',
      tournamentId: 'tour_premier_2026',
      title: 'Emerald Strikers XI vs Royal Titans Club',
      format: 'T20',
      oversLimit: 5,
      date: '2026-10-18',
      venue: 'M. Chinnaswamy Stadium',
      teamAId: 'team_emerald',
      teamBId: 'team_navy',
      tossWinnerId: 'team_emerald',
      tossDecision: 'bat',
      status: 'completed',
      currentInnings: 2,
      innings: m1Innings,
      winnerTeamId: 'team_emerald',
      resultSummary: `Emerald Strikers XI won by ${m1s1 - m1s2} runs`,
      playerOfMatchId: 'pl_ems_1',
      highlights: [
        'Aarav Sharma powered the middle overs with clean six-hitting.',
        'Kabir Malhotra sealed the defense with two crucial breakthroughs.',
      ],
    },
    {
      id: 'match_2',
      tournamentId: 'tour_premier_2026',
      title: 'Deccan Falcons vs Coastal Mavericks',
      format: 'T20',
      oversLimit: 5,
      date: '2026-10-25',
      venue: 'Rajiv Gandhi Intl Stadium',
      teamAId: 'team_crimson',
      teamBId: 'team_azure',
      tossWinnerId: 'team_crimson',
      tossDecision: 'bat',
      status: 'completed',
      currentInnings: 2,
      innings: m2Innings,
      winnerTeamId: 'team_azure',
      resultSummary: 'Coastal Mavericks won by 9 wickets',
      playerOfMatchId: 'pl_cmv_1',
      highlights: [
        'Karthik Subramanian anchored a clinical chase inside 4.3 overs.',
      ],
    },
    {
      id: 'match_3',
      tournamentId: 'tour_premier_2026',
      title: 'Championship Final: Emerald Strikers XI vs Deccan Falcons',
      format: 'T20',
      oversLimit: 5,
      date: '2026-11-15',
      venue: 'Wankhede Stadium',
      teamAId: 'team_emerald',
      teamBId: 'team_crimson',
      tossWinnerId: 'team_emerald',
      tossDecision: 'bat',
      status: 'completed',
      currentInnings: 2,
      innings: m3Innings,
      winnerTeamId: 'team_emerald',
      resultSummary: `Emerald Strikers XI won by ${m3s1 - m3s2} runs`,
      playerOfMatchId: 'pl_ems_4',
      highlights: [
        'Kabir Malhotra bowled a rare opening maiden over in the Final.',
        'Emerald Strikers XI lifted the 2026 Premier Cup undefeated.',
      ],
    },
    {
      id: 'match_4',
      tournamentId: 'tour_masters_2026',
      title: 'Floodlight Opener: Royal Titans Club vs Emerald Strikers XI',
      format: 'T10',
      oversLimit: 5,
      date: '2026-11-28',
      venue: 'M. Chinnaswamy Stadium',
      teamAId: 'team_navy',
      teamBId: 'team_emerald',
      tossWinnerId: 'team_navy',
      tossDecision: 'bat',
      status: 'live',
      currentInnings: 2,
      innings: m4Innings,
      highlights: [
        'Live floodlight chase underway under lights.',
      ],
    },
  ];

  return {
    users: [],
    teams,
    players,
    tournaments,
    matches,
    settings: {
      organizationName: 'CRICNEXA Performance Academy',
      defaultFormat: 'T20',
      defaultOvers: 20,
      wideRuns: 1,
      noBallRuns: 1,
      autoRotateStrike: true,
    },
  };
}

let cachedDb: DatabaseState | null = null;

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): DatabaseState {
  if (cachedDb) return cachedDb;
  ensureDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseState;
      cachedDb = parsed;
      return cachedDb;
    } catch (err) {
      console.error('Failed to read database file, re-initializing:', err);
    }
  }
  const initial = createInitialSeed();
  saveDatabase(initial);
  return initial;
}

export function saveDatabase(nextState: DatabaseState): void {
  ensureDir();
  cachedDb = nextState;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(nextState, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function getPublicState(): PublicAppState {
  const db = loadDatabase();
  const hasAdmin = db.users.some((u) => u.role === 'admin' || u.role === 'super_admin');
  return {
    teams: db.teams,
    players: db.players,
    tournaments: db.tournaments,
    matches: db.matches,
    settings: db.settings,
    authStatus: {
      hasAdmin,
      requiresEnvPasscode: hasEnvAdminPasscode(),
    },
  };
}
