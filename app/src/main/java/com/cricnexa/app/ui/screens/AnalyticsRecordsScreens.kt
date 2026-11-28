package com.cricnexa.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.TableChart
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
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
import com.cricnexa.app.domain.engine.CricketStatsEngine
import com.cricnexa.app.ui.components.BarChartCard
import com.cricnexa.app.ui.components.CricNexaCard
import com.cricnexa.app.ui.theme.CricNexaColors
import com.cricnexa.app.ui.viewmodel.CricNexaUiState
import com.cricnexa.app.util.ReportExporter

private enum class LeaderboardCategory(val label: String) {
    RUNS("Most Runs"),
    WICKETS("Most Wickets"),
    STRIKE_RATE("Best Strike Rate"),
    ECONOMY("Best Economy"),
    MVP("MVP Rankings")
}

@Composable
fun RecordsScreen(
    state: CricNexaUiState,
    onOpenPlayer: (String) -> Unit
) {
    val teamsMap = state.teams.associateBy { it.id }
    var category by remember { mutableStateOf(LeaderboardCategory.RUNS) }

    val ranked = remember(state.players, state.careers, category) {
        val list = state.players.mapNotNull { p -> state.careers[p.id]?.let { p to it } }
        when (category) {
            LeaderboardCategory.RUNS -> list.sortedByDescending { it.second.runs }
            LeaderboardCategory.WICKETS -> list.sortedByDescending { it.second.wickets }
            LeaderboardCategory.STRIKE_RATE -> list.filter { it.second.ballsFaced >= 6 }.sortedByDescending { it.second.strikeRate }
            LeaderboardCategory.ECONOMY -> list.filter { it.second.legalBallsBowled >= 6 }.sortedBy { it.second.economy }
            LeaderboardCategory.MVP -> list.sortedByDescending { it.second.mvpPoints }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Text("Records & Leaderboards", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
        }
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(LeaderboardCategory.entries.size) { idx ->
                    val cat = LeaderboardCategory.entries[idx]
                    OutlinedButton(onClick = { category = cat }) {
                        Text(cat.label, color = if (category == cat) CricNexaColors.Emerald else CricNexaColors.TextSecondary, fontSize = 12.sp)
                    }
                }
            }
        }
        itemsIndexed(ranked) { idx, (player, stats) ->
            val metricText = when (category) {
                LeaderboardCategory.RUNS -> "${stats.runs} runs · SR ${"%.1f".format(stats.strikeRate)}"
                LeaderboardCategory.WICKETS -> "${stats.wickets} wkts · Econ ${"%.2f".format(stats.economy)}"
                LeaderboardCategory.STRIKE_RATE -> "SR ${"%.1f".format(stats.strikeRate)} · ${stats.runs} runs"
                LeaderboardCategory.ECONOMY -> "Econ ${"%.2f".format(stats.economy)} · ${stats.wickets} wkts"
                LeaderboardCategory.MVP -> "${stats.mvpPoints} pts"
            }
            CricNexaCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpenPlayer(player.id) }
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            "#${idx + 1}",
                            color = if (idx < 3) CricNexaColors.AmberAccent else CricNexaColors.TextMuted,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.width(30.dp)
                        )
                        Column {
                            Text(player.name, color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                            Text("${teamsMap[player.teamId]?.shortName ?: "CLB"} · ${player.role.label}", color = CricNexaColors.TextSecondary, fontSize = 11.sp)
                        }
                    }
                    Text(metricText, color = CricNexaColors.NeonGreen, fontFamily = FontFamily.Monospace, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
fun AnalyticsScreen(
    state: CricNexaUiState,
    onOpenPlayer: (String) -> Unit
) {
    val context = LocalContext.current
    val teamsMap = state.teams.associateBy { it.id }
    var matchWindow by remember { mutableIntStateOf(10) }

    val scopedMatches = remember(state.matches, matchWindow) {
        state.matches.sortedByDescending { it.date }.take(matchWindow)
    }
    val scopedCareers = remember(state.players, state.teams, scopedMatches, state.deliveries) {
        CricketStatsEngine.computeAllPlayerCareers(
            state.players, state.teams, scopedMatches, state.deliveries
        )
    }

    var playerAId by remember(state.players) { mutableStateOf(state.players.getOrNull(0)?.id ?: "") }
    var playerBId by remember(state.players) { mutableStateOf(state.players.getOrNull(1)?.id ?: "") }
    val playerA = state.players.firstOrNull { it.id == playerAId }
    val playerB = state.players.firstOrNull { it.id == playerBId }
    val statsA = playerA?.let { scopedCareers[it.id] }
    val statsB = playerB?.let { scopedCareers[it.id] }

    val chartData = state.players
        .sortedByDescending { scopedCareers[it.id]?.mvpPoints ?: 0 }
        .take(5)
        .map { p -> p.name.substringBefore(" ") to (scopedCareers[p.id]?.mvpPoints?.toFloat() ?: 0f) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Performance Analytics", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(onClick = { matchWindow = 5 }, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)) {
                        Text("Last 5", fontSize = 11.sp, color = if (matchWindow == 5) CricNexaColors.Emerald else CricNexaColors.TextSecondary)
                    }
                    OutlinedButton(onClick = { matchWindow = 10 }, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)) {
                        Text("Last 10", fontSize = 11.sp, color = if (matchWindow == 10) CricNexaColors.Emerald else CricNexaColors.TextSecondary)
                    }
                }
            }
        }

        // Export Buttons (PDF & CSV)
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                Button(
                    onClick = { ReportExporter.exportLeaderboardPdf(context, state.players, teamsMap, scopedCareers) },
                    colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.Emerald),
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Default.PictureAsPdf, contentDescription = null, tint = Color(0xFF022C22))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("Export PDF", color = Color(0xFF022C22), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
                OutlinedButton(
                    onClick = { ReportExporter.exportCsvReport(context, state.players, teamsMap, scopedCareers) },
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Default.TableChart, contentDescription = null, tint = CricNexaColors.SkyAccent)
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("Export CSV", color = CricNexaColors.SkyAccent, fontSize = 12.sp)
                }
            }
        }

        item {
            BarChartCard(title = "MVP Points Index (Last $matchWindow Matches)", bars = chartData, barColor = CricNexaColors.SkyAccent)
        }

        // Player Comparison Tool
        if (playerA != null && playerB != null && statsA != null && statsB != null) {
            item {
                CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Player Comparison", color = CricNexaColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            state.players.take(4).forEach { p ->
                                OutlinedButton(onClick = { playerAId = p.id }, modifier = Modifier.weight(1f), contentPadding = PaddingValues(4.dp)) {
                                    Text(p.name.substringBefore(" "), fontSize = 10.sp, color = if (playerAId == p.id) CricNexaColors.Emerald else CricNexaColors.TextMuted)
                                }
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            state.players.drop(1).take(4).forEach { p ->
                                OutlinedButton(onClick = { playerBId = p.id }, modifier = Modifier.weight(1f), contentPadding = PaddingValues(4.dp)) {
                                    Text(p.name.substringBefore(" "), fontSize = 10.sp, color = if (playerBId == p.id) CricNexaColors.SkyAccent else CricNexaColors.TextMuted)
                                }
                            }
                        }
                        StatPair("${playerA.name} vs ${playerB.name}", "")
                        StatPair("Runs", "${statsA.runs} vs ${statsB.runs}")
                        StatPair("Strike Rate", "${"%.1f".format(statsA.strikeRate)} vs ${"%.1f".format(statsB.strikeRate)}")
                        StatPair("Wickets", "${statsA.wickets} vs ${statsB.wickets}")
                        StatPair("Consistency", "${statsA.consistencyScore}% vs ${statsB.consistencyScore}%")
                        StatPair("MVP Points", "${statsA.mvpPoints} vs ${statsB.mvpPoints}")
                    }
                }
            }
        }

        // Consistency Ratings Table
        item {
            CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Player Consistency & Form", color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    state.players.take(8).forEach { p ->
                        val c = scopedCareers[p.id]
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOpenPlayer(p.id) }
                                .padding(vertical = 3.dp),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(p.name, color = CricNexaColors.TextPrimary, fontSize = 12.sp)
                            Text(
                                "${c?.runs ?: 0}r · ${c?.wickets ?: 0}w · ${c?.consistencyScore ?: 0}% cons",
                                color = CricNexaColors.Emerald,
                                fontSize = 11.sp,
                                fontFamily = FontFamily.Monospace
                            )
                        }
                    }
                }
            }
        }
    }
}
