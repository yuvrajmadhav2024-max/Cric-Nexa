package com.cricnexa.app.data.repository

import com.cricnexa.app.data.local.CricNexaDao
import com.cricnexa.app.data.model.AppSettingsEntity
import com.cricnexa.app.data.model.DeliveryEntity
import com.cricnexa.app.data.model.ExtraType
import com.cricnexa.app.data.model.KnockoutStage
import com.cricnexa.app.data.model.MatchEntity
import com.cricnexa.app.data.model.MatchFormat
import com.cricnexa.app.data.model.MatchStatus
import com.cricnexa.app.data.model.PlayerEntity
import com.cricnexa.app.data.model.PlayerRole
import com.cricnexa.app.data.model.SyncQueueEntity
import com.cricnexa.app.data.model.TeamEntity
import com.cricnexa.app.data.model.TournamentEntity
import com.cricnexa.app.data.model.TournamentStatus
import com.cricnexa.app.data.model.UserAccountEntity
import com.cricnexa.app.data.model.UserRole
import com.cricnexa.app.data.model.WicketType
import com.cricnexa.app.domain.engine.CricketStatsEngine
import kotlinx.coroutines.flow.Flow
import java.util.UUID

class CricNexaRepository(private val dao: CricNexaDao) {
    val teams: Flow<List<TeamEntity>> = dao.observeTeams()
    val players: Flow<List<PlayerEntity>> = dao.observePlayers()
    val matches: Flow<List<MatchEntity>> = dao.observeMatches()
    val deliveries: Flow<List<DeliveryEntity>> = dao.observeAllDeliveries()
    val tournaments: Flow<List<TournamentEntity>> = dao.observeTournaments()
    val users: Flow<List<UserAccountEntity>> = dao.observeUsers()
    val pendingSyncs: Flow<List<SyncQueueEntity>> = dao.observePendingSyncs()
    val settings: Flow<AppSettingsEntity?> = dao.observeSettings()

    suspend fun ensureSeeded() {
        if (dao.countTeams() > 0) return

        val teamEms = TeamEntity(
            id = "team_ems",
            name = "Emerald Strikers XI",
            shortName = "EMS",
            city = "Bengaluru",
            primaryColorHex = 0xFF10B981,
            captainId = "pl_ems_1",
            viceCaptainId = "pl_ems_3",
            playingXiIdsCsv = "pl_ems_1,pl_ems_2,pl_ems_3,pl_ems_4,pl_ems_5,pl_ems_6"
        )
        val teamRyn = TeamEntity(
            id = "team_ryn",
            name = "Royal Titans",
            shortName = "RYN",
            city = "Mumbai",
            primaryColorHex = 0xFF38BDF8,
            captainId = "pl_ryn_1",
            viceCaptainId = "pl_ryn_2",
            playingXiIdsCsv = "pl_ryn_1,pl_ryn_2,pl_ryn_3,pl_ryn_4,pl_ryn_5,pl_ryn_6"
        )
        val teamNvc = TeamEntity(
            id = "team_nvc",
            name = "Northern Challengers",
            shortName = "NVC",
            city = "Chandigarh",
            primaryColorHex = 0xFFF59E0B,
            captainId = "pl_nvc_1",
            playingXiIdsCsv = "pl_nvc_1,pl_nvc_2,pl_nvc_3,pl_nvc_4"
        )
        dao.insertTeams(listOf(teamEms, teamRyn, teamNvc))

        val seededPlayers = listOf(
            PlayerEntity("pl_ems_1", "Aarav Sharma", 18, 26, "team_ems", PlayerRole.BATSMAN, "Right-hand bat", "Right-arm offbreak", "Aggressive top-order anchor and skipper."),
            PlayerEntity("pl_ems_2", "Kabir Verma", 45, 24, "team_ems", PlayerRole.WICKETKEEPER, "Left-hand bat", "Right-arm medium", "Powerplay opener and agile gloveman."),
            PlayerEntity("pl_ems_3", "Rohan Nair", 77, 27, "team_ems", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Right-arm fast-medium", "Middle-order finisher and death overs specialist."),
            PlayerEntity("pl_ems_4", "Vikram Rathore", 99, 25, "team_ems", PlayerRole.BOWLER, "Right-hand bat", "Left-arm fast", "Swing bowler hitting 140+ km/h."),
            PlayerEntity("pl_ems_5", "Devansh Patel", 21, 23, "team_ems", PlayerRole.BOWLER, "Right-hand bat", "Legbreak googly", "Wrist-spinner attacking middle overs."),
            PlayerEntity("pl_ems_6", "Siddharth Rao", 11, 22, "team_ems", PlayerRole.BATSMAN, "Left-hand bat", "Slow left-arm orthodox", "Classical stroke-maker against pace."),
            PlayerEntity("pl_ryn_1", "Ishaan Malhotra", 7, 28, "team_ryn", PlayerRole.BATSMAN, "Right-hand bat", "Right-arm offbreak", "Royal Titans captain and chase specialist."),
            PlayerEntity("pl_ryn_2", "Arjun Kulkarni", 33, 25, "team_ryn", PlayerRole.ALL_ROUNDER, "Left-hand bat", "Left-arm medium-fast", "Versatile all-rounder bowling at the death."),
            PlayerEntity("pl_ryn_3", "Pranav Iyer", 14, 24, "team_ryn", PlayerRole.WICKETKEEPER, "Right-hand bat", "Right-arm medium", "Clean striker down the order."),
            PlayerEntity("pl_ryn_4", "Zaid Khan", 91, 26, "team_ryn", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast", "Strike bowler with lethal yorkers."),
            PlayerEntity("pl_ryn_5", "Neeraj Joshi", 24, 29, "team_ryn", PlayerRole.BOWLER, "Left-hand bat", "Slow left-arm orthodox", "Economical finger spinner."),
            PlayerEntity("pl_ryn_6", "Karan Gill", 63, 22, "team_ryn", PlayerRole.BATSMAN, "Right-hand bat", "Right-arm medium", "Explosive number three batter."),
            PlayerEntity("pl_nvc_1", "Harshdeep Singh", 10, 27, "team_nvc", PlayerRole.ALL_ROUNDER, "Right-hand bat", "Right-arm fast-medium", "Northern Challengers captain."),
            PlayerEntity("pl_nvc_2", "Yash Thakur", 54, 23, "team_nvc", PlayerRole.BOWLER, "Right-hand bat", "Right-arm fast", "New-ball strike bowler."),
            PlayerEntity("pl_nvc_3", "Manav Desai", 19, 25, "team_nvc", PlayerRole.BATSMAN, "Left-hand bat", "Right-arm offbreak", "Consistent accumulator."),
            PlayerEntity("pl_nvc_4", "Rishi Kapoor", 8, 24, "team_nvc", PlayerRole.WICKETKEEPER, "Right-hand bat", "Right-arm medium", "Reliable middle-order keeper.")
        )
        dao.insertPlayers(seededPlayers)

        val tour = TournamentEntity(
            id = "tour_premier_2026",
            name = "CRICNEXA Premier Cup 2026",
            season = "2026 Season",
            format = MatchFormat.T20,
            startDate = "2026-10-01",
            endDate = "2026-12-15",
            status = TournamentStatus.ONGOING,
            teamIdsCsv = "team_ems,team_ryn,team_nvc",
            description = "Premier T20 analytics championship across top franchise squads."
        )
        dao.insertTournament(tour)

        val match1 = MatchEntity(
            id = "match_1",
            tournamentId = tour.id,
            stage = KnockoutStage.GROUP,
            title = "Emerald Strikers XI vs Royal Titans",
            format = MatchFormat.T20,
            oversLimit = 20,
            date = "2026-11-18",
            venue = "Chinnaswamy Analytics Ground",
            teamAId = "team_ems",
            teamBId = "team_ryn",
            tossWinnerId = "team_ems",
            tossDecision = "BAT",
            status = MatchStatus.COMPLETED,
            currentInnings = 2,
            innings1BattingTeamId = "team_ems",
            innings1BowlingTeamId = "team_ryn",
            innings2BattingTeamId = "team_ryn",
            innings2BowlingTeamId = "team_ems",
            innings1Completed = true,
            innings2Completed = true,
            winnerTeamId = "team_ems",
            resultSummary = "Emerald Strikers XI won by 14 runs",
            playerOfMatchId = "pl_ems_1"
        )
        val matchLive = MatchEntity(
            id = "match_live",
            tournamentId = tour.id,
            stage = KnockoutStage.SEMI_FINAL,
            title = "Royal Titans vs Northern Challengers",
            format = MatchFormat.T20,
            oversLimit = 20,
            date = "2026-11-28",
            venue = "Wankhede Performance Arena",
            teamAId = "team_ryn",
            teamBId = "team_nvc",
            tossWinnerId = "team_ryn",
            tossDecision = "BAT",
            status = MatchStatus.LIVE,
            currentInnings = 1,
            innings1BattingTeamId = "team_ryn",
            innings1BowlingTeamId = "team_nvc",
            innings2BattingTeamId = "team_nvc",
            innings2BowlingTeamId = "team_ryn"
        )
        dao.insertMatches(listOf(match1, matchLive))

        val d1 = listOf(
            DeliveryEntity("d1_1", "match_1", 1, 1, 0, 1, "pl_ems_1", "pl_ems_2", "pl_ryn_4", 4, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.1: FOUR! Aarav Sharma drives Zaid Khan cleanly."),
            DeliveryEntity("d1_2", "match_1", 1, 2, 0, 2, "pl_ems_1", "pl_ems_2", "pl_ryn_4", 6, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.2: SIX! Lofted straight back over the bowler."),
            DeliveryEntity("d1_3", "match_1", 1, 3, 0, 3, "pl_ems_1", "pl_ems_2", "pl_ryn_4", 1, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.3: Quick single to mid-off."),
            DeliveryEntity("d1_4", "match_1", 1, 4, 0, 4, "pl_ems_2", "pl_ems_1", "pl_ryn_4", 4, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.4: FOUR! Kabir Verma cuts hard past point."),
            DeliveryEntity("d1_5", "match_1", 1, 5, 0, 5, "pl_ems_2", "pl_ems_1", "pl_ryn_4", 0, ExtraType.NONE, 0, WicketType.CAUGHT, "pl_ems_2", "pl_ryn_3", "1.5: WICKET! Caught behind off a sharp riser."),
            DeliveryEntity("d1_6", "match_1", 1, 6, 0, 6, "pl_ems_3", "pl_ems_1", "pl_ryn_4", 6, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.6: SIX! Rohan Nair starts with a maximum!"),
            DeliveryEntity("d1_7", "match_1", 1, 7, 1, 1, "pl_ems_1", "pl_ems_3", "pl_ryn_5", 52, ExtraType.NONE, 0, WicketType.NONE, null, null, "2.1: Dominant partnership builds a commanding total."),
            DeliveryEntity("d1_8", "match_1", 2, 1, 0, 1, "pl_ryn_1", "pl_ryn_6", "pl_ems_4", 4, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.1: FOUR! Ishaan Malhotra flicks away."),
            DeliveryEntity("d1_9", "match_1", 2, 2, 0, 2, "pl_ryn_1", "pl_ryn_6", "pl_ems_4", 0, ExtraType.NONE, 0, WicketType.BOWLED, "pl_ryn_1", null, "1.2: WICKET! Vikram Rathore castles the stumps!"),
            DeliveryEntity("d1_10", "match_1", 2, 3, 0, 3, "pl_ryn_6", "pl_ryn_2", "pl_ems_5", 45, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.3: Karan Gill fights back in the middle overs."),
            DeliveryEntity("d1_11", "match_1", 2, 4, 0, 4, "pl_ryn_2", "pl_ryn_6", "pl_ems_5", 0, ExtraType.NONE, 0, WicketType.CAUGHT, "pl_ryn_2", "pl_ems_1", "1.4: WICKET! Devansh Patel spins one past the edge."),
            DeliveryEntity("d1_12", "match_1", 2, 5, 0, 5, "pl_ryn_6", "pl_ryn_3", "pl_ems_3", 10, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.5: Tight final over seals the win for Emerald Strikers XI."),
            DeliveryEntity("dl_1", "match_live", 1, 1, 0, 1, "pl_ryn_1", "pl_ryn_6", "pl_nvc_2", 4, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.1: FOUR! Ishaan Malhotra punches through cover."),
            DeliveryEntity("dl_2", "match_live", 1, 2, 0, 2, "pl_ryn_1", "pl_ryn_6", "pl_nvc_2", 1, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.2: Rotates strike cleanly."),
            DeliveryEntity("dl_3", "match_live", 1, 3, 0, 3, "pl_ryn_6", "pl_ryn_1", "pl_nvc_2", 6, ExtraType.NONE, 0, WicketType.NONE, null, null, "1.3: SIX! Karan Gill clears deep midwicket.")
        )
        dao.insertDeliveries(d1)

        dao.insertUsers(
            listOf(
                UserAccountEntity("usr_sa", "League Director", "director@cricnexa.app", UserRole.SUPER_ADMIN, isActiveSession = true),
                UserAccountEntity("usr_ta", "Squad Manager", "manager@cricnexa.app", UserRole.TEAM_ADMIN),
                UserAccountEntity("usr_sc", "Official Scorer", "scorer@cricnexa.app", UserRole.SCORER),
                UserAccountEntity("usr_co", "Head Coach", "coach@cricnexa.app", UserRole.COACH),
                UserAccountEntity("usr_pl", "Aarav Sharma", "aarav@cricnexa.app", UserRole.PLAYER)
            )
        )
        dao.saveSettings(AppSettingsEntity())
    }

    suspend fun recordBall(
        match: MatchEntity,
        strikerId: String,
        nonStrikerId: String,
        bowlerId: String,
        runsOffBat: Int,
        extraType: ExtraType,
        extraRuns: Int,
        wicketType: WicketType,
        dismissedPlayerId: String?,
        fielderId: String?,
        playersMap: Map<String, PlayerEntity>,
        teamsMap: Map<String, TeamEntity>,
        offlineMode: Boolean
    ) {
        val currentDeliveries = dao.getDeliveriesForMatch(match.id)
            .filter { it.inningsNumber == match.currentInnings }
        val nextSeq = (currentDeliveries.maxOfOrNull { it.sequence } ?: 0) + 1
        val legalSoFar = currentDeliveries.count { CricketStatsEngine.isLegalDelivery(it.extraType) }
        val legalAfter = if (CricketStatsEngine.isLegalDelivery(extraType)) legalSoFar + 1 else legalSoFar
        val overNum = if (legalAfter == 0) 0 else (legalAfter - 1) / 6
        val ballInOver = if (legalAfter == 0) 1 else ((legalAfter - 1) % 6) + 1

        val strikerName = playersMap[strikerId]?.name ?: "Batter"
        val bowlerName = playersMap[bowlerId]?.name ?: "Bowler"
        val commentary = CricketStatsEngine.buildAutoCommentary(
            strikerName, bowlerName, runsOffBat, extraType, extraRuns, wicketType, overNum, ballInOver
        )

        val mutId = UUID.randomUUID().toString()
        val delivery = DeliveryEntity(
            id = "del_${UUID.randomUUID().toString().take(8)}",
            matchId = match.id,
            inningsNumber = match.currentInnings,
            sequence = nextSeq,
            overNumber = overNum,
            ballInOver = ballInOver,
            strikerId = strikerId,
            nonStrikerId = nonStrikerId,
            bowlerId = bowlerId,
            runsOffBat = runsOffBat,
            extraType = extraType,
            extraRuns = extraRuns,
            wicketType = wicketType,
            dismissedPlayerId = dismissedPlayerId,
            fielderId = fielderId,
            commentary = commentary,
            clientMutationId = mutId,
            synced = !offlineMode
        )
        dao.insertDelivery(delivery)

        if (offlineMode) {
            dao.insertSyncItem(
                SyncQueueEntity(
                    mutationId = mutId,
                    entityType = "DELIVERY",
                    summary = "${match.title} · $commentary"
                )
            )
        }

        // Check innings / match completion
        val updatedMatchDeliveries = dao.getDeliveriesForMatch(match.id)
        val inn1 = CricketStatsEngine.computeInningsSummary(
            1, match.innings1BattingTeamId, match.innings1BowlingTeamId,
            updatedMatchDeliveries.filter { it.inningsNumber == 1 }, playersMap
        )
        val inn2 = CricketStatsEngine.computeInningsSummary(
            2, match.innings2BattingTeamId, match.innings2BowlingTeamId,
            updatedMatchDeliveries.filter { it.inningsNumber == 2 }, playersMap
        )
        val maxLegalBalls = match.oversLimit * 6

        if (match.currentInnings == 1 && (inn1.wickets >= 10 || inn1.legalBalls >= maxLegalBalls)) {
            dao.updateMatch(match.copy(innings1Completed = true, currentInnings = 2))
        } else if (match.currentInnings == 2 &&
            (inn2.totalRuns > inn1.totalRuns || inn2.wickets >= 10 || inn2.legalBalls >= maxLegalBalls)
        ) {
            val (winnerId, summary) = CricketStatsEngine.evaluateMatchResult(match, inn1, inn2, teamsMap)
            dao.updateMatch(
                match.copy(
                    innings2Completed = true,
                    status = MatchStatus.COMPLETED,
                    winnerTeamId = winnerId,
                    resultSummary = summary
                )
            )
        }
    }

    suspend fun undoLastBall(match: MatchEntity) {
        val last = dao.getLastDelivery(match.id, match.currentInnings) ?: return
        dao.deleteDeliveryById(last.id)
        if (match.status == MatchStatus.COMPLETED) {
            dao.updateMatch(
                match.copy(
                    status = MatchStatus.LIVE,
                    innings2Completed = false,
                    winnerTeamId = null,
                    resultSummary = ""
                )
            )
        }
    }

    suspend fun updateDelivery(delivery: DeliveryEntity) {
        dao.updateDelivery(delivery)
    }

    suspend fun endInningsOrMatch(
        match: MatchEntity,
        playersMap: Map<String, PlayerEntity>,
        teamsMap: Map<String, TeamEntity>
    ) {
        if (match.currentInnings == 1) {
            dao.updateMatch(match.copy(innings1Completed = true, currentInnings = 2))
        } else {
            val deliveries = dao.getDeliveriesForMatch(match.id)
            val inn1 = CricketStatsEngine.computeInningsSummary(
                1, match.innings1BattingTeamId, match.innings1BowlingTeamId,
                deliveries.filter { it.inningsNumber == 1 }, playersMap
            )
            val inn2 = CricketStatsEngine.computeInningsSummary(
                2, match.innings2BattingTeamId, match.innings2BowlingTeamId,
                deliveries.filter { it.inningsNumber == 2 }, playersMap
            )
            val (winnerId, summary) = CricketStatsEngine.evaluateMatchResult(match, inn1, inn2, teamsMap)
            dao.updateMatch(
                match.copy(
                    innings2Completed = true,
                    status = MatchStatus.COMPLETED,
                    winnerTeamId = winnerId,
                    resultSummary = summary
                )
            )
        }
    }

    suspend fun createMatch(
        title: String,
        teamAId: String,
        teamBId: String,
        format: MatchFormat,
        oversLimit: Int,
        venue: String,
        date: String,
        tournamentId: String? = null
    ): MatchEntity {
        val match = MatchEntity(
            id = "match_${UUID.randomUUID().toString().take(8)}",
            tournamentId = tournamentId,
            title = title,
            format = format,
            oversLimit = oversLimit,
            date = date,
            venue = venue.ifBlank { "CRICNEXA Arena" },
            teamAId = teamAId,
            teamBId = teamBId,
            tossWinnerId = teamAId,
            status = MatchStatus.LIVE,
            currentInnings = 1,
            innings1BattingTeamId = teamAId,
            innings1BowlingTeamId = teamBId,
            innings2BattingTeamId = teamBId,
            innings2BowlingTeamId = teamAId
        )
        dao.insertMatch(match)
        return match
    }

    suspend fun addPlayer(
        name: String,
        jerseyNumber: Int,
        age: Int?,
        teamId: String,
        role: PlayerRole,
        battingStyle: String,
        bowlingStyle: String,
        description: String
    ) {
        dao.insertPlayer(
            PlayerEntity(
                id = "pl_${UUID.randomUUID().toString().take(8)}",
                name = name,
                jerseyNumber = jerseyNumber,
                age = age,
                teamId = teamId,
                role = role,
                battingStyle = battingStyle.ifBlank { "Right-hand bat" },
                bowlingStyle = bowlingStyle.ifBlank { "Right-arm medium" },
                description = description
            )
        )
    }

    suspend fun addTeam(name: String, shortName: String, city: String) {
        dao.insertTeam(
            TeamEntity(
                id = "team_${UUID.randomUUID().toString().take(8)}",
                name = name,
                shortName = shortName.uppercase().take(4),
                city = city.ifBlank { "Home Ground" },
                primaryColorHex = 0xFF10B981
            )
        )
    }

    suspend fun addTournament(
        name: String,
        season: String,
        format: MatchFormat,
        teamIds: List<String>
    ) {
        dao.insertTournament(
            TournamentEntity(
                id = "tour_${UUID.randomUUID().toString().take(8)}",
                name = name,
                season = season.ifBlank { "2026 Season" },
                format = format,
                startDate = "2026-11-28",
                endDate = "2026-12-30",
                status = TournamentStatus.ONGOING,
                teamIdsCsv = teamIds.joinToString(",")
            )
        )
    }

    suspend fun generateRoundRobinFixtures(
        tournament: TournamentEntity,
        teamsMap: Map<String, TeamEntity>,
        existingMatches: List<MatchEntity>
    ): Int {
        val teamIds = tournament.teamIdsCsv.split(',').filter { it.isNotBlank() }
        if (teamIds.size < 2) return 0
        val existingPairs = existingMatches
            .filter { it.tournamentId == tournament.id }
            .map { listOf(it.teamAId, it.teamBId).sorted().joinToString(":") }
            .toSet()

        val created = mutableListOf<MatchEntity>()
        for (i in teamIds.indices) {
            for (j in i + 1 until teamIds.size) {
                val a = teamIds[i]
                val b = teamIds[j]
                val key = listOf(a, b).sorted().joinToString(":")
                if (key in existingPairs) continue
                val aName = teamsMap[a]?.name ?: "Team A"
                val bName = teamsMap[b]?.name ?: "Team B"
                created.add(
                    MatchEntity(
                        id = "match_${UUID.randomUUID().toString().take(8)}",
                        tournamentId = tournament.id,
                        stage = KnockoutStage.GROUP,
                        title = "$aName vs $bName",
                        format = tournament.format,
                        oversLimit = tournament.format.defaultOvers,
                        date = "2026-12-${10 + created.size}",
                        venue = teamsMap[a]?.city?.let { "$it Ground" } ?: "CRICNEXA Stadium",
                        teamAId = a,
                        teamBId = b,
                        status = MatchStatus.SCHEDULED,
                        innings1BattingTeamId = a,
                        innings1BowlingTeamId = b,
                        innings2BattingTeamId = b,
                        innings2BowlingTeamId = a
                    )
                )
            }
        }
        if (created.isNotEmpty()) dao.insertMatches(created)
        return created.size
    }

    suspend fun switchActiveUser(userId: String) {
        dao.setActiveUser(userId)
    }

    suspend fun addUser(name: String, email: String, role: UserRole) {
        dao.insertUser(
            UserAccountEntity(
                id = "usr_${UUID.randomUUID().toString().take(6)}",
                name = name,
                email = email,
                role = role
            )
        )
    }

    suspend fun syncPendingQueue() {
        dao.markAllSynced()
    }

    suspend fun saveSettings(settings: AppSettingsEntity) {
        dao.saveSettings(settings)
    }
}
