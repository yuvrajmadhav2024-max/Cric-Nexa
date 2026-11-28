package com.cricnexa.app.domain.engine

import com.cricnexa.app.data.model.BattingCardRow
import com.cricnexa.app.data.model.BowlingCardRow
import com.cricnexa.app.data.model.ClubOverviewStats
import com.cricnexa.app.data.model.DeliveryEntity
import com.cricnexa.app.data.model.ExtraType
import com.cricnexa.app.data.model.FallOfWicket
import com.cricnexa.app.data.model.InningsSummary
import com.cricnexa.app.data.model.MatchEntity
import com.cricnexa.app.data.model.MatchStatus
import com.cricnexa.app.data.model.OverRunPoint
import com.cricnexa.app.data.model.PlayerCareerStats
import com.cricnexa.app.data.model.PlayerEntity
import com.cricnexa.app.data.model.RecentBattingEntry
import com.cricnexa.app.data.model.RecentBowlingEntry
import com.cricnexa.app.data.model.TeamEntity
import com.cricnexa.app.data.model.TeamStandingRow
import com.cricnexa.app.data.model.TournamentEntity
import com.cricnexa.app.data.model.WicketType
import kotlin.math.roundToInt

object CricketStatsEngine {

    fun isLegalDelivery(extraType: ExtraType): Boolean =
        extraType != ExtraType.WIDE && extraType != ExtraType.NO_BALL

    fun formatOvers(legalBalls: Int): String {
        val overs = legalBalls / 6
        val rem = legalBalls % 6
        return "$overs.$rem"
    }

    fun buildAutoCommentary(
        strikerName: String,
        bowlerName: String,
        runsOffBat: Int,
        extraType: ExtraType,
        extraRuns: Int,
        wicketType: WicketType,
        overNumber: Int,
        ballInOver: Int
    ): String {
        val ballTag = "${overNumber + 1}.$ballInOver"
        if (wicketType != WicketType.NONE) {
            return "$ballTag: WICKET! $bowlerName gets $strikerName (${wicketType.label})."
        }
        return when (extraType) {
            ExtraType.WIDE -> "$ballTag: Wide ball from $bowlerName (${extraRuns} extra)."
            ExtraType.NO_BALL -> "$ballTag: No ball! $strikerName scores $runsOffBat."
            ExtraType.BYE -> "$ballTag: $extraRuns bye(s) taken."
            ExtraType.LEG_BYE -> "$ballTag: $extraRuns leg-bye(s) off the pads."
            ExtraType.NONE -> when (runsOffBat) {
                6 -> "$ballTag: SIX! $strikerName launches $bowlerName into the stands!"
                4 -> "$ballTag: FOUR! Crisp boundary by $strikerName off $bowlerName."
                0 -> "$ballTag: Dot ball — tight line from $bowlerName."
                else -> "$ballTag: $strikerName works $runsOffBat run(s) off $bowlerName."
            }
        }
    }

    fun computeInningsSummary(
        inningsNumber: Int,
        battingTeamId: String,
        bowlingTeamId: String,
        deliveries: List<DeliveryEntity>,
        playersMap: Map<String, PlayerEntity>
    ): InningsSummary {
        val ordered = deliveries.sortedBy { it.sequence }
        var totalRuns = 0
        var wickets = 0
        var legalBalls = 0
        var wides = 0
        var noBalls = 0
        var byes = 0
        var legByes = 0

        data class BatAcc(
            val playerId: String,
            var runs: Int = 0,
            var balls: Int = 0,
            var fours: Int = 0,
            var sixes: Int = 0,
            var isOut: Boolean = false,
            var dismissalText: String = "not out"
        )

        data class BowlAcc(
            val playerId: String,
            var legalBalls: Int = 0,
            var runsConceded: Int = 0,
            var wickets: Int = 0,
            val overRuns: MutableMap<Int, Int> = mutableMapOf(),
            val overBalls: MutableMap<Int, Int> = mutableMapOf()
        )

        val batOrder = linkedMapOf<String, BatAcc>()
        val bowlOrder = linkedMapOf<String, BowlAcc>()
        val fow = mutableListOf<FallOfWicket>()
        val overTotals = sortedMapOf<Int, Pair<Int, Int>>() // over -> (runs, wickets)

        var partnershipRuns = 0
        var partnershipBalls = 0

        for (d in ordered) {
            val deliveryRuns = d.runsOffBat + d.extraRuns
            totalRuns += deliveryRuns

            when (d.extraType) {
                ExtraType.WIDE -> wides += d.extraRuns
                ExtraType.NO_BALL -> noBalls += d.extraRuns
                ExtraType.BYE -> byes += d.extraRuns
                ExtraType.LEG_BYE -> legByes += d.extraRuns
                ExtraType.NONE -> Unit
            }

            val legal = isLegalDelivery(d.extraType)
            if (legal) {
                legalBalls += 1
                partnershipBalls += 1
            }
            partnershipRuns += deliveryRuns

            val striker = batOrder.getOrPut(d.strikerId) { BatAcc(d.strikerId) }
            batOrder.putIfAbsent(d.nonStrikerId, BatAcc(d.nonStrikerId))

            if (d.extraType != ExtraType.WIDE) {
                striker.balls += 1
            }
            striker.runs += d.runsOffBat
            if (d.runsOffBat == 4) striker.fours += 1
            if (d.runsOffBat == 6) striker.sixes += 1

            val bowler = bowlOrder.getOrPut(d.bowlerId) { BowlAcc(d.bowlerId) }
            val bowlerChargedRuns =
                if (d.extraType == ExtraType.BYE || d.extraType == ExtraType.LEG_BYE) 0 else deliveryRuns
            bowler.runsConceded += bowlerChargedRuns
            bowler.overRuns[d.overNumber] = (bowler.overRuns[d.overNumber] ?: 0) + bowlerChargedRuns
            if (legal) {
                bowler.legalBalls += 1
                bowler.overBalls[d.overNumber] = (bowler.overBalls[d.overNumber] ?: 0) + 1
            }

            val prevOv = overTotals[d.overNumber] ?: (0 to 0)
            var ovWicket = prevOv.second

            if (d.wicketType != WicketType.NONE) {
                wickets += 1
                ovWicket += 1
                val dismissedId = d.dismissedPlayerId ?: d.strikerId
                val dismissedBat = batOrder.getOrPut(dismissedId) { BatAcc(dismissedId) }
                dismissedBat.isOut = true
                val bName = playersMap[d.bowlerId]?.name ?: "Bowler"
                val fName = d.fielderId?.let { playersMap[it]?.name }
                dismissedBat.dismissalText = when (d.wicketType) {
                    WicketType.BOWLED -> "b $bName"
                    WicketType.CAUGHT -> if (fName != null) "c $fName b $bName" else "c & b $bName"
                    WicketType.LBW -> "lbw b $bName"
                    WicketType.STUMPED -> "st ${fName ?: "wk"} b $bName"
                    WicketType.RUN_OUT -> "run out (${fName ?: "sub"})"
                    WicketType.HIT_WICKET -> "hit wicket b $bName"
                    WicketType.NONE -> "not out"
                }
                if (d.wicketType != WicketType.RUN_OUT) {
                    bowler.wickets += 1
                }
                fow.add(
                    FallOfWicket(
                        wicketNumber = wickets,
                        scoreAtFall = totalRuns,
                        overText = formatOvers(legalBalls),
                        dismissedPlayerId = dismissedId
                    )
                )
                partnershipRuns = 0
                partnershipBalls = 0
            }

            overTotals[d.overNumber] = (prevOv.first + deliveryRuns) to ovWicket
        }

        val battingCard = batOrder.values.map { b ->
            BattingCardRow(
                playerId = b.playerId,
                runs = b.runs,
                balls = b.balls,
                fours = b.fours,
                sixes = b.sixes,
                strikeRate = if (b.balls > 0) (b.runs * 100.0) / b.balls else 0.0,
                isOut = b.isOut,
                dismissalText = b.dismissalText
            )
        }

        val bowlingCard = bowlOrder.values.map { bw ->
            val maidens = bw.overBalls.count { (ov, balls) ->
                balls == 6 && (bw.overRuns[ov] ?: 0) == 0
            }
            val oversDecimal = bw.legalBalls / 6.0
            BowlingCardRow(
                playerId = bw.playerId,
                legalBalls = bw.legalBalls,
                oversText = formatOvers(bw.legalBalls),
                maidens = maidens,
                runsConceded = bw.runsConceded,
                wickets = bw.wickets,
                economy = if (oversDecimal > 0) bw.runsConceded / oversDecimal else 0.0
            )
        }

        val overPoints = overTotals.entries.map { (ov, pair) ->
            OverRunPoint(overNumber = ov + 1, runs = pair.first, wickets = pair.second)
        }

        val oversDecimal = legalBalls / 6.0
        val runRate = if (oversDecimal > 0) totalRuns / oversDecimal else 0.0

        return InningsSummary(
            inningsNumber = inningsNumber,
            battingTeamId = battingTeamId,
            bowlingTeamId = bowlingTeamId,
            totalRuns = totalRuns,
            wickets = wickets,
            legalBalls = legalBalls,
            oversText = formatOvers(legalBalls),
            runRate = runRate,
            extrasTotal = wides + noBalls + byes + legByes,
            wides = wides,
            noBalls = noBalls,
            byes = byes,
            legByes = legByes,
            battingCard = battingCard,
            bowlingCard = bowlingCard,
            fallOfWickets = fow,
            overByOver = overPoints,
            currentPartnershipRuns = partnershipRuns,
            currentPartnershipBalls = partnershipBalls
        )
    }

    fun evaluateMatchResult(
        match: MatchEntity,
        innings1: InningsSummary,
        innings2: InningsSummary,
        teamsMap: Map<String, TeamEntity>
    ): Pair<String?, String> {
        val t1Name = teamsMap[innings1.battingTeamId]?.name ?: "Team 1"
        val t2Name = teamsMap[innings2.battingTeamId]?.name ?: "Team 2"
        return when {
            innings2.totalRuns > innings1.totalRuns -> {
                val wicketsLeft = (10 - innings2.wickets).coerceAtLeast(1)
                innings2.battingTeamId to "$t2Name won by $wicketsLeft wicket(s)"
            }
            innings1.totalRuns > innings2.totalRuns -> {
                val margin = innings1.totalRuns - innings2.totalRuns
                innings1.battingTeamId to "$t1Name won by $margin run(s)"
            }
            else -> null to "Match tied (${innings1.totalRuns} each)"
        }
    }

    fun computeAllPlayerCareers(
        players: List<PlayerEntity>,
        teams: List<TeamEntity>,
        matches: List<MatchEntity>,
        deliveries: List<DeliveryEntity>
    ): Map<String, PlayerCareerStats> {
        val teamsMap = teams.associateBy { it.id }
        val playersMap = players.associateBy { it.id }
        val deliveriesByMatch = deliveries.groupBy { it.matchId }

        data class Acc(
            val matchIds: MutableSet<String> = mutableSetOf(),
            var batInnings: Int = 0,
            var notOuts: Int = 0,
            var runs: Int = 0,
            var balls: Int = 0,
            var fours: Int = 0,
            var sixes: Int = 0,
            var fifties: Int = 0,
            var hundreds: Int = 0,
            var highScore: Int = 0,
            var highNotOut: Boolean = false,
            var bowlInnings: Int = 0,
            var legalBalls: Int = 0,
            var maidens: Int = 0,
            var runsConceded: Int = 0,
            var wickets: Int = 0,
            var bestWickets: Int = 0,
            var bestRuns: Int = 999,
            var catches: Int = 0,
            var runOuts: Int = 0,
            var stumpings: Int = 0,
            var potm: Int = 0,
            val recentBat: MutableList<RecentBattingEntry> = mutableListOf(),
            val recentBowl: MutableList<RecentBowlingEntry> = mutableListOf(),
            val batScores: MutableList<Int> = mutableListOf()
        )

        val accs = players.associate { it.id to Acc() }
        val sortedMatches = matches.sortedByDescending { it.date }

        for (m in sortedMatches) {
            if (m.status == MatchStatus.SCHEDULED) continue
            m.playerOfMatchId?.let { accs[it]?.potm = (accs[it]?.potm ?: 0) + 1 }

            val matchDeliveries = deliveriesByMatch[m.id].orEmpty()
            val inn1Deliveries = matchDeliveries.filter { it.inningsNumber == 1 }
            val inn2Deliveries = matchDeliveries.filter { it.inningsNumber == 2 }

            val summaries = listOfNotNull(
                if (inn1Deliveries.isNotEmpty()) computeInningsSummary(
                    1, m.innings1BattingTeamId, m.innings1BowlingTeamId, inn1Deliveries, playersMap
                ) else null,
                if (inn2Deliveries.isNotEmpty()) computeInningsSummary(
                    2, m.innings2BattingTeamId, m.innings2BowlingTeamId, inn2Deliveries, playersMap
                ) else null
            )

            for (inn in summaries) {
                val batOpp = teamsMap[inn.bowlingTeamId]?.shortName ?: "OPP"
                val bowlOpp = teamsMap[inn.battingTeamId]?.shortName ?: "OPP"

                for (row in inn.battingCard) {
                    val a = accs[row.playerId] ?: continue
                    a.matchIds.add(m.id)
                    a.batInnings += 1
                    if (!row.isOut) a.notOuts += 1
                    a.runs += row.runs
                    a.balls += row.balls
                    a.fours += row.fours
                    a.sixes += row.sixes
                    a.batScores.add(row.runs)
                    if (row.runs >= 100) a.hundreds += 1 else if (row.runs >= 50) a.fifties += 1
                    if (row.runs > a.highScore || (row.runs == a.highScore && !row.isOut)) {
                        a.highScore = row.runs
                        a.highNotOut = !row.isOut
                    }
                    a.recentBat.add(
                        RecentBattingEntry(
                            matchId = m.id,
                            date = m.date,
                            opponentShort = batOpp,
                            runs = row.runs,
                            balls = row.balls,
                            notOut = !row.isOut
                        )
                    )
                }

                for (row in inn.bowlingCard) {
                    val a = accs[row.playerId] ?: continue
                    a.matchIds.add(m.id)
                    a.bowlInnings += 1
                    a.legalBalls += row.legalBalls
                    a.maidens += row.maidens
                    a.runsConceded += row.runsConceded
                    a.wickets += row.wickets
                    if (row.wickets > a.bestWickets || (row.wickets == a.bestWickets && row.runsConceded < a.bestRuns)) {
                        a.bestWickets = row.wickets
                        a.bestRuns = row.runsConceded
                    }
                    a.recentBowl.add(
                        RecentBowlingEntry(
                            matchId = m.id,
                            date = m.date,
                            opponentShort = bowlOpp,
                            wickets = row.wickets,
                            runs = row.runsConceded,
                            oversText = row.oversText
                        )
                    )
                }
            }

            for (d in matchDeliveries) {
                val fid = d.fielderId ?: continue
                val a = accs[fid] ?: continue
                a.matchIds.add(m.id)
                when (d.wicketType) {
                    WicketType.CAUGHT -> a.catches += 1
                    WicketType.RUN_OUT -> a.runOuts += 1
                    WicketType.STUMPED -> a.stumpings += 1
                    else -> Unit
                }
            }
        }

        return players.associate { p ->
            val a = accs.getValue(p.id)
            val dismissals = (a.batInnings - a.notOuts)
            val batAvg = if (dismissals > 0) a.runs.toDouble() / dismissals else a.runs.toDouble()
            val sr = if (a.balls > 0) (a.runs * 100.0) / a.balls else 0.0
            val oversDec = a.legalBalls / 6.0
            val econ = if (oversDec > 0) a.runsConceded / oversDec else 0.0
            val bowlAvg = if (a.wickets > 0) a.runsConceded.toDouble() / a.wickets else 0.0
            val bowlSr = if (a.wickets > 0) a.legalBalls.toDouble() / a.wickets else 0.0
            val totalDismissals = a.catches + a.runOuts + a.stumpings
            val mvp = a.runs + a.fours + (a.sixes * 2) + (a.wickets * 20) +
                (totalDismissals * 10) + (a.potm * 25)
            val consistentKnocks = a.batScores.count { it >= 25 }
            val consistency = if (a.batInnings > 0) {
                ((consistentKnocks.toDouble() / a.batInnings) * 100.0).roundToInt().coerceIn(0, 100)
            } else 0

            p.id to PlayerCareerStats(
                playerId = p.id,
                matches = a.matchIds.size,
                battingInnings = a.batInnings,
                notOuts = a.notOuts,
                runs = a.runs,
                ballsFaced = a.balls,
                fours = a.fours,
                sixes = a.sixes,
                fifties = a.fifties,
                hundreds = a.hundreds,
                highestScore = a.highScore,
                highestNotOut = a.highNotOut,
                battingAverage = batAvg,
                strikeRate = sr,
                bowlingInnings = a.bowlInnings,
                legalBallsBowled = a.legalBalls,
                oversBowledText = formatOvers(a.legalBalls),
                maidens = a.maidens,
                runsConceded = a.runsConceded,
                wickets = a.wickets,
                economy = econ,
                bowlingAverage = bowlAvg,
                bowlingStrikeRate = bowlSr,
                bestBowlingWickets = a.bestWickets,
                bestBowlingRuns = if (a.bestWickets > 0) a.bestRuns else 0,
                catches = a.catches,
                runOuts = a.runOuts,
                stumpings = a.stumpings,
                totalDismissals = totalDismissals,
                potmAwards = a.potm,
                mvpPoints = mvp,
                consistencyScore = consistency,
                recentBatting = a.recentBat.take(10),
                recentBowling = a.recentBowl.take(10)
            )
        }
    }

    fun computeClubOverview(
        careers: Map<String, PlayerCareerStats>,
        matches: List<MatchEntity>,
        deliveries: List<DeliveryEntity>
    ): ClubOverviewStats {
        val completed = matches.filter { it.status == MatchStatus.COMPLETED }
        val totalMatches = matches.count { it.status != MatchStatus.SCHEDULED }
        val totalRuns = deliveries.sumOf { it.runsOffBat + it.extraRuns }
        val totalWickets = deliveries.count { it.wicketType != WicketType.NONE }
        val legalBalls = deliveries.count { isLegalDelivery(it.extraType) }
        val batRuns = careers.values.sumOf { it.runs }
        val batBalls = careers.values.sumOf { it.ballsFaced }
        val outs = careers.values.sumOf { (it.battingInnings - it.notOuts).coerceAtLeast(0) }
        val avg = if (outs > 0) batRuns.toDouble() / outs else batRuns.toDouble()
        val sr = if (batBalls > 0) (batRuns * 100.0) / batBalls else 0.0
        val overs = legalBalls / 6.0
        val econ = if (overs > 0) totalRuns / overs else 0.0

        val wins = completed.count { it.winnerTeamId != null }
        val losses = completed.count { it.winnerTeamId == null }
        val winPct = if (completed.isNotEmpty()) (wins * 100.0) / completed.size else 0.0
        val topMvp = careers.values.maxByOrNull { it.mvpPoints }?.playerId

        return ClubOverviewStats(
            totalMatches = totalMatches,
            totalRuns = totalRuns,
            totalWickets = totalWickets,
            battingAverage = avg,
            strikeRate = sr,
            bowlingEconomy = econ,
            totalWins = wins,
            totalLosses = losses,
            winPercentage = winPct,
            topMvpPlayerId = topMvp
        )
    }

    fun computeTournamentStandings(
        tournament: TournamentEntity,
        players: List<PlayerEntity>,
        matches: List<MatchEntity>,
        deliveries: List<DeliveryEntity>
    ): List<TeamStandingRow> {
        val teamIds = tournament.teamIdsCsv.split(',').filter { it.isNotBlank() }
        val playersMap = players.associateBy { it.id }
        val deliveriesByMatch = deliveries.groupBy { it.matchId }

        data class StandAcc(
            val teamId: String,
            var played: Int = 0,
            var won: Int = 0,
            var lost: Int = 0,
            var tied: Int = 0,
            var points: Int = 0,
            var runsFor: Int = 0,
            var oversFor: Double = 0.0,
            var runsAgainst: Int = 0,
            var oversAgainst: Double = 0.0
        )

        val rows = teamIds.associateWith { StandAcc(it) }.toMutableMap()
        val tourMatches = matches.filter {
            it.tournamentId == tournament.id && it.status == MatchStatus.COMPLETED
        }

        for (m in tourMatches) {
            val md = deliveriesByMatch[m.id].orEmpty()
            val s1 = computeInningsSummary(
                1, m.innings1BattingTeamId, m.innings1BowlingTeamId,
                md.filter { it.inningsNumber == 1 }, playersMap
            )
            val s2 = computeInningsSummary(
                2, m.innings2BattingTeamId, m.innings2BowlingTeamId,
                md.filter { it.inningsNumber == 2 }, playersMap
            )

            val t1 = rows.getOrPut(s1.battingTeamId) { StandAcc(s1.battingTeamId) }
            val t2 = rows.getOrPut(s2.battingTeamId) { StandAcc(s2.battingTeamId) }

            t1.played += 1
            t2.played += 1

            val o1 = if (s1.wickets >= 10) m.oversLimit.toDouble() else s1.legalBalls / 6.0
            val o2 = if (s2.wickets >= 10) m.oversLimit.toDouble() else s2.legalBalls / 6.0

            t1.runsFor += s1.totalRuns; t1.oversFor += o1.coerceAtLeast(0.1)
            t1.runsAgainst += s2.totalRuns; t1.oversAgainst += o2.coerceAtLeast(0.1)
            t2.runsFor += s2.totalRuns; t2.oversFor += o2.coerceAtLeast(0.1)
            t2.runsAgainst += s1.totalRuns; t2.oversAgainst += o1.coerceAtLeast(0.1)

            when (m.winnerTeamId) {
                t1.teamId -> { t1.won += 1; t1.points += 2; t2.lost += 1 }
                t2.teamId -> { t2.won += 1; t2.points += 2; t1.lost += 1 }
                else -> { t1.tied += 1; t2.tied += 1; t1.points += 1; t2.points += 1 }
            }
        }

        return rows.values.map { r ->
            val nrr = (r.runsFor / r.oversFor.coerceAtLeast(1.0)) -
                (r.runsAgainst / r.oversAgainst.coerceAtLeast(1.0))
            TeamStandingRow(
                teamId = r.teamId,
                played = r.played,
                won = r.won,
                lost = r.lost,
                tied = r.tied,
                points = r.points,
                netRunRate = nrr
            )
        }.sortedWith(compareByDescending<TeamStandingRow> { it.points }.thenByDescending { it.netRunRate })
    }
}
