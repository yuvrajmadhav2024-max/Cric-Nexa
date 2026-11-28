package com.cricnexa.app

import com.cricnexa.app.data.model.DeliveryEntity
import com.cricnexa.app.data.model.ExtraType
import com.cricnexa.app.data.model.MatchEntity
import com.cricnexa.app.data.model.MatchFormat
import com.cricnexa.app.data.model.MatchStatus
import com.cricnexa.app.data.model.PlayerEntity
import com.cricnexa.app.data.model.PlayerRole
import com.cricnexa.app.data.model.TeamEntity
import com.cricnexa.app.data.model.WicketType
import com.cricnexa.app.domain.engine.CricketStatsEngine
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CricketStatsEngineTest {

    @Test
    fun wideAndNoBallDoNotCountAsLegalBalls() {
        assertFalse(CricketStatsEngine.isLegalDelivery(ExtraType.WIDE))
        assertFalse(CricketStatsEngine.isLegalDelivery(ExtraType.NO_BALL))
        assertTrue(CricketStatsEngine.isLegalDelivery(ExtraType.NONE))
        assertTrue(CricketStatsEngine.isLegalDelivery(ExtraType.BYE))
        assertTrue(CricketStatsEngine.isLegalDelivery(ExtraType.LEG_BYE))
    }

    @Test
    fun formatOversHandlesPartialAndCompleteOvers() {
        assertEquals("0.0", CricketStatsEngine.formatOvers(0))
        assertEquals("0.5", CricketStatsEngine.formatOvers(5))
        assertEquals("1.0", CricketStatsEngine.formatOvers(6))
        assertEquals("3.4", CricketStatsEngine.formatOvers(22))
    }

    @Test
    fun inningsSummaryComputesBattingBowlingAndMvp() {
        val teams = listOf(
            TeamEntity("t1", "Strikers", "STK", "City", 0xFF10B981),
            TeamEntity("t2", "Titans", "TTN", "City", 0xFF38BDF8)
        )
        val players = listOf(
            PlayerEntity("p1", "Batter One", 10, 24, "t1", PlayerRole.BATSMAN, "RHB", "RAM"),
            PlayerEntity("p2", "Batter Two", 11, 25, "t1", PlayerRole.BATSMAN, "LHB", "RAM"),
            PlayerEntity("b1", "Bowler One", 99, 26, "t2", PlayerRole.BOWLER, "RHB", "RAF")
        )
        val match = MatchEntity(
            id = "m1",
            title = "Strikers vs Titans",
            format = MatchFormat.T20,
            oversLimit = 20,
            date = "2026-11-28",
            venue = "Arena",
            teamAId = "t1",
            teamBId = "t2",
            status = MatchStatus.COMPLETED,
            winnerTeamId = "t1"
        )
        val deliveries = listOf(
            DeliveryEntity("d1", "m1", 1, 1, 0, 1, "p1", "p2", "b1", 4),
            DeliveryEntity("d2", "m1", 1, 2, 0, 2, "p1", "p2", "b1", 6),
            DeliveryEntity("d3", "m1", 1, 3, 0, 3, "p1", "p2", "b1", 0, ExtraType.WIDE, 1),
            DeliveryEntity("d4", "m1", 1, 4, 0, 3, "p1", "p2", "b1", 0, ExtraType.NONE, 0, WicketType.BOWLED, "p1")
        )

        val summary = CricketStatsEngine.computeInningsSummary(
            1, "t1", "t2", deliveries, players.associateBy { it.id }
        )
        assertEquals(11, summary.totalRuns)
        assertEquals(1, summary.wickets)
        assertEquals(3, summary.legalBalls)
        assertEquals("0.3", summary.oversText)
        assertEquals(1, summary.wides)

        val careers = CricketStatsEngine.computeAllPlayerCareers(players, teams, listOf(match), deliveries)
        val p1 = careers.getValue("p1")
        assertEquals(10, p1.runs)
        assertEquals(3, p1.ballsFaced)
        assertEquals(1, p1.fours)
        assertEquals(1, p1.sixes)

        val b1 = careers.getValue("b1")
        assertEquals(1, b1.wickets)
        assertEquals(11, b1.runsConceded)
    }
}
