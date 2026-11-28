package com.cricnexa.app.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cricnexa.app.data.model.MatchStatus
import com.cricnexa.app.domain.engine.CricketStatsEngine
import com.cricnexa.app.ui.components.BarChartCard
import com.cricnexa.app.ui.components.CricNexaCard
import com.cricnexa.app.ui.components.KpiTile
import com.cricnexa.app.ui.components.LivePulseDot
import com.cricnexa.app.ui.components.PlayerMonogramBadge
import com.cricnexa.app.ui.theme.CricNexaColors
import com.cricnexa.app.ui.viewmodel.CricNexaUiState
import kotlinx.coroutines.delay

@Composable
fun SplashScreen(onFinished: () -> Unit) {
    val alpha = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        alpha.animateTo(1f, animationSpec = tween(450))
        delay(950)
        onFinished()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(CricNexaColors.DeepBlack)
            .alpha(alpha.value),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Canvas(modifier = Modifier.size(72.dp)) {
                val w = size.width
                val h = size.height
                drawLine(CricNexaColors.NeonGreen, Offset(w * 0.28f, h * 0.22f), Offset(w * 0.28f, h * 0.8f), 7f, StrokeCap.Round)
                drawLine(CricNexaColors.NeonGreen, Offset(w * 0.50f, h * 0.14f), Offset(w * 0.50f, h * 0.8f), 7f, StrokeCap.Round)
                drawLine(CricNexaColors.NeonGreen, Offset(w * 0.72f, h * 0.22f), Offset(w * 0.72f, h * 0.8f), 7f, StrokeCap.Round)
                drawLine(CricNexaColors.Emerald, Offset(w * 0.22f, h * 0.22f), Offset(w * 0.78f, h * 0.22f), 7f, StrokeCap.Round)
                drawCircle(CricNexaColors.Emerald, radius = w * 0.12f, center = Offset(w * 0.82f, h * 0.74f))
            }
            Spacer(modifier = Modifier.height(18.dp))
            Row {
                Text("CRIC", color = CricNexaColors.TextPrimary, fontSize = 30.sp, fontWeight = FontWeight.ExtraBold)
                Text("NEXA", color = CricNexaColors.Emerald, fontSize = 30.sp, fontWeight = FontWeight.ExtraBold)
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "Every Run. Every Wicket. Every Record.",
                color = CricNexaColors.TextSecondary,
                fontSize = 12.sp
            )
        }
    }
}

@Composable
fun HomeScreen(
    state: CricNexaUiState,
    onOpenLiveScore: (String?) -> Unit,
    onOpenMatch: (String) -> Unit,
    onOpenPlayer: (String) -> Unit,
    onOpenTournaments: () -> Unit
) {
    val teamsMap = state.teams.associateBy { it.id }
    val playersMap = state.players.associateBy { it.id }
    val liveMatch = state.matches.firstOrNull { it.status == MatchStatus.LIVE }
    val topMvp = state.overview.topMvpPlayerId?.let { playersMap[it] }
    val topMvpStats = topMvp?.let { state.careers[it.id] }
    val recentCompleted = state.matches.filter { it.status == MatchStatus.COMPLETED }.take(3)
    val topRunScorers = state.players
        .sortedByDescending { state.careers[it.id]?.runs ?: 0 }
        .take(5)

    val chartBars = topRunScorers.map { p ->
        p.name.substringBefore(" ") to (state.careers[p.id]?.runs?.toFloat() ?: 0f)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Brand Hero / Live Match Banner
        item {
            CricNexaCard(
                borderColor = CricNexaColors.Emerald.copy(alpha = 0.35f),
                backgroundColor = CricNexaColors.SurfaceElevated
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            LivePulseDot()
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = if (liveMatch != null) "LIVE MATCH" else "CRICNEXA ARENA",
                                color = CricNexaColors.NeonGreen,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Text(
                            text = state.settings.organizationName,
                            color = CricNexaColors.TextMuted,
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    if (liveMatch != null) {
                        val md = state.deliveries.filter {
                            it.matchId == liveMatch.id && it.inningsNumber == liveMatch.currentInnings
                        }
                        val batTeamId = if (liveMatch.currentInnings == 1) {
                            liveMatch.innings1BattingTeamId
                        } else {
                            liveMatch.innings2BattingTeamId
                        }
                        val bowlTeamId = if (liveMatch.currentInnings == 1) {
                            liveMatch.innings1BowlingTeamId
                        } else {
                            liveMatch.innings2BowlingTeamId
                        }
                        val summary = CricketStatsEngine.computeInningsSummary(
                            liveMatch.currentInnings, batTeamId, bowlTeamId, md, playersMap
                        )
                        Text(
                            text = liveMatch.title,
                            color = CricNexaColors.TextPrimary,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Row(
                            verticalAlignment = Alignment.Bottom,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(
                                text = "${teamsMap[batTeamId]?.shortName ?: "BAT"} ${summary.totalRuns}/${summary.wickets}",
                                color = CricNexaColors.NeonGreen,
                                fontSize = 26.sp,
                                fontWeight = FontWeight.ExtraBold,
                                fontFamily = FontFamily.Monospace
                            )
                            Text(
                                text = "(${summary.oversText} ov · CRR ${"%.2f".format(summary.runRate)})",
                                color = CricNexaColors.TextSecondary,
                                fontSize = 12.sp,
                                fontFamily = FontFamily.Monospace
                            )
                        }
                        Spacer(modifier = Modifier.height(12.dp))
                        Button(
                            onClick = { onOpenLiveScore(liveMatch.id) },
                            colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.Emerald),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null, tint = Color(0xFF022C22))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Resume Ball-by-Ball Scoring", color = Color(0xFF022C22), fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    } else {
                        Text(
                            text = "Every Run. Every Wicket. Every Record.",
                            color = CricNexaColors.TextPrimary,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        Button(
                            onClick = { onOpenLiveScore(null) },
                            colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.Emerald),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Icon(Icons.Default.SportsCricket, contentDescription = null, tint = Color(0xFF022C22))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Start Live Scoring", color = Color(0xFF022C22), fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        // KPI Grid (8 core KPIs)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    KpiTile("Matches", state.overview.totalMatches.toString(), modifier = Modifier.weight(1f))
                    KpiTile("Total Runs", state.overview.totalRuns.toString(), CricNexaColors.NeonGreen, modifier = Modifier.weight(1f))
                    KpiTile("Wickets", state.overview.totalWickets.toString(), CricNexaColors.SkyAccent, modifier = Modifier.weight(1f))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    KpiTile("Bat Avg", "%.1f".format(state.overview.battingAverage), modifier = Modifier.weight(1f))
                    KpiTile("Strike Rate", "%.1f".format(state.overview.strikeRate), modifier = Modifier.weight(1f))
                    KpiTile("Economy", "%.2f".format(state.overview.bowlingEconomy), modifier = Modifier.weight(1f))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    KpiTile("Wins", state.overview.totalWins.toString(), CricNexaColors.Emerald, modifier = Modifier.weight(1f))
                    KpiTile("Win %", "${"%.0f".format(state.overview.winPercentage)}%", CricNexaColors.AmberAccent, modifier = Modifier.weight(1f))
                }
            }
        }

        // Top Performing Player
        if (topMvp != null && topMvpStats != null) {
            item {
                CricNexaCard(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenPlayer(topMvp.id) },
                    borderColor = CricNexaColors.AmberAccent.copy(alpha = 0.35f)
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        PlayerMonogramBadge(topMvp.name, topMvp.jerseyNumber, CricNexaColors.AmberAccent, 52.dp)
                        Spacer(modifier = Modifier.width(14.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text("TOP PERFORMING PLAYER · MVP", color = CricNexaColors.AmberAccent, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                            Text(topMvp.name, color = CricNexaColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                            Text(
                                "${topMvpStats.runs} runs · ${topMvpStats.wickets} wkts · ${topMvpStats.mvpPoints} MVP pts",
                                color = CricNexaColors.TextSecondary,
                                fontSize = 12.sp,
                                fontFamily = FontFamily.Monospace
                            )
                        }
                        Icon(Icons.Default.EmojiEvents, contentDescription = null, tint = CricNexaColors.AmberAccent)
                    }
                }
            }
        }

        // Performance Chart
        item {
            BarChartCard(title = "Top Run Scorers Trend", bars = chartBars)
        }

        // Recent Match Results
        item {
            CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Recent Match Results", color = CricNexaColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                    if (recentCompleted.isEmpty()) {
                        Text("No completed matches yet.", color = CricNexaColors.TextMuted, fontSize = 12.sp)
                    } else {
                        recentCompleted.forEach { m ->
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onOpenMatch(m.id) }
                                    .padding(vertical = 4.dp)
                            ) {
                                Text(m.title, color = CricNexaColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                                Text(
                                    "${m.date} · ${m.resultSummary.ifBlank { m.venue }}",
                                    color = CricNexaColors.Emerald,
                                    fontSize = 11.sp
                                )
                            }
                        }
                    }
                }
            }
        }

        // Tournament Updates
        if (state.tournaments.isNotEmpty()) {
            item {
                val tr = state.tournaments.first()
                CricNexaCard(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenTournaments() }
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("TOURNAMENT UPDATE · ${tr.format.label}", color = CricNexaColors.SkyAccent, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(tr.name, color = CricNexaColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                        Text("${tr.season} · ${tr.startDate} to ${tr.endDate}", color = CricNexaColors.TextSecondary, fontSize = 12.sp)
                    }
                }
            }
        }
    }
}
