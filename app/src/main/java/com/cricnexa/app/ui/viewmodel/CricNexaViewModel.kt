package com.cricnexa.app.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cricnexa.app.data.local.CricNexaDatabase
import com.cricnexa.app.data.model.AppSettingsEntity
import com.cricnexa.app.data.model.ClubOverviewStats
import com.cricnexa.app.data.model.DeliveryEntity
import com.cricnexa.app.data.model.ExtraType
import com.cricnexa.app.data.model.MatchEntity
import com.cricnexa.app.data.model.MatchFormat
import com.cricnexa.app.data.model.PlayerCareerStats
import com.cricnexa.app.data.model.PlayerEntity
import com.cricnexa.app.data.model.PlayerRole
import com.cricnexa.app.data.model.SyncQueueEntity
import com.cricnexa.app.data.model.TeamEntity
import com.cricnexa.app.data.model.TournamentEntity
import com.cricnexa.app.data.model.UserAccountEntity
import com.cricnexa.app.data.model.UserRole
import com.cricnexa.app.data.model.WicketType
import com.cricnexa.app.data.repository.CricNexaRepository
import com.cricnexa.app.domain.engine.CricketStatsEngine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class CricNexaUiState(
    val teams: List<TeamEntity> = emptyList(),
    val players: List<PlayerEntity> = emptyList(),
    val matches: List<MatchEntity> = emptyList(),
    val deliveries: List<DeliveryEntity> = emptyList(),
    val tournaments: List<TournamentEntity> = emptyList(),
    val users: List<UserAccountEntity> = emptyList(),
    val pendingSyncs: List<SyncQueueEntity> = emptyList(),
    val settings: AppSettingsEntity = AppSettingsEntity(),
    val careers: Map<String, PlayerCareerStats> = emptyMap(),
    val overview: ClubOverviewStats = ClubOverviewStats(0, 0, 0, 0.0, 0.0, 0.0, 0, 0, 0.0, null),
    val activeUser: UserAccountEntity? = null,
    val selectedMatchId: String? = null,
    val selectedPlayerId: String? = null,
    val statusMessage: String? = null
)

class CricNexaViewModel(application: Application) : AndroidViewModel(application) {
    private val db = CricNexaDatabase.getInstance(application)
    private val repo = CricNexaRepository(db.dao())

    private val selectedMatchId = MutableStateFlow<String?>(null)
    private val selectedPlayerId = MutableStateFlow<String?>(null)
    private val statusMessage = MutableStateFlow<String?>(null)

    private val coreDataFlow = combine(
        repo.teams,
        repo.players,
        repo.matches,
        repo.deliveries,
        repo.tournaments
    ) { teams, players, matches, deliveries, tournaments ->
        CoreBundle(teams, players, matches, deliveries, tournaments)
    }

    private val metaDataFlow = combine(
        repo.users,
        repo.pendingSyncs,
        repo.settings,
        selectedMatchId,
        selectedPlayerId
    ) { users, syncs, settings, selMatch, selPlayer ->
        MetaBundle(users, syncs, settings ?: AppSettingsEntity(), selMatch, selPlayer)
    }

    val uiState: StateFlow<CricNexaUiState> = combine(
        coreDataFlow,
        metaDataFlow,
        statusMessage
    ) { core, meta, msg ->
        val careers = CricketStatsEngine.computeAllPlayerCareers(
            core.players, core.teams, core.matches, core.deliveries
        )
        val overview = CricketStatsEngine.computeClubOverview(
            careers, core.matches, core.deliveries
        )
        val activeUser = meta.users.firstOrNull { it.isActiveSession } ?: meta.users.firstOrNull()
        CricNexaUiState(
            teams = core.teams,
            players = core.players,
            matches = core.matches,
            deliveries = core.deliveries,
            tournaments = core.tournaments,
            users = meta.users,
            pendingSyncs = meta.syncs,
            settings = meta.settings,
            careers = careers,
            overview = overview,
            activeUser = activeUser,
            selectedMatchId = meta.selectedMatchId,
            selectedPlayerId = meta.selectedPlayerId,
            statusMessage = msg
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = CricNexaUiState()
    )

    init {
        viewModelScope.launch {
            repo.ensureSeeded()
        }
    }

    fun selectMatch(id: String?) {
        selectedMatchId.value = id
    }

    fun selectPlayer(id: String?) {
        selectedPlayerId.value = id
    }

    fun clearStatusMessage() {
        statusMessage.value = null
    }

    fun recordBall(
        match: MatchEntity,
        strikerId: String,
        nonStrikerId: String,
        bowlerId: String,
        runsOffBat: Int,
        extraType: ExtraType,
        extraRuns: Int,
        wicketType: WicketType,
        dismissedPlayerId: String?,
        fielderId: String?
    ) {
        viewModelScope.launch {
            val state = uiState.value
            repo.recordBall(
                match = match,
                strikerId = strikerId,
                nonStrikerId = nonStrikerId,
                bowlerId = bowlerId,
                runsOffBat = runsOffBat,
                extraType = extraType,
                extraRuns = extraRuns,
                wicketType = wicketType,
                dismissedPlayerId = dismissedPlayerId,
                fielderId = fielderId,
                playersMap = state.players.associateBy { it.id },
                teamsMap = state.teams.associateBy { it.id },
                offlineMode = state.settings.offlineFirstMode
            )
        }
    }

    fun undoLastBall(match: MatchEntity) {
        viewModelScope.launch {
            repo.undoLastBall(match)
            statusMessage.value = "Last delivery undone."
        }
    }

    fun updateDelivery(delivery: DeliveryEntity) {
        viewModelScope.launch {
            repo.updateDelivery(delivery)
            statusMessage.value = "Delivery updated."
        }
    }

    fun endInningsOrMatch(match: MatchEntity) {
        viewModelScope.launch {
            val state = uiState.value
            repo.endInningsOrMatch(
                match,
                state.players.associateBy { it.id },
                state.teams.associateBy { it.id }
            )
            statusMessage.value = if (match.currentInnings == 1) "Innings 1 completed." else "Match finalized."
        }
    }

    fun createMatch(
        title: String,
        teamAId: String,
        teamBId: String,
        format: MatchFormat,
        oversLimit: Int,
        venue: String,
        date: String
    ) {
        viewModelScope.launch {
            val created = repo.createMatch(title, teamAId, teamBId, format, oversLimit, venue, date)
            selectedMatchId.value = created.id
            statusMessage.value = "Match started: ${created.title}"
        }
    }

    fun addPlayer(
        name: String,
        jersey: Int,
        age: Int?,
        teamId: String,
        role: PlayerRole,
        battingStyle: String,
        bowlingStyle: String,
        description: String
    ) {
        viewModelScope.launch {
            repo.addPlayer(name, jersey, age, teamId, role, battingStyle, bowlingStyle, description)
            statusMessage.value = "Player $name registered."
        }
    }

    fun addTeam(name: String, shortName: String, city: String) {
        viewModelScope.launch {
            repo.addTeam(name, shortName, city)
            statusMessage.value = "Team $name created."
        }
    }

    fun addTournament(name: String, season: String, format: MatchFormat, teamIds: List<String>) {
        viewModelScope.launch {
            repo.addTournament(name, season, format, teamIds)
            statusMessage.value = "Tournament $name created."
        }
    }

    fun generateFixtures(tournament: TournamentEntity) {
        viewModelScope.launch {
            val state = uiState.value
            val count = repo.generateRoundRobinFixtures(
                tournament,
                state.teams.associateBy { it.id },
                state.matches
            )
            statusMessage.value = if (count > 0) {
                "Generated $count round-robin fixture(s)."
            } else {
                "All pairings already exist."
            }
        }
    }

    fun switchUser(userId: String) {
        viewModelScope.launch {
            repo.switchActiveUser(userId)
        }
    }

    fun addUser(name: String, email: String, role: UserRole) {
        viewModelScope.launch {
            repo.addUser(name, email, role)
            statusMessage.value = "Account created for $name."
        }
    }

    fun syncNow() {
        viewModelScope.launch {
            repo.syncPendingQueue()
            statusMessage.value = "All offline records synced."
        }
    }

    fun updateSettings(settings: AppSettingsEntity) {
        viewModelScope.launch {
            repo.saveSettings(settings)
            statusMessage.value = "Settings saved."
        }
    }

    private data class CoreBundle(
        val teams: List<TeamEntity>,
        val players: List<PlayerEntity>,
        val matches: List<MatchEntity>,
        val deliveries: List<DeliveryEntity>,
        val tournaments: List<TournamentEntity>
    )

    private data class MetaBundle(
        val users: List<UserAccountEntity>,
        val syncs: List<SyncQueueEntity>,
        val settings: AppSettingsEntity,
        val selectedMatchId: String?,
        val selectedPlayerId: String?
    )
}
