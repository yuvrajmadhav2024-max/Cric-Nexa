export type UserRole = 'admin' | 'scorer' | 'viewer';

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type PlayerRole = 'Batsman' | 'Bowler' | 'All-rounder' | 'Wicketkeeper';

export interface Player {
  id: string;
  name: string;
  jerseyNumber: number;
  teamId: string;
  role: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  photoUrl?: string;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  city: string;
  primaryColor: string;
  captainId?: string;
  viceCaptainId?: string;
  playerIds: string[];
  playingXiIds: string[];
  createdAt: string;
}

export type MatchFormat = 'T20' | 'ODI' | 'T10' | 'Custom';
export type TournamentStatus = 'upcoming' | 'ongoing' | 'completed';

export interface Tournament {
  id: string;
  name: string;
  season: string;
  format: MatchFormat;
  startDate: string;
  endDate: string;
  status: TournamentStatus;
  teamIds: string[];
  championTeamId?: string;
  description?: string;
}

export type ExtraType = 'none' | 'wide' | 'no_ball' | 'bye' | 'leg_bye';
export type WicketType =
  | 'bowled'
  | 'caught'
  | 'lbw'
  | 'run_out'
  | 'stumped'
  | 'hit_wicket';

export interface Delivery {
  id: string;
  inningsNumber: 1 | 2;
  overNumber: number;
  ballInOver: number;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  runsOffBat: number;
  extraType: ExtraType;
  extraRuns: number;
  isWicket: boolean;
  wicketType?: WicketType;
  dismissedPlayerId?: string;
  fielderId?: string;
  timestamp: string;
}

export interface InningsState {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  battingOrderIds: string[];
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  deliveries: Delivery[];
  isCompleted: boolean;
}

export type MatchStatus = 'scheduled' | 'live' | 'completed';

export interface Match {
  id: string;
  tournamentId?: string;
  title: string;
  format: MatchFormat;
  oversLimit: number;
  date: string;
  venue: string;
  teamAId: string;
  teamBId: string;
  tossWinnerId?: string;
  tossDecision?: 'bat' | 'bowl';
  status: MatchStatus;
  currentInnings: 1 | 2;
  innings: InningsState[];
  winnerTeamId?: string;
  resultSummary?: string;
  playerOfMatchId?: string;
  highlights?: string[];
}

export interface AppSettings {
  organizationName: string;
  defaultFormat: MatchFormat;
  defaultOvers: number;
  wideRuns: number;
  noBallRuns: number;
  autoRotateStrike: boolean;
}

export interface PublicAppState {
  teams: Team[];
  players: Player[];
  tournaments: Tournament[];
  matches: Match[];
  settings: AppSettings;
  authStatus: {
    hasAdmin: boolean;
    requiresEnvPasscode: boolean;
  };
}
