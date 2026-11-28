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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CloudDone
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.Sync
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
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
import com.cricnexa.app.data.model.MatchFormat
import com.cricnexa.app.data.model.UserRole
import com.cricnexa.app.ui.components.CricNexaCard
import com.cricnexa.app.ui.theme.CricNexaColors
import com.cricnexa.app.ui.viewmodel.CricNexaUiState
import com.cricnexa.app.ui.viewmodel.CricNexaViewModel

@Composable
fun ProfileScreen(
    state: CricNexaUiState,
    viewModel: CricNexaViewModel
) {
    val active = state.activeUser
    val isSuperAdmin = active?.role == UserRole.SUPER_ADMIN
    var showAddUser by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            CricNexaCard(borderColor = CricNexaColors.Emerald.copy(alpha = 0.35f)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        "ACTIVE ROLE · ${active?.role?.label?.uppercase() ?: "GUEST"}",
                        color = CricNexaColors.Emerald,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(active?.name ?: "CRICNEXA User", color = CricNexaColors.TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    Text(active?.email ?: "", color = CricNexaColors.TextSecondary, fontSize = 12.sp)
                }
            }
        }

        // Offline Sync Monitor
        item {
            CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Icon(Icons.Default.CloudDone, contentDescription = null, tint = CricNexaColors.Emerald)
                        Spacer(modifier = Modifier.width(10.dp))
                        Column {
                            Text("Offline Room Sync", color = CricNexaColors.TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                            Text(
                                "${state.pendingSyncs.size} queued mutation(s)",
                                color = CricNexaColors.TextSecondary,
                                fontSize = 12.sp,
                                fontFamily = FontFamily.Monospace
                            )
                        }
                    }
                    OutlinedButton(onClick = { viewModel.syncNow() }) {
                        Icon(Icons.Default.Sync, contentDescription = null, tint = CricNexaColors.Emerald)
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Sync Now", fontSize = 12.sp, color = CricNexaColors.Emerald)
                    }
                }
            }
        }

        // RBAC Account Switcher
        item {
            CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Role-Based Access Accounts", color = CricNexaColors.TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                        if (isSuperAdmin) {
                            OutlinedButton(onClick = { showAddUser = true }, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)) {
                                Icon(Icons.Default.PersonAdd, contentDescription = null, tint = CricNexaColors.Emerald)
                                Spacer(modifier = Modifier.width(4.dp))
                                Text("Add", fontSize = 11.sp, color = CricNexaColors.Emerald)
                            }
                        }
                    }
                    state.users.forEach { user ->
                        val selected = user.id == active?.id
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { viewModel.switchUser(user.id) }
                                .padding(vertical = 6.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(user.name, color = CricNexaColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                                Text("${user.role.label} · ${user.email}", color = CricNexaColors.TextSecondary, fontSize = 11.sp)
                            }
                            Text(
                                if (selected) "ACTIVE" else "Switch",
                                color = if (selected) CricNexaColors.NeonGreen else CricNexaColors.TextMuted,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }
    }

    if (showAddUser) {
        var name by remember { mutableStateOf("") }
        var email by remember { mutableStateOf("") }
        var role by remember { mutableStateOf(UserRole.SCORER) }
        AlertDialog(
            onDismissRequest = { showAddUser = false },
            title = { Text("Create CRICNEXA Account") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Full Name") })
                    OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email") })
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        listOf(UserRole.SCORER, UserRole.COACH, UserRole.TEAM_ADMIN, UserRole.PLAYER).forEach { r ->
                            OutlinedButton(onClick = { role = r }, modifier = Modifier.weight(1f), contentPadding = PaddingValues(2.dp)) {
                                Text(r.label.take(5), fontSize = 10.sp, color = if (role == r) CricNexaColors.Emerald else CricNexaColors.TextMuted)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (name.isNotBlank() && email.contains("@")) {
                        viewModel.addUser(name, email, role)
                        showAddUser = false
                    }
                }) { Text("Create") }
            },
            dismissButton = { TextButton(onClick = { showAddUser = false }) { Text("Cancel") } }
        )
    }
}

@Composable
fun SettingsScreen(
    state: CricNexaUiState,
    viewModel: CricNexaViewModel
) {
    val s = state.settings
    var orgName by remember(s.organizationName) { mutableStateOf(s.organizationName) }
    var format by remember(s.defaultFormat) { mutableStateOf(s.defaultFormat) }
    var wideBall by remember(s.wideCountsAsBall) { mutableStateOf(s.wideCountsAsBall) }
    var sound by remember(s.soundEffectsEnabled) { mutableStateOf(s.soundEffectsEnabled) }
    var notify by remember(s.notificationsEnabled) { mutableStateOf(s.notificationsEnabled) }
    var offlineFirst by remember(s.offlineFirstMode) { mutableStateOf(s.offlineFirstMode) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("CRICNEXA Settings", color = CricNexaColors.TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
        }
        item {
            CricNexaCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    OutlinedTextField(
                        value = orgName,
                        onValueChange = { orgName = it },
                        label = { Text("Club / Academy Name") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Text("Default Match Format", color = CricNexaColors.TextSecondary, fontSize = 12.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        listOf(MatchFormat.T20, MatchFormat.T10, MatchFormat.ODI).forEach { f ->
                            OutlinedButton(onClick = { format = f }, modifier = Modifier.weight(1f)) {
                                Text(f.label, color = if (format == f) CricNexaColors.Emerald else CricNexaColors.TextSecondary)
                            }
                        }
                    }

                    SettingToggleRow("Wide Counts as Legal Ball", wideBall) { wideBall = it }
                    SettingToggleRow("Scoring Sound Effects", sound) { sound = it }
                    SettingToggleRow("Live Match Notifications", notify) { notify = it }
                    SettingToggleRow("Offline-First Queueing", offlineFirst) { offlineFirst = it }

                    Button(
                        onClick = {
                            viewModel.updateSettings(
                                s.copy(
                                    organizationName = orgName,
                                    defaultFormat = format,
                                    wideCountsAsBall = wideBall,
                                    soundEffectsEnabled = sound,
                                    notificationsEnabled = notify,
                                    offlineFirstMode = offlineFirst
                                )
                            )
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = CricNexaColors.Emerald),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Save Preferences", color = Color(0xFF022C22), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun SettingToggleRow(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, color = CricNexaColors.TextPrimary, fontSize = 13.sp)
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
