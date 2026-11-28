import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Match, Player, Team, Tournament } from '../shared/types.ts';
import {
  computeAllPlayerCareers,
  computeInningsSummary,
  computeTeamStats,
} from '../shared/cricketEngine.ts';

function escapeXml(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface SheetSpec {
  name: string;
  headers: string[];
  rows: (string | number)[][];
}

function downloadExcelWorkbook(filename: string, sheets: SheetSpec[]): void {
  const worksheetsXml = sheets
    .map((sheet) => {
      const safeName = escapeXml(sheet.name.slice(0, 31));
      const headerRow = `<Row>${sheet.headers
        .map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
        .join('')}</Row>`;
      const dataRows = sheet.rows
        .map(
          (row) =>
            `<Row>${row
              .map((cell) => {
                const isNum = typeof cell === 'number' && Number.isFinite(cell);
                return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escapeXml(cell)}</Data></Cell>`;
              })
              .join('')}</Row>`,
        )
        .join('');
      return `<Worksheet ss:Name="${safeName}"><Table>${headerRow}${dataRows}</Table></Worksheet>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 ${worksheetsXml}
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportMatchScorecardPdf(
  match: Match,
  players: Player[],
  teams: Team[],
): void {
  const playersMap = new Map(players.map((p) => [p.id, p]));
  const teamsMap = new Map(teams.map((t) => [t.id, t]));
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text('CRICKET PRO – Match Scorecard', 14, 16);
  doc.setFontSize(10);
  doc.text(`${match.title} | ${match.format} (${match.oversLimit} Overs)`, 14, 23);
  doc.text(`${match.date} | ${match.venue}`, 14, 29);
  if (match.resultSummary) {
    doc.setFontSize(11);
    doc.text(`Result: ${match.resultSummary}`, 14, 36);
  }

  let cursorY = 44;

  for (const inn of match.innings) {
    const sum = computeInningsSummary(inn, playersMap);
    const batTeam = teamsMap.get(inn.battingTeamId)?.name ?? 'Batting Team';

    if (cursorY > 235) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setFontSize(12);
    doc.text(
      `Innings ${inn.inningsNumber}: ${batTeam} — ${sum.totalRuns}/${sum.wickets} (${sum.oversText} Ov, RR ${sum.runRate})`,
      14,
      cursorY,
    );

    autoTable(doc, {
      startY: cursorY + 4,
      head: [['Batter', 'Dismissal', 'R', 'B', '4s', '6s', 'SR']],
      body: sum.battingCard.map((b) => [
        playersMap.get(b.playerId)?.name ?? b.playerId,
        b.dismissalText,
        String(b.runs),
        String(b.balls),
        String(b.fours),
        String(b.sixes),
        b.strikeRate.toFixed(1),
      ]),
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [16, 185, 129] },
    });

    const afterBatY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    autoTable(doc, {
      startY: afterBatY,
      head: [['Bowler', 'O', 'M', 'R', 'W', 'Econ']],
      body: sum.bowlingCard.map((bw) => [
        playersMap.get(bw.playerId)?.name ?? bw.playerId,
        bw.overs,
        String(bw.maidens),
        String(bw.runsConceded),
        String(bw.wickets),
        bw.economy.toFixed(2),
      ]),
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [15, 23, 42] },
    });

    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  }

  doc.save(`${match.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_scorecard.pdf`);
}

export function exportMatchScorecardExcel(
  match: Match,
  players: Player[],
  teams: Team[],
): void {
  const playersMap = new Map(players.map((p) => [p.id, p]));
  const teamsMap = new Map(teams.map((t) => [t.id, t]));

  const sheets: SheetSpec[] = [
    {
      name: 'Match Info',
      headers: ['Field', 'Value'],
      rows: [
        ['Match', match.title],
        ['Format', `${match.format} (${match.oversLimit} overs)`],
        ['Date', match.date],
        ['Venue', match.venue],
        ['Status', match.status],
        ['Result', match.resultSummary ?? 'In Progress'],
      ],
    },
  ];

  for (const inn of match.innings) {
    const sum = computeInningsSummary(inn, playersMap);
    const batTeam = teamsMap.get(inn.battingTeamId)?.shortName ?? `Inn${inn.inningsNumber}`;
    sheets.push({
      name: `${batTeam}_Bat`,
      headers: ['Batter', 'Dismissal', 'Runs', 'Balls', 'Fours', 'Sixes', 'SR'],
      rows: sum.battingCard.map((b) => [
        playersMap.get(b.playerId)?.name ?? b.playerId,
        b.dismissalText,
        b.runs,
        b.balls,
        b.fours,
        b.sixes,
        b.strikeRate,
      ]),
    });
    sheets.push({
      name: `${batTeam}_Bowl`,
      headers: ['Bowler', 'Overs', 'Maidens', 'Runs', 'Wickets', 'Economy'],
      rows: sum.bowlingCard.map((bw) => [
        playersMap.get(bw.playerId)?.name ?? bw.playerId,
        bw.overs,
        bw.maidens,
        bw.runsConceded,
        bw.wickets,
        bw.economy,
      ]),
    });
  }

  downloadExcelWorkbook(
    `${match.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_scorecard.xls`,
    sheets,
  );
}

export function exportSeasonAnalyticsPdf(
  players: Player[],
  teams: Team[],
  matches: Match[],
  tournaments: Tournament[],
): void {
  const careers = computeAllPlayerCareers(players, teams, matches);
  const teamStats = computeTeamStats(teams, players, matches);
  const teamsMap = new Map(teams.map((t) => [t.id, t]));

  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('CRICKET PRO – Season Performance Report', 14, 16);
  doc.setFontSize(9);
  doc.text(
    `Generated ${new Date().toISOString().slice(0, 10)} · ${matches.length} Matches · ${tournaments.length} Tournaments · ${players.length} Players`,
    14,
    22,
  );

  autoTable(doc, {
    startY: 28,
    head: [['Team', 'M', 'W', 'L', 'Win %', 'NRR']],
    body: teams.map((t) => {
      const st = teamStats.get(t.id);
      return [
        t.name,
        String(st?.matches ?? 0),
        String(st?.won ?? 0),
        String(st?.lost ?? 0),
        `${st?.winPct ?? 0}%`,
        st ? (st.nrr >= 0 ? `+${st.nrr.toFixed(3)}` : st.nrr.toFixed(3)) : '0.000',
      ];
    }),
    theme: 'grid',
    styles: { fontSize: 8 },
    headStyles: { fillColor: [16, 185, 129] },
  });

  const afterTeamsY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  const sortedPlayers = [...players].sort(
    (a, b) => (careers.get(b.id)?.mvpPoints ?? 0) - (careers.get(a.id)?.mvpPoints ?? 0),
  );

  autoTable(doc, {
    startY: afterTeamsY,
    head: [['Player', 'Team', 'M', 'Runs', 'Avg', 'SR', 'Wkts', 'Econ', 'Dis', 'MVP']],
    body: sortedPlayers.map((p) => {
      const c = careers.get(p.id);
      return [
        p.name,
        teamsMap.get(p.teamId)?.shortName ?? '-',
        String(c?.matches ?? 0),
        String(c?.runs ?? 0),
        String(c?.battingAverage ?? 0),
        String(c?.strikeRate ?? 0),
        String(c?.wickets ?? 0),
        String(c?.economy ?? 0),
        String(c?.totalDismissals ?? 0),
        String(c?.mvpPoints ?? 0),
      ];
    }),
    theme: 'grid',
    styles: { fontSize: 7.5 },
    headStyles: { fillColor: [15, 23, 42] },
  });

  doc.save(`cricket_pro_season_report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportSeasonAnalyticsExcel(
  players: Player[],
  teams: Team[],
  matches: Match[],
): void {
  const careers = computeAllPlayerCareers(players, teams, matches);
  const teamStats = computeTeamStats(teams, players, matches);
  const teamsMap = new Map(teams.map((t) => [t.id, t]));

  const playerRows = players.map((p) => {
    const c = careers.get(p.id);
    return [
      p.name,
      p.jerseyNumber,
      teamsMap.get(p.teamId)?.name ?? '',
      p.role,
      c?.matches ?? 0,
      c?.runs ?? 0,
      c?.ballsFaced ?? 0,
      c?.battingAverage ?? 0,
      c?.strikeRate ?? 0,
      c?.fours ?? 0,
      c?.sixes ?? 0,
      c ? `${c.highestScore}${c.highestNotOut ? '*' : ''}` : '0',
      c?.oversBowled ?? '0.0',
      c?.wickets ?? 0,
      c?.economy ?? 0,
      c?.catches ?? 0,
      c?.runOuts ?? 0,
      c?.stumpings ?? 0,
      c?.potmAwards ?? 0,
      c?.mvpPoints ?? 0,
    ];
  });

  const teamRows = teams.map((t) => {
    const st = teamStats.get(t.id);
    return [
      t.name,
      t.shortName,
      t.city,
      st?.matches ?? 0,
      st?.won ?? 0,
      st?.lost ?? 0,
      st?.winPct ?? 0,
      st?.nrr ?? 0,
    ];
  });

  downloadExcelWorkbook(
    `cricket_pro_analytics_${new Date().toISOString().slice(0, 10)}.xls`,
    [
      {
        name: 'Player Statistics',
        headers: [
          'Name',
          'Jersey',
          'Team',
          'Role',
          'Matches',
          'Runs',
          'Balls',
          'BattingAvg',
          'StrikeRate',
          'Fours',
          'Sixes',
          'Highest',
          'Overs',
          'Wickets',
          'Economy',
          'Catches',
          'RunOuts',
          'Stumpings',
          'POTM',
          'MVPPoints',
        ],
        rows: playerRows,
      },
      {
        name: 'Team Standings',
        headers: ['Team', 'Short', 'City', 'Matches', 'Won', 'Lost', 'WinPct', 'NRR'],
        rows: teamRows,
      },
    ],
  );
}
