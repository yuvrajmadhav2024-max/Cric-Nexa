package com.cricnexa.app.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class UserRole(val label: String) {
    SUPER_ADMIN("Super Admin"),
    TEAM_ADMIN("Team Admin"),
    SCORER("Scorer"),
    COACH("Coach"),
    PLAYER("Player")
}

enum class PlayerRole(val label: String) {
    BATSMAN("Batsman"),
    BOWLER("Bowler"),
    ALL_ROUNDER("All-rounder"),
    WICKETKEEPER("Wicketkeeper")
}

enum class MatchFormat(val label: String, val defaultOvers: Int) {
    T20("T20", 20),
    T10("T10", 10),
    ODI("ODI", 50),
    CUSTOM("Custom", 15)
}

enum class MatchStatus {
    SCHEDULED,
    LIVE,
    COMPLETED
}

enum class KnockoutStage(val label: String) {
    GROUP("Group"),
    SEMI_FINAL("Semi-Final"),
    FINAL("Final")
}

enum class ExtraType {
    NONE,
    WIDE,
    NO_BALL,
    BYE,
    LEG_BYE
}

enum class WicketType(val label: String) {
    NONE("Not Out"),
    BOWLED("Bowled"),
    CAUGHT("Caught"),
    LBW("LBW"),
    RUN_OUT("Run Out"),
    STUMPED("Stumped"),
    HIT_WICKET("Hit Wicket")
}

enum class TournamentStatus {
    UPCOMING,
    ONGOING,
    COMPLETED
}

@Entity(tableName = "teams")
data class TeamEntity(
    @PrimaryKey val id: String,
    val name: String,
    val shortName: String,
    val city: String,
    val primaryColorHex: Long,
    val captainId: String? = null,
    val viceCaptainId: String? = null,
    val playingXiIdsCsv: String = "",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "players")
data class PlayerEntity(
    @PrimaryKey val id: String,
    val name: String,
    val jerseyNumber: Int,
    val age: Int? = null,
    val teamId: String,
    val role: PlayerRole,
    val battingStyle: String,
    val bowlingStyle: String,
    val description: String = "",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "matches")
data class MatchEntity(
    @PrimaryKey val id: String,
    val tournamentId: String? = null,
    val stage: KnockoutStage = KnockoutStage.GROUP,
    val title: String,
    val format: MatchFormat,
    val oversLimit: Int,
    val date: String,
    val venue: String,
    val teamAId: String,
    val teamBId: String,
    val tossWinnerId: String? = null,
    val tossDecision: String = "BAT",
    val status: MatchStatus = MatchStatus.SCHEDULED,
    val currentInnings: Int = 1,
    val innings1BattingTeamId: String = teamAId,
    val innings1BowlingTeamId: String = teamBId,
    val innings2BattingTeamId: String = teamBId,
    val innings2BowlingTeamId: String = teamAId,
    val innings1Completed: Boolean = false,
    val innings2Completed: Boolean = false,
    val winnerTeamId: String? = null,
    val resultSummary: String = "",
    val playerOfMatchId: String? = null
)

@Entity(tableName = "deliveries")
data class DeliveryEntity(
    @PrimaryKey val id: String,
    val matchId: String,
    val inningsNumber: Int,
    val sequence: Int,
    val overNumber: Int,
    val ballInOver: Int,
    val strikerId: String,
    val nonStrikerId: String,
    val bowlerId: String,
    val runsOffBat: Int = 0,
    val extraType: ExtraType = ExtraType.NONE,
    val extraRuns: Int = 0,
    val wicketType: WicketType = WicketType.NONE,
    val dismissedPlayerId: String? = null,
    val fielderId: String? = null,
    val commentary: String = "",
    val clientMutationId: String = id,
    val synced: Boolean = true,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "tournaments")
data class TournamentEntity(
    @PrimaryKey val id: String,
    val name: String,
    val season: String,
    val format: MatchFormat,
    val startDate: String,
    val endDate: String,
    val status: TournamentStatus,
    val teamIdsCsv: String,
    val championTeamId: String? = null,
    val description: String = ""
)

@Entity(tableName = "user_accounts")
data class UserAccountEntity(
    @PrimaryKey val id: String,
    val name: String,
    val email: String,
    val role: UserRole,
    val isActiveSession: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "sync_queue")
data class SyncQueueEntity(
    @PrimaryKey val mutationId: String,
    val entityType: String,
    val summary: String,
    val synced: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "app_settings")
data class AppSettingsEntity(
    @PrimaryKey val id: Int = 1,
    val organizationName: String = "CRICNEXA Performance Academy",
    val defaultFormat: MatchFormat = MatchFormat.T20,
    val wideCountsAsBall: Boolean = false,
    val noBallPenaltyRuns: Int = 1,
    val soundEffectsEnabled: Boolean = true,
    val notificationsEnabled: Boolean = true,
    val offlineFirstMode: Boolean = true
)

data class BattingCardRow(
    val playerId: String,
    val runs: Int,
    val balls: Int,
    val fours: Int,
    val sixes: Int,
    val strikeRate: Double,
    val isOut: Boolean,
    val dismissalText: String
)

data class BowlingCardRow(
    val playerId: String,
    val legalBalls: Int,
    val oversText: String,
    val maidens: Int,
    val runsConceded: Int,
    val wickets: Int,
    val economy: Double
)

data class FallOfWicket(
    val wicketNumber: Int,
    val scoreAtFall: Int,
    val overText: String,
    val dismissedPlayerId: String
)

data class OverRunPoint(
    val overNumber: Int,
    val runs: Int,
    val wickets: Int
)

data class InningsSummary(
    val inningsNumber: Int,
    val battingTeamId: String,
    val bowlingTeamId: String,
    val totalRuns: Int,
    val wickets: Int,
    val legalBalls: Int,
    val oversText: String,
    val runRate: Double,
    val extrasTotal: Int,
    val wides: Int,
    val noBalls: Int,
    val byes: Int,
    val legByes: Int,
    val battingCard: List<BattingCardRow>,
    val bowlingCard: List<BowlingCardRow>,
    val fallOfWickets: List<FallOfWicket>,
    val overByOver: List<OverRunPoint>,
    val currentPartnershipRuns: Int,
    val currentPartnershipBalls: Int
)

data class RecentBattingEntry(
    val matchId: String,
    val date: String,
    val opponentShort: String,
    val runs: Int,
    val balls: Int,
    val notOut: Boolean
)

data class RecentBowlingEntry(
    val matchId: String,
    val date: String,
    val opponentShort: String,
    val wickets: Int,
    val runs: Int,
    val oversText: String
)

data class PlayerCareerStats(
    val playerId: String,
    val matches: Int,
    val battingInnings: Int,
    val notOuts: Int,
    val runs: Int,
    val ballsFaced: Int,
    val fours: Int,
    val sixes: Int,
    val fifties: Int,
    val hundreds: Int,
    val highestScore: Int,
    val highestNotOut: Boolean,
    val battingAverage: Double,
    val strikeRate: Double,
    val bowlingInnings: Int,
    val legalBallsBowled: Int,
    val oversBowledText: String,
    val maidens: Int,
    val runsConceded: Int,
    val wickets: Int,
    val economy: Double,
    val bowlingAverage: Double,
    val bowlingStrikeRate: Double,
    val bestBowlingWickets: Int,
    val bestBowlingRuns: Int,
    val catches: Int,
    val runOuts: Int,
    val stumpings: Int,
    val totalDismissals: Int,
    val potmAwards: Int,
    val mvpPoints: Int,
    val consistencyScore: Int,
    val recentBatting: List<RecentBattingEntry>,
    val recentBowling: List<RecentBowlingEntry>
)

data class TeamStandingRow(
    val teamId: String,
    val played: Int,
    val won: Int,
    val lost: Int,
    val tied: Int,
    val points: Int,
    val netRunRate: Double
)

data class ClubOverviewStats(
    val totalMatches: Int,
    val totalRuns: Int,
    val totalWickets: Int,
    val battingAverage: Double,
    val strikeRate: Double,
    val bowlingEconomy: Double,
    val totalWins: Int,
    val totalLosses: Int,
    val winPercentage: Double,
    val topMvpPlayerId: String?
)
