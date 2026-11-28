import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import {
  computeInningsSummary,
  evaluateMatchCompletion,
  isLegalDelivery,
} from './src/shared/cricketEngine.ts';
import type {
  Delivery,
  ExtraType,
  InningsState,
  KnockoutStage,
  Match,
  MatchFormat,
  Player,
  PlayerRole,
  Team,
  Tournament,
  TournamentStatus,
  UserRole,
  WicketType,
} from './src/shared/types.ts';
import {
  hasEnvAdminPasscode,
  hashPassword,
  requireAuth,
  requireRoles,
  signToken,
  verifyEnvAdminPasscode,
  verifyPassword,
  type AuthenticatedRequest,
  type StoredUser,
} from './server/auth.ts';
import { getPublicState, loadDatabase, saveDatabase } from './server/store.ts';

const VALID_ROLES: UserRole[] = [
  'super_admin',
  'team_admin',
  'scorer',
  'coach',
  'player',
  'admin',
  'viewer',
];

const app = express();
app.use(express.json({ limit: '2mb' }));

const sseClients = new Set<Response>();

function broadcastStateChange(reason: string, matchId?: string): void {
  const payload = JSON.stringify({
    reason,
    matchId: matchId ?? null,
    timestamp: Date.now(),
  });
  for (const client of sseClients) {
    try {
      client.write(`event: state_updated\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  sseClients.add(res);
  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

app.get('/api/state', (_req: Request, res: Response) => {
  res.json(getPublicState());
});

app.post('/api/auth/bootstrap', (req: Request, res: Response) => {
  if (hasEnvAdminPasscode()) {
    res.status(403).json({
      error: 'Admin passcode is configured on the server. Please use standard sign-in.',
    });
    return;
  }

  const db = loadDatabase();
  const alreadyHasAdmin = db.users.some(
    (u) => u.role === 'admin' || u.role === 'super_admin',
  );
  if (alreadyHasAdmin) {
    res.status(409).json({
      error: 'Super Admin has already been claimed. Please sign in.',
    });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (name.length < 2 || !email.includes('@') || password.length < 6) {
    res.status(400).json({
      error: 'Provide a valid name, email address, and password (minimum 6 characters).',
    });
    return;
  }

  const { salt, passwordHash } = hashPassword(password);
  const adminUser: StoredUser = {
    id: `usr_${crypto.randomBytes(6).toString('hex')}`,
    name,
    email,
    role: 'super_admin',
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  db.users.push(adminUser);
  saveDatabase(db);
  broadcastStateChange('admin_claimed');

  const token = signToken(adminUser);
  res.status(201).json({
    token,
    user: {
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      role: adminUser.role,
      createdAt: adminUser.createdAt,
    },
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!password) {
    res.status(400).json({ error: 'Password or passcode is required.' });
    return;
  }

  if (hasEnvAdminPasscode() && verifyEnvAdminPasscode(password)) {
    const adminIdentity = {
      id: 'usr_env_admin',
      name: 'Super Administrator',
      email: email || 'admin@cricnexa.local',
      role: 'super_admin' as UserRole,
      createdAt: new Date().toISOString(),
    };
    const token = signToken(adminIdentity);
    res.json({ token, user: adminIdentity });
    return;
  }

  const db = loadDatabase();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

app.get(
  '/api/admin/users',
  requireAuth,
  requireRoles(['super_admin', 'team_admin']),
  (_req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    res.json({
      users: db.users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
      })),
    });
  },
);

app.post(
  '/api/admin/users',
  requireAuth,
  requireRoles(['super_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role: UserRole = VALID_ROLES.includes(req.body?.role) ? req.body.role : 'scorer';

    if (name.length < 2 || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Valid name, email, and 6+ char password are required.' });
      return;
    }

    const db = loadDatabase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'A user with this email already exists.' });
      return;
    }

    const { salt, passwordHash } = hashPassword(password);
    const created: StoredUser = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name,
      email,
      role,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    saveDatabase(db);
    res.status(201).json({
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        createdAt: created.createdAt,
      },
    });
  },
);

app.patch(
  '/api/admin/users/:id',
  requireAuth,
  requireRoles(['super_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (VALID_ROLES.includes(req.body?.role)) {
      target.role = req.body.role;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
      target.name = req.body.name.trim();
    }
    saveDatabase(db);
    res.json({
      user: {
        id: target.id,
        name: target.name,
        email: target.email,
        role: target.role,
        createdAt: target.createdAt,
      },
    });
  },
);

app.delete(
  '/api/admin/users/:id',
  requireAuth,
  requireRoles(['super_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const idx = db.users.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (db.users[idx].id === req.authUser?.sub) {
      res.status(400).json({ error: 'You cannot delete your own active session account.' });
      return;
    }
    db.users.splice(idx, 1);
    saveDatabase(db);
    res.json({ deleted: true });
  },
);

// Players CRUD
app.post(
  '/api/players',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'coach']),
  (req: AuthenticatedRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const jerseyNumber = Number(req.body?.jerseyNumber);
    const age = req.body?.age !== undefined && req.body?.age !== '' ? Number(req.body.age) : undefined;
    const teamId = typeof req.body?.teamId === 'string' ? req.body.teamId.trim() : '';
    const role: PlayerRole = ['Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'].includes(
      req.body?.role,
    )
      ? req.body.role
      : 'All-rounder';
    const battingStyle =
      typeof req.body?.battingStyle === 'string' && req.body.battingStyle.trim()
        ? req.body.battingStyle.trim()
        : 'Right-hand bat';
    const bowlingStyle =
      typeof req.body?.bowlingStyle === 'string' && req.body.bowlingStyle.trim()
        ? req.body.bowlingStyle.trim()
        : 'Right-arm medium';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : undefined;

    if (!name || !Number.isFinite(jerseyNumber) || jerseyNumber < 0 || jerseyNumber > 999 || !teamId) {
      res.status(400).json({ error: 'Valid player name, jersey number, and team are required.' });
      return;
    }

    const db = loadDatabase();
    const team = db.teams.find((t) => t.id === teamId);
    if (!team) {
      res.status(404).json({ error: 'Selected team does not exist.' });
      return;
    }

    const player: Player = {
      id: `pl_${crypto.randomBytes(5).toString('hex')}`,
      name,
      jerseyNumber: Math.trunc(jerseyNumber),
      age: age !== undefined && Number.isFinite(age) ? Math.trunc(age) : undefined,
      teamId,
      role,
      battingStyle,
      bowlingStyle,
      description,
      createdAt: new Date().toISOString(),
    };

    db.players.push(player);
    if (!team.playerIds.includes(player.id)) team.playerIds.push(player.id);
    if (team.playingXiIds.length < 11 && !team.playingXiIds.includes(player.id)) {
      team.playingXiIds.push(player.id);
    }
    saveDatabase(db);
    broadcastStateChange('player_created');
    res.status(201).json({ player });
  },
);

app.patch(
  '/api/players/:id',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'coach']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const player = db.players.find((p) => p.id === req.params.id);
    if (!player) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }

    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      player.name = req.body.name.trim();
    }
    if (req.body?.jerseyNumber !== undefined) {
      const num = Number(req.body.jerseyNumber);
      if (Number.isFinite(num) && num >= 0 && num <= 999) player.jerseyNumber = Math.trunc(num);
    }
    if (req.body?.age !== undefined) {
      const a = Number(req.body.age);
      player.age = Number.isFinite(a) && a > 5 && a < 80 ? Math.trunc(a) : undefined;
    }
    if (['Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'].includes(req.body?.role)) {
      player.role = req.body.role;
    }
    if (typeof req.body?.battingStyle === 'string') player.battingStyle = req.body.battingStyle.trim();
    if (typeof req.body?.bowlingStyle === 'string') player.bowlingStyle = req.body.bowlingStyle.trim();
    if (typeof req.body?.description === 'string') player.description = req.body.description.trim();

    if (typeof req.body?.teamId === 'string' && req.body.teamId !== player.teamId) {
      const oldTeam = db.teams.find((t) => t.id === player.teamId);
      const newTeam = db.teams.find((t) => t.id === req.body.teamId);
      if (newTeam) {
        if (oldTeam) {
          oldTeam.playerIds = oldTeam.playerIds.filter((id) => id !== player.id);
          oldTeam.playingXiIds = oldTeam.playingXiIds.filter((id) => id !== player.id);
        }
        if (!newTeam.playerIds.includes(player.id)) newTeam.playerIds.push(player.id);
        player.teamId = newTeam.id;
      }
    }

    saveDatabase(db);
    broadcastStateChange('player_updated');
    res.json({ player });
  },
);

app.delete(
  '/api/players/:id',
  requireAuth,
  requireRoles(['super_admin', 'team_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const idx = db.players.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }
    const [removed] = db.players.splice(idx, 1);
    for (const t of db.teams) {
      t.playerIds = t.playerIds.filter((id) => id !== removed.id);
      t.playingXiIds = t.playingXiIds.filter((id) => id !== removed.id);
      if (t.captainId === removed.id) t.captainId = undefined;
      if (t.viceCaptainId === removed.id) t.viceCaptainId = undefined;
    }
    saveDatabase(db);
    broadcastStateChange('player_deleted');
    res.json({ deleted: true });
  },
);

// Teams CRUD
app.post(
  '/api/teams',
  requireAuth,
  requireRoles(['super_admin', 'team_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const shortName = typeof req.body?.shortName === 'string' ? req.body.shortName.trim().toUpperCase().slice(0, 5) : '';
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
    const primaryColor = typeof req.body?.primaryColor === 'string' ? req.body.primaryColor.trim() : '#10b981';

    if (!name || !shortName) {
      res.status(400).json({ error: 'Team name and short code are required.' });
      return;
    }

    const db = loadDatabase();
    const team: Team = {
      id: `team_${crypto.randomBytes(5).toString('hex')}`,
      name,
      shortName,
      city: city || 'Home Ground',
      primaryColor,
      playerIds: [],
      playingXiIds: [],
      createdAt: new Date().toISOString(),
    };
    db.teams.push(team);
    saveDatabase(db);
    broadcastStateChange('team_created');
    res.status(201).json({ team });
  },
);

app.patch(
  '/api/teams/:id',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'coach']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const team = db.teams.find((t) => t.id === req.params.id);
    if (!team) {
      res.status(404).json({ error: 'Team not found.' });
      return;
    }

    if (typeof req.body?.name === 'string' && req.body.name.trim()) team.name = req.body.name.trim();
    if (typeof req.body?.shortName === 'string' && req.body.shortName.trim()) {
      team.shortName = req.body.shortName.trim().toUpperCase().slice(0, 5);
    }
    if (typeof req.body?.city === 'string') team.city = req.body.city.trim();
    if (typeof req.body?.primaryColor === 'string') team.primaryColor = req.body.primaryColor.trim();
    if (req.body?.captainId !== undefined) team.captainId = req.body.captainId || undefined;
    if (req.body?.viceCaptainId !== undefined) team.viceCaptainId = req.body.viceCaptainId || undefined;
    if (Array.isArray(req.body?.playerIds)) team.playerIds = req.body.playerIds;
    if (Array.isArray(req.body?.playingXiIds)) team.playingXiIds = req.body.playingXiIds.slice(0, 11);

    saveDatabase(db);
    broadcastStateChange('team_updated');
    res.json({ team });
  },
);

app.delete(
  '/api/teams/:id',
  requireAuth,
  requireRoles(['super_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const idx = db.teams.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Team not found.' });
      return;
    }
    const [removed] = db.teams.splice(idx, 1);
    for (const tour of db.tournaments) {
      tour.teamIds = tour.teamIds.filter((id) => id !== removed.id);
      if (tour.championTeamId === removed.id) tour.championTeamId = undefined;
    }
    saveDatabase(db);
    broadcastStateChange('team_deleted');
    res.json({ deleted: true });
  },
);

// Tournaments CRUD & Fixtures Generator
app.post(
  '/api/tournaments',
  requireAuth,
  requireRoles(['super_admin', 'team_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const season = typeof req.body?.season === 'string' ? req.body.season.trim() : '2026 Season';
    const format: MatchFormat = ['T20', 'ODI', 'T10', 'Custom'].includes(req.body?.format)
      ? req.body.format
      : 'T20';
    const startDate = typeof req.body?.startDate === 'string' ? req.body.startDate : new Date().toISOString().slice(0, 10);
    const endDate = typeof req.body?.endDate === 'string' ? req.body.endDate : startDate;
    const status: TournamentStatus = ['upcoming', 'ongoing', 'completed'].includes(req.body?.status)
      ? req.body.status
      : 'ongoing';
    const teamIds: string[] = Array.isArray(req.body?.teamIds) ? req.body.teamIds : [];
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

    if (!name) {
      res.status(400).json({ error: 'Tournament name is required.' });
      return;
    }

    const db = loadDatabase();
    const tournament: Tournament = {
      id: `tour_${crypto.randomBytes(5).toString('hex')}`,
      name,
      season,
      format,
      startDate,
      endDate,
      status,
      teamIds,
      description,
    };
    db.tournaments.push(tournament);
    saveDatabase(db);
    broadcastStateChange('tournament_created');
    res.status(201).json({ tournament });
  },
);

app.post(
  '/api/tournaments/:id/fixtures',
  requireAuth,
  requireRoles(['super_admin', 'team_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const tour = db.tournaments.find((t) => t.id === req.params.id);
    if (!tour) {
      res.status(404).json({ error: 'Tournament not found.' });
      return;
    }
    if (tour.teamIds.length < 2) {
      res.status(400).json({ error: 'At least 2 teams are required to generate fixtures.' });
      return;
    }

    const teamsMap = new Map(db.teams.map((t) => [t.id, t]));
    const existingPairs = new Set(
      db.matches
        .filter((m) => m.tournamentId === tour.id)
        .map((m) => [m.teamAId, m.teamBId].sort().join(':')),
    );

    const created: Match[] = [];
    const overs = tour.format === 'T10' ? 10 : tour.format === 'ODI' ? 50 : 20;
    let dayOffset = 1;

    for (let i = 0; i < tour.teamIds.length; i++) {
      for (let j = i + 1; j < tour.teamIds.length; j++) {
        const aId = tour.teamIds[i];
        const bId = tour.teamIds[j];
        const key = [aId, bId].sort().join(':');
        if (existingPairs.has(key)) continue;

        const aName = teamsMap.get(aId)?.name ?? 'Team A';
        const bName = teamsMap.get(bId)?.name ?? 'Team B';
        const dt = new Date(Date.now() + dayOffset * 86400000).toISOString().slice(0, 10);
        dayOffset += 2;

        const match: Match = {
          id: `match_${crypto.randomBytes(5).toString('hex')}`,
          tournamentId: tour.id,
          stage: 'group',
          title: `${aName} vs ${bName}`,
          format: tour.format,
          oversLimit: overs,
          date: dt,
          venue: teamsMap.get(aId)?.city ? `${teamsMap.get(aId)?.city} Ground` : 'Main Stadium',
          teamAId: aId,
          teamBId: bId,
          status: 'scheduled',
          currentInnings: 1,
          innings: [],
          highlights: [],
        };
        db.matches.push(match);
        created.push(match);
      }
    }

    saveDatabase(db);
    broadcastStateChange('fixtures_generated');
    res.status(201).json({ createdCount: created.length, matches: created });
  },
);

app.patch(
  '/api/tournaments/:id',
  requireAuth,
  requireRoles(['super_admin', 'team_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const tour = db.tournaments.find((t) => t.id === req.params.id);
    if (!tour) {
      res.status(404).json({ error: 'Tournament not found.' });
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) tour.name = req.body.name.trim();
    if (typeof req.body?.season === 'string') tour.season = req.body.season.trim();
    if (['upcoming', 'ongoing', 'completed'].includes(req.body?.status)) tour.status = req.body.status;
    if (Array.isArray(req.body?.teamIds)) tour.teamIds = req.body.teamIds;
    if (req.body?.championTeamId !== undefined) tour.championTeamId = req.body.championTeamId || undefined;
    if (typeof req.body?.description === 'string') tour.description = req.body.description.trim();

    saveDatabase(db);
    broadcastStateChange('tournament_updated');
    res.json({ tournament: tour });
  },
);

app.delete(
  '/api/tournaments/:id',
  requireAuth,
  requireRoles(['super_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const idx = db.tournaments.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Tournament not found.' });
      return;
    }
    db.tournaments.splice(idx, 1);
    saveDatabase(db);
    broadcastStateChange('tournament_deleted');
    res.json({ deleted: true });
  },
);

// Matches & Live Scoring
app.post(
  '/api/matches',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'scorer']),
  (req: AuthenticatedRequest, res: Response) => {
    const teamAId = typeof req.body?.teamAId === 'string' ? req.body.teamAId : '';
    const teamBId = typeof req.body?.teamBId === 'string' ? req.body.teamBId : '';
    const oversLimit = Math.max(1, Math.min(50, Number(req.body?.oversLimit) || 20));
    const format: MatchFormat = ['T20', 'ODI', 'T10', 'Custom'].includes(req.body?.format)
      ? req.body.format
      : 'T20';
    const stage: KnockoutStage = ['group', 'semi_final', 'final'].includes(req.body?.stage)
      ? req.body.stage
      : 'group';
    const venue = typeof req.body?.venue === 'string' && req.body.venue.trim() ? req.body.venue.trim() : 'Central Cricket Ground';
    const date = typeof req.body?.date === 'string' ? req.body.date : new Date().toISOString().slice(0, 10);
    const tournamentId = typeof req.body?.tournamentId === 'string' && req.body.tournamentId ? req.body.tournamentId : undefined;
    const tossWinnerId = typeof req.body?.tossWinnerId === 'string' ? req.body.tossWinnerId : teamAId;
    const tossDecision = req.body?.tossDecision === 'bowl' ? 'bowl' : 'bat';
    const startImmediately = Boolean(req.body?.startImmediately ?? true);

    if (!teamAId || !teamBId || teamAId === teamBId) {
      res.status(400).json({ error: 'Select two distinct teams for the match.' });
      return;
    }

    const db = loadDatabase();
    const teamA = db.teams.find((t) => t.id === teamAId);
    const teamB = db.teams.find((t) => t.id === teamBId);
    if (!teamA || !teamB) {
      res.status(404).json({ error: 'Selected teams not found.' });
      return;
    }

    const battingFirstId =
      (tossWinnerId === teamAId && tossDecision === 'bat') ||
      (tossWinnerId === teamBId && tossDecision === 'bowl')
        ? teamAId
        : teamBId;
    const bowlingFirstId = battingFirstId === teamAId ? teamBId : teamAId;

    const batTeam = battingFirstId === teamAId ? teamA : teamB;
    const bowlTeam = bowlingFirstId === teamAId ? teamA : teamB;

    const batRoster = batTeam.playingXiIds.length >= 2 ? batTeam.playingXiIds : batTeam.playerIds;
    const bowlRoster = bowlTeam.playingXiIds.length >= 1 ? bowlTeam.playingXiIds : bowlTeam.playerIds;

    if (batRoster.length < 2 || bowlRoster.length < 1) {
      res.status(400).json({
        error: 'Both teams need players in their squad (at least 2 batters and 1 bowler) before scoring.',
      });
      return;
    }

    const inn1: InningsState = {
      inningsNumber: 1,
      battingTeamId: battingFirstId,
      bowlingTeamId: bowlingFirstId,
      battingOrderIds: [...batRoster],
      strikerId: typeof req.body?.strikerId === 'string' && req.body.strikerId ? req.body.strikerId : batRoster[0],
      nonStrikerId: typeof req.body?.nonStrikerId === 'string' && req.body.nonStrikerId ? req.body.nonStrikerId : batRoster[1],
      bowlerId: typeof req.body?.bowlerId === 'string' && req.body.bowlerId ? req.body.bowlerId : bowlRoster[bowlRoster.length - 1],
      deliveries: [],
      isCompleted: false,
    };

    const match: Match = {
      id: `match_${crypto.randomBytes(5).toString('hex')}`,
      tournamentId,
      stage,
      title: typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim() : `${teamA.name} vs ${teamB.name}`,
      format,
      oversLimit,
      date,
      venue,
      teamAId,
      teamBId,
      tossWinnerId,
      tossDecision,
      status: startImmediately ? 'live' : 'scheduled',
      currentInnings: 1,
      innings: startImmediately ? [inn1] : [],
      highlights: [],
    };

    db.matches.unshift(match);
    saveDatabase(db);
    broadcastStateChange('match_created', match.id);
    res.status(201).json({ match });
  },
);

app.patch(
  '/api/matches/:id',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'scorer']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const match = db.matches.find((m) => m.id === req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim()) match.title = req.body.title.trim();
    if (typeof req.body?.venue === 'string' && req.body.venue.trim()) match.venue = req.body.venue.trim();
    if (typeof req.body?.date === 'string') match.date = req.body.date;
    if (['group', 'semi_final', 'final'].includes(req.body?.stage)) match.stage = req.body.stage;
    if (req.body?.playerOfMatchId !== undefined) match.playerOfMatchId = req.body.playerOfMatchId || undefined;
    if (typeof req.body?.resultSummary === 'string') match.resultSummary = req.body.resultSummary.trim();
    if (req.body?.winnerTeamId !== undefined) match.winnerTeamId = req.body.winnerTeamId || undefined;
    if (['scheduled', 'live', 'completed'].includes(req.body?.status)) match.status = req.body.status;
    if (Array.isArray(req.body?.highlights)) match.highlights = req.body.highlights;

    if (match.status === 'live' && match.innings.length === 0) {
      const teamA = db.teams.find((t) => t.id === match.teamAId);
      const teamB = db.teams.find((t) => t.id === match.teamBId);
      if (teamA && teamB) {
        const batFirst = match.tossDecision === 'bowl' && match.tossWinnerId === teamA.id ? teamB : teamA;
        const bowlFirst = batFirst.id === teamA.id ? teamB : teamA;
        const batRoster = batFirst.playingXiIds.length >= 2 ? batFirst.playingXiIds : batFirst.playerIds;
        const bowlRoster = bowlFirst.playingXiIds.length >= 1 ? bowlFirst.playingXiIds : bowlFirst.playerIds;
        match.innings.push({
          inningsNumber: 1,
          battingTeamId: batFirst.id,
          bowlingTeamId: bowlFirst.id,
          battingOrderIds: [...batRoster],
          strikerId: batRoster[0] ?? '',
          nonStrikerId: batRoster[1] ?? '',
          bowlerId: bowlRoster[bowlRoster.length - 1] ?? '',
          deliveries: [],
          isCompleted: false,
        });
      }
    }

    saveDatabase(db);
    broadcastStateChange('match_updated', match.id);
    res.json({ match });
  },
);

app.delete(
  '/api/matches/:id',
  requireAuth,
  requireRoles(['super_admin', 'team_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const idx = db.matches.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }
    db.matches.splice(idx, 1);
    saveDatabase(db);
    broadcastStateChange('match_deleted', req.params.id);
    res.json({ deleted: true });
  },
);

// Record ball-by-ball delivery (with idempotency key for offline sync deduplication)
app.post(
  '/api/matches/:id/deliveries',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'scorer']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const match = db.matches.find((m) => m.id === req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }

    const clientMutationId =
      typeof req.body?.clientMutationId === 'string' && req.body.clientMutationId.trim()
        ? req.body.clientMutationId.trim()
        : undefined;

    if (clientMutationId) {
      for (const existingInn of match.innings) {
        const duplicate = existingInn.deliveries.find(
          (d) => d.clientMutationId === clientMutationId,
        );
        if (duplicate) {
          res.status(200).json({ match, delivery: duplicate, deduplicated: true });
          return;
        }
      }
    }

    if (match.status === 'completed') {
      res.status(400).json({ error: 'Match is already completed.' });
      return;
    }

    const inn = match.innings.find((i) => i.inningsNumber === match.currentInnings);
    if (!inn || inn.isCompleted) {
      res.status(400).json({ error: 'Current innings is completed. Start the next innings first.' });
      return;
    }

    if (!inn.strikerId || !inn.nonStrikerId || !inn.bowlerId) {
      res.status(400).json({ error: 'Select striker, non-striker, and current bowler before scoring.' });
      return;
    }

    const runsOffBat = Math.max(0, Math.min(6, Math.trunc(Number(req.body?.runsOffBat) || 0)));
    const extraType: ExtraType = ['none', 'wide', 'no_ball', 'bye', 'leg_bye'].includes(
      req.body?.extraType,
    )
      ? req.body.extraType
      : 'none';
    const extraRuns = Math.max(0, Math.min(12, Math.trunc(Number(req.body?.extraRuns) || 0)));
    const isWicket = Boolean(req.body?.isWicket);
    const wicketType: WicketType | undefined = isWicket &&
      ['bowled', 'caught', 'lbw', 'run_out', 'stumped', 'hit_wicket'].includes(req.body?.wicketType)
      ? req.body.wicketType
      : undefined;
    const dismissedPlayerId = isWicket
      ? typeof req.body?.dismissedPlayerId === 'string' && req.body.dismissedPlayerId
        ? req.body.dismissedPlayerId
        : inn.strikerId
      : undefined;
    const fielderId = isWicket && typeof req.body?.fielderId === 'string' && req.body.fielderId
      ? req.body.fielderId
      : undefined;
    const commentary =
      typeof req.body?.commentary === 'string' && req.body.commentary.trim()
        ? req.body.commentary.trim()
        : undefined;

    const playersMap = new Map(db.players.map((p) => [p.id, p]));
    const teamsMap = new Map(db.teams.map((t) => [t.id, t]));
    const prevSummary = computeInningsSummary(inn, playersMap);

    const overNumber = Math.floor(prevSummary.legalBalls / 6);
    const ballInOver = (prevSummary.legalBalls % 6) + 1;

    const delivery: Delivery = {
      id: `del_${crypto.randomBytes(5).toString('hex')}`,
      clientMutationId,
      inningsNumber: inn.inningsNumber,
      overNumber,
      ballInOver: extraType === 'wide' || extraType === 'no_ball' ? 0 : ballInOver,
      strikerId: inn.strikerId,
      nonStrikerId: inn.nonStrikerId,
      bowlerId: inn.bowlerId,
      runsOffBat,
      extraType,
      extraRuns,
      isWicket,
      wicketType,
      dismissedPlayerId,
      fielderId,
      commentary,
      timestamp: new Date().toISOString(),
    };

    inn.deliveries.push(delivery);

    let nextStriker = inn.strikerId;
    let nextNonStriker = inn.nonStrikerId;

    if (db.settings.autoRotateStrike) {
      let crossed = runsOffBat;
      if (extraType === 'bye' || extraType === 'leg_bye') crossed += extraRuns;
      else if (extraType === 'wide' || extraType === 'no_ball') crossed += Math.max(0, extraRuns - 1);
      if (crossed % 2 === 1) {
        const tmp = nextStriker;
        nextStriker = nextNonStriker;
        nextNonStriker = tmp;
      }
    }

    if (isWicket) {
      const nextBatterId = typeof req.body?.nextBatterId === 'string' ? req.body.nextBatterId : '';
      if (dismissedPlayerId === nextStriker) {
        nextStriker = nextBatterId;
      } else if (dismissedPlayerId === nextNonStriker) {
        nextNonStriker = nextBatterId;
      }
    }

    const newLegalBalls = prevSummary.legalBalls + (isLegalDelivery(delivery) ? 1 : 0);
    if (isLegalDelivery(delivery) && newLegalBalls % 6 === 0 && db.settings.autoRotateStrike) {
      const tmp = nextStriker;
      nextStriker = nextNonStriker;
      nextNonStriker = tmp;
    }

    inn.strikerId = nextStriker;
    inn.nonStrikerId = nextNonStriker;

    const evalResult = evaluateMatchCompletion(match, playersMap, teamsMap);
    if (evalResult.shouldEndInnings && match.currentInnings === 1) {
      inn.isCompleted = true;
    }
    if (evalResult.shouldCompleteMatch) {
      inn.isCompleted = true;
      match.status = 'completed';
      match.winnerTeamId = evalResult.winnerTeamId;
      match.resultSummary = evalResult.resultSummary;
      if (!match.playerOfMatchId) match.playerOfMatchId = evalResult.suggestedPotmId;
    }

    saveDatabase(db);
    broadcastStateChange('ball_scored', match.id);
    res.status(201).json({ match, delivery });
  },
);

// Edit delivery in scoring history
app.patch(
  '/api/matches/:id/deliveries/:deliveryId',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'scorer']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const match = db.matches.find((m) => m.id === req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }

    let targetDelivery: Delivery | undefined;
    for (const inn of match.innings) {
      targetDelivery = inn.deliveries.find((d) => d.id === req.params.deliveryId);
      if (targetDelivery) break;
    }

    if (!targetDelivery) {
      res.status(404).json({ error: 'Delivery record not found.' });
      return;
    }

    if (req.body?.runsOffBat !== undefined) {
      targetDelivery.runsOffBat = Math.max(0, Math.min(6, Math.trunc(Number(req.body.runsOffBat) || 0)));
    }
    if (['none', 'wide', 'no_ball', 'bye', 'leg_bye'].includes(req.body?.extraType)) {
      targetDelivery.extraType = req.body.extraType;
    }
    if (req.body?.extraRuns !== undefined) {
      targetDelivery.extraRuns = Math.max(0, Math.min(12, Math.trunc(Number(req.body.extraRuns) || 0)));
    }
    if (typeof req.body?.commentary === 'string') {
      targetDelivery.commentary = req.body.commentary.trim();
    }

    saveDatabase(db);
    broadcastStateChange('delivery_edited', match.id);
    res.json({ match, delivery: targetDelivery });
  },
);

app.post(
  '/api/matches/:id/undo',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'scorer']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const match = db.matches.find((m) => m.id === req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }

    const inn = match.innings.find((i) => i.inningsNumber === match.currentInnings);
    if (!inn || inn.deliveries.length === 0) {
      res.status(400).json({ error: 'No deliveries to undo in the current innings.' });
      return;
    }

    const popped = inn.deliveries.pop()!;
    inn.isCompleted = false;
    match.status = 'live';
    match.winnerTeamId = undefined;
    match.resultSummary = undefined;

    inn.strikerId = popped.strikerId;
    inn.nonStrikerId = popped.nonStrikerId;
    inn.bowlerId = popped.bowlerId;

    saveDatabase(db);
    broadcastStateChange('ball_undone', match.id);
    res.json({ match });
  },
);

app.post(
  '/api/matches/:id/crease',
  requireAuth,
  requireRoles(['super_admin', 'team_admin', 'scorer']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    const match = db.matches.find((m) => m.id === req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }

    const action = req.body?.action;
    const inn = match.innings.find((i) => i.inningsNumber === match.currentInnings);

    if (action === 'start_second_innings') {
      const inn1 = match.innings[0];
      if (!inn1) {
        res.status(400).json({ error: 'First innings has not started.' });
        return;
      }
      inn1.isCompleted = true;
      if (match.innings.length < 2) {
        const teamBat = db.teams.find((t) => t.id === inn1.bowlingTeamId);
        const teamBowl = db.teams.find((t) => t.id === inn1.battingTeamId);
        const batRoster = teamBat
          ? teamBat.playingXiIds.length >= 2
            ? teamBat.playingXiIds
            : teamBat.playerIds
          : [];
        const bowlRoster = teamBowl
          ? teamBowl.playingXiIds.length >= 1
            ? teamBowl.playingXiIds
            : teamBowl.playerIds
          : [];

        match.innings.push({
          inningsNumber: 2,
          battingTeamId: inn1.bowlingTeamId,
          bowlingTeamId: inn1.battingTeamId,
          battingOrderIds: [...batRoster],
          strikerId: typeof req.body?.strikerId === 'string' && req.body.strikerId ? req.body.strikerId : batRoster[0] ?? '',
          nonStrikerId: typeof req.body?.nonStrikerId === 'string' && req.body.nonStrikerId ? req.body.nonStrikerId : batRoster[1] ?? '',
          bowlerId: typeof req.body?.bowlerId === 'string' && req.body.bowlerId ? req.body.bowlerId : bowlRoster[bowlRoster.length - 1] ?? '',
          deliveries: [],
          isCompleted: false,
        });
      }
      match.currentInnings = 2;
      match.status = 'live';
    } else if (inn) {
      if (action === 'swap_strike') {
        const tmp = inn.strikerId;
        inn.strikerId = inn.nonStrikerId;
        inn.nonStrikerId = tmp;
      } else if (action === 'end_innings') {
        inn.isCompleted = true;
        if (match.currentInnings === 2) {
          const playersMap = new Map(db.players.map((p) => [p.id, p]));
          const teamsMap = new Map(db.teams.map((t) => [t.id, t]));
          const evalRes = evaluateMatchCompletion(match, playersMap, teamsMap);
          match.status = 'completed';
          match.winnerTeamId = evalRes.winnerTeamId;
          match.resultSummary = evalRes.resultSummary;
          if (!match.playerOfMatchId) match.playerOfMatchId = evalRes.suggestedPotmId;
        }
      } else {
        if (typeof req.body?.strikerId === 'string') inn.strikerId = req.body.strikerId;
        if (typeof req.body?.nonStrikerId === 'string') inn.nonStrikerId = req.body.nonStrikerId;
        if (typeof req.body?.bowlerId === 'string') inn.bowlerId = req.body.bowlerId;
      }
    }

    saveDatabase(db);
    broadcastStateChange('crease_updated', match.id);
    res.json({ match });
  },
);

app.patch(
  '/api/settings',
  requireAuth,
  requireRoles(['super_admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const db = loadDatabase();
    if (typeof req.body?.organizationName === 'string' && req.body.organizationName.trim()) {
      db.settings.organizationName = req.body.organizationName.trim();
    }
    if (['T20', 'ODI', 'T10', 'Custom'].includes(req.body?.defaultFormat)) {
      db.settings.defaultFormat = req.body.defaultFormat;
    }
    if (req.body?.defaultOvers !== undefined) {
      const ov = Number(req.body.defaultOvers);
      if (Number.isFinite(ov) && ov >= 1 && ov <= 50) db.settings.defaultOvers = Math.trunc(ov);
    }
    if (req.body?.wideRuns !== undefined) {
      const wr = Number(req.body.wideRuns);
      if (Number.isFinite(wr) && wr >= 1 && wr <= 2) db.settings.wideRuns = Math.trunc(wr);
    }
    if (req.body?.noBallRuns !== undefined) {
      const nr = Number(req.body.noBallRuns);
      if (Number.isFinite(nr) && nr >= 1 && nr <= 2) db.settings.noBallRuns = Math.trunc(nr);
    }
    if (typeof req.body?.autoRotateStrike === 'boolean') {
      db.settings.autoRotateStrike = req.body.autoRotateStrike;
    }

    saveDatabase(db);
    broadcastStateChange('settings_updated');
    res.json({ settings: db.settings });
  },
);

async function startServer(): Promise<void> {
  loadDatabase();

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CRICNEXA server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CRICNEXA server:', err);
  process.exit(1);
});
