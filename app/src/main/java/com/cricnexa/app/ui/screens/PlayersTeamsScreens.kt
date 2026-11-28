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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowBack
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cricnexa.app.data.model.PlayerRole
import com.cricnexa.app.data.model.UserRole
import com.cricnexa.app.ui.components.BarChartCard
import com.cricnexa.app.ui.components.CricNexaCard
import com.cricnexa.app.ui.components.PlayerMonogramBadge
import com.cricnexa.app.ui.theme.CricNexaColors
import com.cricnexa.app.ui.viewmodel.CricNexaUiState
import com.cricnexa.app.ui.viewmodel.CricNexaViewModel

@Composable
fun PlayersScreen(
    state: CricNexaUiState,
    viewModel: CricNexaViewModel
) {
    val teamsMap = state.teams.associateBy { it.id }
    val selectedPlayer = state.players.firstOrNull { it.id == state.selectedPlayerId }
    val canEdit = state.activeUser?.role in listOf(UserRole.SUPER_ADMIN, UserRole.TEAM_ADMIN, UserRole.COACH)

    var search by remember { mutableStateOf("") }
    var roleFilter by remember { mutableStateOf<PlayerRole?>(null) }
    var showAddDialog by remember { mutableStateOf(false) }

    if (selectedPlayer != null) {
        val career = state.careers[selectedPlayer.id]
        val team = teamsMap[selectedPlayer.teamId]
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = { viewModel.selectPlayer(null) }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = CricNexaColors.TextPrimary)
                    }
                    Text("Player Profile", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                }
            }
            item {
                CricNexaCard(borderColor = CricNexaColors.Emerald.copy(alpha = 0.35f)) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            PlayerMonogramBadge(selectedPlayer.name, selectedPlayer.jerseyNumber, size = 56.dp)
                            Spacer(modifier = Modifier.width(14.dp))
                            Column {
                                Text(
                                    "#${selectedPlayer.jerseyNumber} · ${selectedPlayer.role.label} · ${team?.name ?: "Club"}",
                                    color = CricNexaColors.Emerald,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(selectedPlayer.name, color = CricNexaColors.TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                                Text(
                                    "${selectedPlayer.battingStyle} · ${selectedPlayer.bowlingStyle}" +
                                        (selectedPlayer.age?.let { " · Age $it" } ?: ""),
                                    color = CricNexaColors.TextSecondary,
                                    fontSize = 12.sp
                                )
                            }
                        }
                        if (selectedPlayer.description.isNotBlank()) {
                            Text(selectedPlayer.description, color = CricNexaColors.TextSecondary, fontSize = 12.sp)
                        }
                    }
                }
            }

            if (career != null) {
                item {
                    CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("Career Batting", color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                            StatPair("Matches / Innings / NO", "${career.matches} / ${career.battingInnings} / ${career.notOuts}")
                            StatPair("Runs (Balls)", "${career.runs} (${career.ballsFaced})")
                            StatPair("Highest Score", "${career.highestScore}${if (career.highestNotOut) "*" else ""}")
                            StatPair("Average / Strike Rate", "${"%.2f".format(career.battingAverage)} / ${"%.1f".format(career.strikeRate)}")
                            StatPair("4s / 6s / 50s / 100s", "${career.fours} / ${career.sixes} / ${career.fifties} / ${career.hundreds}")
                        }
                    }
                }
                item {
                    CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("Career Bowling & Fielding", color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                            StatPair("Overs / Maidens", "${career.oversBowledText} / ${career.maidens}")
                            StatPair("Wickets / Runs", "${career.wickets} / ${career.runsConceded}")
                            StatPair("Economy / Best", "${"%.2f".format(career.economy)} / ${career.bestBowlingWickets}/${career.bestBowlingRuns}")
                            StatPair("Catches / Run Outs / St", "${career.catches} / ${career.runOuts} / ${career.stumpings}")
                            StatPair("MVP Points / Consistency", "${career.mvpPoints} pts / ${career.consistencyScore}%")
                        }
                    }
                }
                item {
                    BarChartCard(
                        title = "Recent Batting Form",
                        bars = career.recentBatting.reversed().map { it.opponentShort to it.runs.toFloat() }
                    )
                }
            }
        }
        return
    }

    val filtered = state.players.filter { p ->
        val matchesQuery = search.isBlank() || p.name.contains(search, ignoreCase = true) ||
            p.jerseyNumber.toString().contains(search)
        val matchesRole = roleFilter == null || p.role == roleFilter
        matchesQuery && matchesRole
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Players (${filtered.size})", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                if (canEdit) {
                    Button(
                        onClick = { showAddDialog = true },
                        colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.Emerald),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, tint = Color(0xFF022C22))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Add Player", color = Color(0xFF022C22), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
        item {
            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                label = { Text("Search name or jersey #") },
                modifier = Modifier.fillMaxWidth()
            )
        }
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    OutlinedButton(onClick = { roleFilter = null }) {
                        Text("All", color = if (roleFilter == null) CricNexaColors.Emerald else CricNexaColors.TextSecondary, fontSize = 12.sp)
                    }
                }
                items(PlayerRole.entries) { role ->
                    OutlinedButton(onClick = { roleFilter = role }) {
                        Text(role.label, color = if (roleFilter == role) CricNexaColors.Emerald else CricNexaColors.TextSecondary, fontSize = 12.sp)
                    }
                }
            }
        }
        items(filtered, key = { it.id }) { player ->
            val career = state.careers[player.id]
            val team = teamsMap[player.teamId]
            CricNexaCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { viewModel.selectPlayer(player.id) }
            ) {
                Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    PlayerMonogramBadge(player.name, player.jerseyNumber)
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(player.name, color = CricNexaColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Text("${player.role.label} · ${team?.shortName ?: "CLB"}", color = CricNexaColors.TextSecondary, fontSize = 12.sp)
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("${career?.runs ?: 0} runs", color = CricNexaColors.NeonGreen, fontSize = 12.sp, fontFamily = FontFamily.Monospace)
                        Text("${career?.wickets ?: 0} wkts", color = CricNexaColors.SkyAccent, fontSize = 12.sp, fontFamily = FontFamily.Monospace)
                    }
                }
            }
        }
    }

    if (showAddDialog) {
        var name by remember { mutableStateOf("") }
        var jersey by remember { mutableStateOf("10") }
        var age by remember { mutableStateOf("24") }
        var teamId by remember { mutableStateOf(state.teams.firstOrNull()?.id ?: "") }
        var role by remember { mutableStateOf(PlayerRole.BATSMAN) }
        var desc by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showAddDialog = false },
            title = { Text("Add Player") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Full Name") })
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = jersey, onValueChange = { jersey = it }, label = { Text("Jersey") }, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = age, onValueChange = { age = it }, label = { Text("Age") }, modifier = Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        PlayerRole.entries.forEach { r ->
                            OutlinedButton(onClick = { role = r }, modifier = Modifier.weight(1f), contentPadding = PaddingValues(2.dp)) {
                                Text(r.label.take(4), fontSize = 10.sp, color = if (role == r) CricNexaColors.Emerald else CricNexaColors.TextSecondary)
                            }
                        }
                    }
                    OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Profile Description") })
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (name.isNotBlank() && teamId.isNotBlank()) {
                        viewModel.addPlayer(name, jersey.toIntOrNull() ?: 10, age.toIntOrNull(), teamId, role, "Right-hand bat", "Right-arm medium", desc)
                        showAddDialog = false
                    }
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { showAddDialog = false }) { Text("Cancel") } }
        )
    }
}

@Composable
fun TeamsScreen(
    state: CricNexaUiState,
    viewModel: CricNexaViewModel,
    onOpenPlayer: (String) -> Unit
) {
    val playersMap = state.players.associateBy { it.id }
    val canManage = state.activeUser?.role in listOf(UserRole.SUPER_ADMIN, UserRole.TEAM_ADMIN)
    var compareA by remember { mutableStateOf(state.teams.getOrNull(0)?.id ?: "") }
    var compareB by remember { mutableStateOf(state.teams.getOrNull(1)?.id ?: "") }
    var showAddTeam by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Teams & Squads", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                if (canManage) {
                    Button(
                        onClick = { showAddTeam = true },
                        colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.Emerald),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, tint = Color(0xFF022C22))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Create Team", color = Color(0xFF022C22), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        items(state.teams, key = { it.id }) { team ->
            val squad = state.players.filter { it.teamId == team.id }
            val xiCount = team.playingXiIdsCsv.split(',').count { it.isNotBlank() }
            val teamWins = state.matches.count { it.winnerTeamId == team.id }
            val teamRuns = squad.sumOf { state.careers[it.id]?.runs ?: 0 }
            val teamWkts = squad.sumOf { state.careers[it.id]?.wickets ?: 0 }

            CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Column {
                            Text("${team.name} (${team.shortName})", color = CricNexaColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                            Text("${team.city} · Playing XI $xiCount/11", color = CricNexaColors.TextSecondary, fontSize = 12.sp)
                        }
                        Text("$teamWins W", color = CricNexaColors.NeonGreen, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                    }
                    StatPair("Captain", team.captainId?.let { playersMap[it]?.name } ?: "Unassigned")
                    StatPair("Squad Runs / Wickets", "$teamRuns runs · $teamWkts wkts")
                    squad.take(5).forEach { p ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOpenPlayer(p.id) }
                                .padding(vertical = 3.dp),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("#${p.jerseyNumber} ${p.name}", color = CricNexaColors.TextPrimary, fontSize = 12.sp)
                            Text(p.role.label, color = CricNexaColors.TextMuted, fontSize = 11.sp)
                        }
                    }
                }
            }
        }

        // Team Comparison Matrix
        if (state.teams.size >= 2) {
            item {
                val tA = state.teams.firstOrNull { it.id == compareA } ?: state.teams[0]
                val tB = state.teams.firstOrNull { it.id == compareB } ?: state.teams[1]
                val runsA = state.players.filter { it.teamId == tA.id }.sumOf { state.careers[it.id]?.runs ?: 0 }
                val runsB = state.players.filter { it.teamId == tB.id }.sumOf { state.careers[it.id]?.runs ?: 0 }
                val wktA = state.players.filter { it.teamId == tA.id }.sumOf { state.careers[it.id]?.wickets ?: 0 }
                val wktB = state.players.filter { it.teamId == tB.id }.sumOf { state.careers[it.id]?.wickets ?: 0 }

                CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Head-to-Head Team Comparison", color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            state.teams.take(3).forEach { t ->
                                OutlinedButton(onClick = { compareA = t.id }, modifier = Modifier.weight(1f)) {
                                    Text(t.shortName, color = if (compareA == t.id) CricNexaColors.Emerald else CricNexaColors.TextMuted, fontSize = 11.sp)
                                }
                            }
                        }
                        StatPair("${tA.shortName} vs ${tB.shortName} Runs", "$runsA vs $runsB")
                        StatPair("${tA.shortName} vs ${tB.shortName} Wickets", "$wktA vs $wktB")
                    }
                }
            }
        }
    }

    if (showAddTeam) {
        var name by remember { mutableStateOf("") }
        var shortName by remember { mutableStateOf("") }
        var city by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showAddTeam = false },
            title = { Text("Create Team") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Team Name") })
                    OutlinedTextField(value = shortName, onValueChange = { shortName = it }, label = { Text("Short Code (e.g. EMS)") })
                    OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("Home City") })
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (name.isNotBlank() && shortName.isNotBlank()) {
                        viewModel.addTeam(name, shortName, city)
                        showAddTeam = false
                    }
                }) { Text("Create") }
            },
            dismissButton = { TextButton(onClick = { showAddTeam = false }) { Text("Cancel") } }
        )
    }
}

@Composable
internal fun StatPair(label: String, value: String) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = CricNexaColors.TextSecondary, fontSize = 12.sp)
        Text(value, color = CricNexaColors.TextPrimary, fontSize = 12.sp, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.SemiBold)
    }
}
