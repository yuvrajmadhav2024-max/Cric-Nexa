package com.cricnexa.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Analytics
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Leaderboard
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.SportsCricket
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.viewmodel.compose.viewModel
import com.cricnexa.app.ui.screens.AnalyticsScreen
import com.cricnexa.app.ui.screens.HomeScreen
import com.cricnexa.app.ui.screens.LiveScoreScreen
import com.cricnexa.app.ui.screens.MatchesScreen
import com.cricnexa.app.ui.screens.PlayersScreen
import com.cricnexa.app.ui.screens.ProfileScreen
import com.cricnexa.app.ui.screens.RecordsScreen
import com.cricnexa.app.ui.screens.SettingsScreen
import com.cricnexa.app.ui.screens.SplashScreen
import com.cricnexa.app.ui.screens.TeamsScreen
import com.cricnexa.app.ui.screens.TournamentsScreen
import com.cricnexa.app.ui.theme.CricNexaColors
import com.cricnexa.app.ui.theme.CricNexaTheme
import com.cricnexa.app.ui.viewmodel.CricNexaViewModel

enum class CricNexaRoute(val label: String, val icon: ImageVector) {
    HOME("Home", Icons.Default.Home),
    LIVE_SCORE("Live Score", Icons.Default.SportsCricket),
    PLAYERS("Players", Icons.Default.Groups),
    TEAMS("Teams", Icons.Default.Shield),
    MATCHES("Matches", Icons.Default.CalendarMonth),
    TOURNAMENTS("Tournaments", Icons.Default.EmojiEvents),
    RECORDS("Records", Icons.Default.Leaderboard),
    ANALYTICS("Analytics", Icons.Default.Analytics),
    PROFILE("Profile", Icons.Default.Person),
    SETTINGS("Settings", Icons.Default.Settings)
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            CricNexaTheme {
                CricNexaAppRoot()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CricNexaAppRoot(viewModel: CricNexaViewModel = viewModel()) {
    var showSplash by remember { mutableStateOf(true) }
    var activeRoute by remember { mutableStateOf(CricNexaRoute.HOME) }
    var showAllSectionsSheet by remember { mutableStateOf(false) }

    val state by viewModel.uiState.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(state.statusMessage) {
        state.statusMessage?.let { msg ->
            snackbarHostState.showSnackbar(msg)
            viewModel.clearStatusMessage()
        }
    }

    if (showSplash) {
        SplashScreen(onFinished = { showSplash = false })
        return
    }

    val primaryTabs = listOf(
        CricNexaRoute.HOME,
        CricNexaRoute.LIVE_SCORE,
        CricNexaRoute.MATCHES,
        CricNexaRoute.ANALYTICS
    )

    Scaffold(
        containerColor = CricNexaColors.Background,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = CricNexaColors.DeepBlack
                ),
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("CRIC", color = CricNexaColors.TextPrimary, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                        Text("NEXA", color = CricNexaColors.Emerald, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                        Spacer(modifier = Modifier.width(10.dp))
                        Text("· ${activeRoute.label}", color = CricNexaColors.TextSecondary, fontSize = 13.sp)
                    }
                },
                actions = {
                    IconButton(onClick = { activeRoute = CricNexaRoute.PROFILE }) {
                        Icon(Icons.Default.Person, contentDescription = "Profile", tint = CricNexaColors.Emerald)
                    }
                    IconButton(onClick = { showAllSectionsSheet = true }) {
                        Icon(Icons.Default.Menu, contentDescription = "All Sections", tint = CricNexaColors.TextPrimary)
                    }
                }
            )
        },
        bottomBar = {
            NavigationBar(containerColor = CricNexaColors.DeepBlack) {
                primaryTabs.forEach { route ->
                    NavigationBarItem(
                        selected = activeRoute == route,
                        onClick = { activeRoute = route },
                        icon = { Icon(route.icon, contentDescription = route.label) },
                        label = { Text(route.label, fontSize = 10.sp) }
                    )
                }
                NavigationBarItem(
                    selected = activeRoute !in primaryTabs,
                    onClick = { showAllSectionsSheet = true },
                    icon = { Icon(Icons.Default.Menu, contentDescription = "More") },
                    label = { Text("More", fontSize = 10.sp) }
                )
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            when (activeRoute) {
                CricNexaRoute.HOME -> HomeScreen(
                    state = state,
                    onOpenLiveScore = { matchId ->
                        viewModel.selectMatch(matchId)
                        activeRoute = CricNexaRoute.LIVE_SCORE
                    },
                    onOpenMatch = { matchId ->
                        viewModel.selectMatch(matchId)
                        activeRoute = CricNexaRoute.MATCHES
                    },
                    onOpenPlayer = { playerId ->
                        viewModel.selectPlayer(playerId)
                        activeRoute = CricNexaRoute.PLAYERS
                    },
                    onOpenTournaments = { activeRoute = CricNexaRoute.TOURNAMENTS }
                )
                CricNexaRoute.LIVE_SCORE -> LiveScoreScreen(state = state, viewModel = viewModel)
                CricNexaRoute.PLAYERS -> PlayersScreen(state = state, viewModel = viewModel)
                CricNexaRoute.TEAMS -> TeamsScreen(
                    state = state,
                    viewModel = viewModel,
                    onOpenPlayer = { pid ->
                        viewModel.selectPlayer(pid)
                        activeRoute = CricNexaRoute.PLAYERS
                    }
                )
                CricNexaRoute.MATCHES -> MatchesScreen(
                    state = state,
                    viewModel = viewModel,
                    onOpenPlayer = { pid ->
                        viewModel.selectPlayer(pid)
                        activeRoute = CricNexaRoute.PLAYERS
                    }
                )
                CricNexaRoute.TOURNAMENTS -> TournamentsScreen(
                    state = state,
                    viewModel = viewModel,
                    onOpenMatch = { mid ->
                        viewModel.selectMatch(mid)
                        activeRoute = CricNexaRoute.MATCHES
                    }
                )
                CricNexaRoute.RECORDS -> RecordsScreen(
                    state = state,
                    onOpenPlayer = { pid ->
                        viewModel.selectPlayer(pid)
                        activeRoute = CricNexaRoute.PLAYERS
                    }
                )
                CricNexaRoute.ANALYTICS -> AnalyticsScreen(
                    state = state,
                    onOpenPlayer = { pid ->
                        viewModel.selectPlayer(pid)
                        activeRoute = CricNexaRoute.PLAYERS
                    }
                )
                CricNexaRoute.PROFILE -> ProfileScreen(state = state, viewModel = viewModel)
                CricNexaRoute.SETTINGS -> SettingsScreen(state = state, viewModel = viewModel)
            }
        }
    }

    if (showAllSectionsSheet) {
        ModalBottomSheet(
            onDismissRequest = { showAllSectionsSheet = false },
            containerColor = CricNexaColors.Surface
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("CRICNEXA Navigation", color = CricNexaColors.TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                Spacer(modifier = Modifier.height(4.dp))
                CricNexaRoute.entries.chunked(2).forEach { pair ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        pair.forEach { route ->
                            val selected = activeRoute == route
                            Row(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(if (selected) CricNexaColors.Emerald.copy(alpha = 0.2f) else CricNexaColors.SurfaceElevated)
                                    .clickable {
                                        if (route != CricNexaRoute.PLAYERS) viewModel.selectPlayer(null)
                                        if (route != CricNexaRoute.MATCHES && route != CricNexaRoute.LIVE_SCORE) viewModel.selectMatch(null)
                                        activeRoute = route
                                        showAllSectionsSheet = false
                                    }
                                    .padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(route.icon, contentDescription = null, tint = if (selected) CricNexaColors.NeonGreen else CricNexaColors.TextSecondary)
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(route.label, color = CricNexaColors.TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                            }
                        }
                    }
                }
                Spacer(modifier = Modifier.height(20.dp))
            }
        }
    }
}
