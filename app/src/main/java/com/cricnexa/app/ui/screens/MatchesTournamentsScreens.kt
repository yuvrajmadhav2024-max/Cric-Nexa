package com.cricnexa.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cricnexa.app.data.model.MatchFormat
import com.cricnexa.app.data.model.MatchStatus
import com.cricnexa.app.data.model.UserRole
import com.cricnexa.app.domain.engine.CricketStatsEngine
import com.cricnexa.app.ui.components.CricNexaCard
import com.cricnexa.app.ui.theme.CricNexaColors
import com.cricnexa.app.ui.viewmodel.CricNexaUiState
import com.cricnexa.app.ui.viewmodel.CricNexaViewModel
import com.cricnexa.app.util.ReportExporter

@Composable
fun MatchesScreen(
    state: CricNexaUiState,
    viewModel: CricNexaViewModel,
    onOpenPlayer: (String) -> Unit
) {
    val context = LocalContext.current
    val playersMap = state.players.associateBy { it.id }
    val teamsMap = state.teams.associateBy { it.id }
    val selectedMatch = state.matches.firstOrNull { it.id == state.selectedMatchId }
    var statusFilter by remember { mutableStateOf<MatchStatus?>(null) }

    if (selectedMatch != null) {
        val md = state.deliveries.filter { it.matchId == selectedMatch.id }
        val inn1Deliveries = md.filter { it.inningsNumber == 1 }
        val inn2Deliveries = md.filter { it.inningsNumber == 2 }
        val s1 = if (inn1Deliveries.isNotEmpty()) CricketStatsEngine.computeInningsSummary(
            1, selectedMatch.innings1BattingTeamId, selectedMatch.innings1BowlingTeamId, inn1Deliveries, playersMap
        ) else null
        val s2 = if (inn2Deliveries.isNotEmpty()) CricketStatsEngine.computeInningsSummary(
            2, selectedMatch.innings2BattingTeamId, selectedMatch.innings2BowlingTeamId, inn2Deliveries, playersMap
        ) else null

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { viewModel.selectMatch(null) }) {
                            Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = CricNexaColors.TextPrimary)
                        }
                        Text("Match Scorecard", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    }
                    IconButton(onClick = {
                        val summary = "${selectedMatch.title}\n${selectedMatch.resultSummary}\n" +
                            (s1?.let { "${teamsMap[it.battingTeamId]?.name}: ${it.totalRuns}/${it.wickets} (${it.oversText} ov)\n" } ?: "") +
                            (s2?.let { "${teamsMap[it.battingTeamId]?.name}: ${it.totalRuns}/${it.wickets} (${it.oversText} ov)" } ?: "")
                        ReportExporter.shareSummaryText(context, selectedMatch.title, summary)
                    }) {
                        Icon(Icons.Default.Share, contentDescription = "Share Scorecard", tint = CricNexaColors.Emerald)
                    }
                }
            }

            item {
                CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("${selectedMatch.format.label} · ${selectedMatch.stage.label} · ${selectedMatch.date}", color = CricNexaColors.Emerald, fontSize = 11.sp)
                        Text(selectedMatch.title, color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                        Text(selectedMatch.venue, color = CricNexaColors.TextSecondary, fontSize = 12.sp)
                        if (selectedMatch.resultSummary.isNotBlank()) {
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(selectedMatch.resultSummary, color = CricNexaColors.NeonGreen, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            listOfNotNull(s1, s2).forEach { inn ->
                item {
                    CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(teamsMap[inn.battingTeamId]?.name ?: "Batting", color = CricNexaColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                                Text("${inn.totalRuns}/${inn.wickets} (${inn.oversText} ov)", color = CricNexaColors.NeonGreen, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                            }
                            Text("Batting", color = CricNexaColors.TextMuted, fontSize = 11.sp)
                            inn.battingCard.forEach { b ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable { onOpenPlayer(b.playerId) }
                                        .padding(vertical = 3.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(playersMap[b.playerId]?.name ?: "Batter", color = CricNexaColors.TextPrimary, fontSize = 12.sp)
                                        Text(b.dismissalText, color = CricNexaColors.TextMuted, fontSize = 10.sp)
                                    }
                                    Text("${b.runs} (${b.balls}) · ${b.fours}x4 ${b.sixes}x6", color = CricNexaColors.TextPrimary, fontSize = 11.sp, fontFamily = FontFamily.Monospace)
                                }
                            }
                            Text(
                                "Extras: ${inn.extrasTotal} (wd ${inn.wides}, nb ${inn.noBalls}, b ${inn.byes}, lb ${inn.legByes})",
                                color = CricNexaColors.TextSecondary,
                                fontSize = 11.sp
                            )
                            Text("Bowling", color = CricNexaColors.TextMuted, fontSize = 11.sp)
                            inn.bowlingCard.forEach { bw ->
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text(playersMap[bw.playerId]?.name ?: "Bowler", color = CricNexaColors.TextPrimary, fontSize = 12.sp)
                                    Text("${bw.oversText}-${bw.maidens}-${bw.runsConceded}-${bw.wickets} (Econ ${"%.2f".format(bw.economy)})", color = CricNexaColors.SkyAccent, fontSize = 11.sp, fontFamily = FontFamily.Monospace)
                                }
                            }
                        }
                    }
                }
            }
        }
        return
    }

    val filtered = state.matches.filter { statusFilter == null || it.status == statusFilter }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Text("Matches & Scorecards", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf(null to "All", MatchStatus.LIVE to "Live", MatchStatus.COMPLETED to "Completed", MatchStatus.SCHEDULED to "Scheduled").forEach { (st, lbl) ->
                    OutlinedButton(onClick = { statusFilter = st }, modifier = Modifier.weight(1f), contentPadding = PaddingValues(4.dp)) {
                        Text(lbl, fontSize = 11.sp, color = if (statusFilter == st) CricNexaColors.Emerald else CricNexaColors.TextSecondary)
                    }
                }
            }
        }
        items(filtered, key = { it.id }) { m ->
            CricNexaCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { viewModel.selectMatch(m.id) }
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("${m.status.name} · ${m.format.label} · ${m.date}", color = CricNexaColors.Emerald, fontSize = 11.sp)
                    Text(m.title, color = CricNexaColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    Text(m.resultSummary.ifBlank { m.venue }, color = CricNexaColors.TextSecondary, fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
fun TournamentsScreen(
    state: CricNexaUiState,
    viewModel: CricNexaViewModel,
    onOpenMatch: (String) -> Unit
) {
    val teamsMap = state.teams.associateBy { it.id }
    val canManage = state.activeUser?.role in listOf(UserRole.SUPER_ADMIN, UserRole.TEAM_ADMIN)
    var selectedTourId by remember { mutableStateOf(state.tournaments.firstOrNull()?.id ?: "") }
    val selected = state.tournaments.firstOrNull { it.id == selectedTourId } ?: state.tournaments.firstOrNull()
    var showCreateDialog by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Tournaments", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                if (canManage) {
                    Button(
                        onClick = { showCreateDialog = true },
                        colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.Emerald),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, tint = Color(0xFF022C22))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("New", color = Color(0xFF022C22), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        if (selected != null) {
            val standings = CricketStatsEngine.computeTournamentStandings(
                selected, state.players, state.matches, state.deliveries
            )
            val tourMatches = state.matches.filter { it.tournamentId == selected.id }

            item {
                CricNexaCard(borderColor = CricNexaColors.Emerald.copy(alpha = 0.35f)) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("${selected.format.label} · ${selected.season} · ${selected.status.name}", color = CricNexaColors.Emerald, fontSize = 11.sp)
                        Text(selected.name, color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                        if (canManage) {
                            OutlinedButton(onClick = { viewModel.generateFixtures(selected) }) {
                                Icon(Icons.Default.CalendarMonth, contentDescription = null, tint = CricNexaColors.Emerald)
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Generate Round-Robin Fixtures", color = CricNexaColors.Emerald, fontSize = 12.sp)
                            }
                        }
                    }
                }
            }

            item {
                CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Points Table & NRR", color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        standings.forEachIndexed { idx, row ->
                            val tName = teamsMap[row.teamId]?.shortName ?: row.teamId
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("${idx + 1}. $tName", color = CricNexaColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                                Text(
                                    "P ${row.played} · W ${row.won} · NRR ${"%+.2f".format(row.netRunRate)} · ${row.points} pts",
                                    color = CricNexaColors.NeonGreen,
                                    fontSize = 11.sp,
                                    fontFamily = FontFamily.Monospace
                                )
                            }
                        }
                    }
                }
            }

            item {
                CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Fixtures (${tourMatches.size})", color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        tourMatches.forEach { m ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onOpenMatch(m.id) }
                                    .padding(vertical = 4.dp),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(m.title, color = CricNexaColors.TextPrimary, fontSize = 12.sp)
                                    Text("${m.stage.label} · ${m.date}", color = CricNexaColors.TextMuted, fontSize = 10.sp)
                                }
                                Text(m.status.name, color = CricNexaColors.Emerald, fontSize = 11.sp)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreateDialog) {
        var name by remember { mutableStateOf("") }
        var season by remember { mutableStateOf("2026 Season") }
        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("Create Tournament") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Tournament Name") })
                    OutlinedTextField(value = season, onValueChange = { season = it }, label = { Text("Season") })
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (name.isNotBlank()) {
                        viewModel.addTournament(name, season, MatchFormat.T20, state.teams.map { it.id })
                        showCreateDialog = false
                    }
                }) { Text("Create") }
            },
            dismissButton = { TextButton(onClick = { showCreateDialog = false }) { Text("Cancel") } }
        )
    }
}
