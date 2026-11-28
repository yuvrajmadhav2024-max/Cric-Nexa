package com.cricnexa.app.ui.screens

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material.icons.filled.Undo
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cricnexa.app.data.model.DeliveryEntity
import com.cricnexa.app.data.model.ExtraType
import com.cricnexa.app.data.model.MatchFormat
import com.cricnexa.app.data.model.MatchStatus
import com.cricnexa.app.data.model.PlayerEntity
import com.cricnexa.app.data.model.UserRole
import com.cricnexa.app.data.model.WicketType
import com.cricnexa.app.domain.engine.CricketStatsEngine
import com.cricnexa.app.ui.components.CricNexaCard
import com.cricnexa.app.ui.theme.CricNexaColors
import com.cricnexa.app.ui.viewmodel.CricNexaUiState
import com.cricnexa.app.ui.viewmodel.CricNexaViewModel

@Composable
fun LiveScoreScreen(
    state: CricNexaUiState,
    viewModel: CricNexaViewModel
) {
    val playersMap = state.players.associateBy { it.id }
    val teamsMap = state.teams.associateBy { it.id }
    val canScore = state.activeUser?.role in listOf(
        UserRole.SUPER_ADMIN, UserRole.TEAM_ADMIN, UserRole.SCORER
    )

    val liveMatches = state.matches.filter { it.status == MatchStatus.LIVE || it.status == MatchStatus.SCHEDULED }
    val activeMatch = state.matches.firstOrNull { it.id == state.selectedMatchId }
        ?: liveMatches.firstOrNull()
        ?: state.matches.firstOrNull()

    var showNewMatchDialog by remember { mutableStateOf(false) }
    var showWicketDialog by remember { mutableStateOf(false) }
    var editingDelivery by remember { mutableStateOf<DeliveryEntity?>(null) }

    val batTeamId = if (activeMatch?.currentInnings == 2) activeMatch.innings2BattingTeamId else activeMatch?.innings1BattingTeamId
    val bowlTeamId = if (activeMatch?.currentInnings == 2) activeMatch.innings2BowlingTeamId else activeMatch?.innings1BowlingTeamId
    val batSquad = state.players.filter { it.teamId == batTeamId }
    val bowlSquad = state.players.filter { it.teamId == bowlTeamId }

    var strikerId by remember(activeMatch?.id, batSquad.size) { mutableStateOf(batSquad.getOrNull(0)?.id ?: "") }
    var nonStrikerId by remember(activeMatch?.id, batSquad.size) { mutableStateOf(batSquad.getOrNull(1)?.id ?: batSquad.getOrNull(0)?.id ?: "") }
    var bowlerId by remember(activeMatch?.id, bowlSquad.size) { mutableStateOf(bowlSquad.getOrNull(0)?.id ?: "") }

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
                Text("Live Match Scorer", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                if (canScore) {
                    Button(
                        onClick = { showNewMatchDialog = true },
                        colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.Emerald),
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, tint = Color(0xFF022C22))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("New Match", color = Color(0xFF022C22), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        if (activeMatch == null) {
            item {
                CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                    Text("Create a match to start ball-by-ball scoring.", color = CricNexaColors.TextSecondary, modifier = Modifier.padding(20.dp))
                }
            }
        } else {
            val innDeliveries = state.deliveries.filter {
                it.matchId == activeMatch.id && it.inningsNumber == activeMatch.currentInnings
            }
            val innSummary = CricketStatsEngine.computeInningsSummary(
                activeMatch.currentInnings, batTeamId ?: "", bowlTeamId ?: "", innDeliveries, playersMap
            )
            val inn1Summary = if (activeMatch.currentInnings == 2) {
                CricketStatsEngine.computeInningsSummary(
                    1, activeMatch.innings1BattingTeamId, activeMatch.innings1BowlingTeamId,
                    state.deliveries.filter { it.matchId == activeMatch.id && it.inningsNumber == 1 },
                    playersMap
                )
            } else null

            // Score Header Card
            item {
                CricNexaCard(borderColor = CricNexaColors.Emerald.copy(alpha = 0.4f)) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            "${activeMatch.title} · Innings ${activeMatch.currentInnings}",
                            color = CricNexaColors.Emerald,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Bottom
                        ) {
                            Text(
                                text = "${teamsMap[batTeamId]?.shortName ?: "BAT"} ${innSummary.totalRuns}/${innSummary.wickets}",
                                color = CricNexaColors.TextPrimary,
                                fontSize = 32.sp,
                                fontWeight = FontWeight.ExtraBold,
                                fontFamily = FontFamily.Monospace
                            )
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = "${innSummary.oversText} / ${activeMatch.oversLimit}.0 ov",
                                    color = CricNexaColors.TextSecondary,
                                    fontSize = 13.sp,
                                    fontFamily = FontFamily.Monospace
                                )
                                Text(
                                    text = "CRR ${"%.2f".format(innSummary.runRate)} · P'ship ${innSummary.currentPartnershipRuns}(${innSummary.currentPartnershipBalls})",
                                    color = CricNexaColors.TextMuted,
                                    fontSize = 11.sp,
                                    fontFamily = FontFamily.Monospace
                                )
                            }
                        }

                        if (inn1Summary != null) {
                            val target = inn1Summary.totalRuns + 1
                            val needed = (target - innSummary.totalRuns).coerceAtLeast(0)
                            val remBalls = (activeMatch.oversLimit * 6 - innSummary.legalBalls).coerceAtLeast(1)
                            val rrr = (needed * 6.0) / remBalls
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "Target $target · Need $needed off $remBalls balls · RRR ${"%.2f".format(rrr)}",
                                color = CricNexaColors.AmberAccent,
                                fontSize = 12.sp,
                                fontFamily = FontFamily.Monospace
                            )
                        }
                    }
                }
            }

            // Batter & Bowler Selectors
            item {
                CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            PlayerPickerDropdown("Striker *", strikerId, batSquad, Modifier.weight(1f)) { strikerId = it }
                            IconButton(onClick = {
                                val tmp = strikerId
                                strikerId = nonStrikerId
                                nonStrikerId = tmp
                            }) {
                                Icon(Icons.Default.SwapHoriz, contentDescription = "Swap Strike", tint = CricNexaColors.Emerald)
                            }
                            PlayerPickerDropdown("Non-Striker", nonStrikerId, batSquad, Modifier.weight(1f)) { nonStrikerId = it }
                        }
                        PlayerPickerDropdown("Current Bowler", bowlerId, bowlSquad, Modifier.fillMaxWidth()) { bowlerId = it }
                    }
                }
            }

            // Ball-by-Ball Keypad
            if (canScore && activeMatch.status != MatchStatus.COMPLETED) {
                item {
                    CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("Runs Off Bat", color = CricNexaColors.TextSecondary, fontSize = 11.sp)
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                listOf(0, 1, 2, 3, 4, 5, 6).forEach { run ->
                                    val isBoundary = run == 4 || run == 6
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(48.dp)
                                            .clip(RoundedCornerShape(12.dp))
                                            .background(if (isBoundary) CricNexaColors.Emerald else CricNexaColors.SurfaceElevated)
                                            .clickable {
                                                if (strikerId.isNotBlank() && bowlerId.isNotBlank()) {
                                                    viewModel.recordBall(
                                                        activeMatch, strikerId, nonStrikerId, bowlerId,
                                                        run, ExtraType.NONE, 0, WicketType.NONE, null, null
                                                    )
                                                    if (run % 2 == 1) {
                                                        val t = strikerId; strikerId = nonStrikerId; nonStrikerId = t
                                                    }
                                                }
                                            },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = run.toString(),
                                            color = if (isBoundary) Color(0xFF022C22) else CricNexaColors.TextPrimary,
                                            fontWeight = FontWeight.Bold,
                                            fontFamily = FontFamily.Monospace,
                                            fontSize = 16.sp
                                        )
                                    }
                                }
                            }

                            Text("Extras & Wicket", color = CricNexaColors.TextSecondary, fontSize = 11.sp)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                listOf(
                                    "WD" to ExtraType.WIDE,
                                    "NB" to ExtraType.NO_BALL,
                                    "B" to ExtraType.BYE,
                                    "LB" to ExtraType.LEG_BYE
                                ).forEach { (label, extra) ->
                                    OutlinedButton(
                                        onClick = {
                                            if (strikerId.isNotBlank() && bowlerId.isNotBlank()) {
                                                viewModel.recordBall(
                                                    activeMatch, strikerId, nonStrikerId, bowlerId,
                                                    0, extra, 1, WicketType.NONE, null, null
                                                )
                                            }
                                        },
                                        modifier = Modifier.weight(1f),
                                        contentPadding = PaddingValues(4.dp)
                                    ) {
                                        Text(label, fontSize = 12.sp, fontFamily = FontFamily.Monospace, color = CricNexaColors.AmberAccent)
                                    }
                                }
                                Button(
                                    onClick = { showWicketDialog = true },
                                    colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.RoseAlert),
                                    modifier = Modifier.weight(1.2f),
                                    contentPadding = PaddingValues(4.dp)
                                ) {
                                    Text("WKT", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White)
                                }
                            }

                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                                OutlinedButton(
                                    onClick = { viewModel.undoLastBall(activeMatch) },
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Icon(Icons.Default.Undo, contentDescription = null, tint = CricNexaColors.TextSecondary)
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text("Undo Ball", fontSize = 12.sp, color = CricNexaColors.TextPrimary)
                                }
                                Button(
                                    onClick = { viewModel.endInningsOrMatch(activeMatch) },
                                    colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.SkyAccent),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text(
                                        if (activeMatch.currentInnings == 1) "End Innings" else "Finish Match",
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color(0xFF082F49)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Recent Balls + Commentary Feed (with Edit History)
            item {
                CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Live Ball-by-Ball Commentary", color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(innDeliveries.takeLast(12).reversed()) { d ->
                                val tag = when {
                                    d.wicketType != WicketType.NONE -> "W"
                                    d.extraType == ExtraType.WIDE -> "${d.extraRuns}wd"
                                    d.extraType == ExtraType.NO_BALL -> "${d.runsOffBat + d.extraRuns}nb"
                                    else -> d.runsOffBat.toString()
                                }
                                val bg = when {
                                    d.wicketType != WicketType.NONE -> CricNexaColors.RoseAlert
                                    d.runsOffBat == 4 || d.runsOffBat == 6 -> CricNexaColors.Emerald
                                    else -> CricNexaColors.SurfaceElevated
                                }
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(bg)
                                        .padding(horizontal = 10.dp, vertical = 6.dp)
                                ) {
                                    Text(tag, color = Color.White, fontSize = 12.sp, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                                }
                            }
                        }

                        innDeliveries.takeLast(8).reversed().forEach { d ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = d.commentary.ifBlank { "${d.overNumber + 1}.${d.ballInOver}: ${d.runsOffBat + d.extraRuns} run(s)" },
                                    color = CricNexaColors.TextSecondary,
                                    fontSize = 12.sp,
                                    modifier = Modifier.weight(1f)
                                )
                                if (canScore) {
                                    IconButton(onClick = { editingDelivery = d }) {
                                        Icon(Icons.Default.Edit, contentDescription = "Edit Ball", tint = CricNexaColors.TextMuted)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showWicketDialog && activeMatch != null) {
        var selectedType by remember { mutableStateOf(WicketType.CAUGHT) }
        var selectedFielder by remember { mutableStateOf(bowlSquad.firstOrNull()?.id) }
        AlertDialog(
            onDismissRequest = { showWicketDialog = false },
            title = { Text("Record Wicket") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    WicketType.entries.filter { it != WicketType.NONE }.forEach { wt ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (selectedType == wt) CricNexaColors.Emerald.copy(alpha = 0.2f) else Color.Transparent)
                                .clickable { selectedType = wt }
                                .padding(8.dp)
                        ) {
                            Text(wt.label, color = CricNexaColors.TextPrimary)
                        }
                    }
                    PlayerPickerDropdown("Fielder / Keeper", selectedFielder ?: "", bowlSquad, Modifier.fillMaxWidth()) {
                        selectedFielder = it
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    viewModel.recordBall(
                        activeMatch, strikerId, nonStrikerId, bowlerId,
                        0, ExtraType.NONE, 0, selectedType, strikerId, selectedFielder
                    )
                    showWicketDialog = false
                }) { Text("Confirm Wicket") }
            },
            dismissButton = {
                TextButton(onClick = { showWicketDialog = false }) { Text("Cancel") }
            }
        )
    }

    editingDelivery?.let { del ->
        var runsInput by remember { mutableIntStateOf(del.runsOffBat) }
        var commentInput by remember { mutableStateOf(del.commentary) }
        AlertDialog(
            onDismissRequest = { editingDelivery = null },
            title = { Text("Edit Delivery #${del.sequence}") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf(0, 1, 2, 3, 4, 6).forEach { r ->
                            OutlinedButton(
                                onClick = { runsInput = r },
                                contentPadding = PaddingValues(4.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Text(r.toString(), color = if (runsInput == r) CricNexaColors.Emerald else CricNexaColors.TextSecondary)
                            }
                        }
                    }
                    OutlinedTextField(
                        value = commentInput,
                        onValueChange = { commentInput = it },
                        label = { Text("Commentary") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    viewModel.updateDelivery(del.copy(runsOffBat = runsInput, commentary = commentInput))
                    editingDelivery = null
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { editingDelivery = null }) { Text("Cancel") } }
        )
    }

    if (showNewMatchDialog) {
        var title by remember { mutableStateOf("") }
        var venue by remember { mutableStateOf("CRICNEXA Stadium") }
        var teamA by remember { mutableStateOf(state.teams.getOrNull(0)?.id ?: "") }
        var teamB by remember { mutableStateOf(state.teams.getOrNull(1)?.id ?: "") }
        var format by remember { mutableStateOf(state.settings.defaultFormat) }
        AlertDialog(
            onDismissRequest = { showNewMatchDialog = false },
            title = { Text("Create Live Match") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Match Title (optional)") })
                    OutlinedTextField(value = venue, onValueChange = { venue = it }, label = { Text("Venue") })
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        state.teams.take(3).forEach { t ->
                            OutlinedButton(onClick = { teamA = t.id }, modifier = Modifier.weight(1f)) {
                                Text("A: ${t.shortName}", fontSize = 11.sp, color = if (teamA == t.id) CricNexaColors.Emerald else CricNexaColors.TextSecondary)
                            }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        state.teams.take(3).forEach { t ->
                            OutlinedButton(onClick = { teamB = t.id }, modifier = Modifier.weight(1f)) {
                                Text("B: ${t.shortName}", fontSize = 11.sp, color = if (teamB == t.id) CricNexaColors.SkyAccent else CricNexaColors.TextSecondary)
                            }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf(MatchFormat.T20, MatchFormat.T10, MatchFormat.ODI).forEach { f ->
                            OutlinedButton(onClick = { format = f }, modifier = Modifier.weight(1f)) {
                                Text(f.label, fontSize = 11.sp, color = if (format == f) CricNexaColors.Emerald else CricNexaColors.TextSecondary)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    val autoTitle = title.ifBlank { "${teamsMap[teamA]?.name ?: "Team A"} vs ${teamsMap[teamB]?.name ?: "Team B"}" }
                    if (teamA.isNotBlank() && teamB.isNotBlank() && teamA != teamB) {
                        viewModel.createMatch(autoTitle, teamA, teamB, format, format.defaultOvers, venue, "2026-11-28")
                        showNewMatchDialog = false
                    }
                }) { Text("Start Match") }
            },
            dismissButton = { TextButton(onClick = { showNewMatchDialog = false }) { Text("Cancel") } }
        )
    }
}

@Composable
private fun PlayerPickerDropdown(
    label: String,
    selectedId: String,
    players: List<PlayerEntity>,
    modifier: Modifier = Modifier,
    onSelect: (String) -> Unit
) {
    var expanded by remember { mutableStateOf(false) }
    val current = players.firstOrNull { it.id == selectedId }
    Box(modifier = modifier) {
        OutlinedButton(
            onClick = { expanded = true },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(10.dp),
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Text(label, color = CricNexaColors.TextMuted, fontSize = 10.sp)
                Text(current?.name ?: "Select", color = CricNexaColors.TextPrimary, fontSize = 12.sp, maxLines = 1)
            }
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            players.forEach { p ->
                DropdownMenuItem(
                    text = { Text("#${p.jerseyNumber} ${p.name}") },
                    onClick = {
                        onSelect(p.id)
                        expanded = false
                    }
                )
            }
        }
    }
}
