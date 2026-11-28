package com.cricnexa.app.util

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import androidx.core.content.FileProvider
import com.cricnexa.app.data.model.PlayerCareerStats
import com.cricnexa.app.data.model.PlayerEntity
import com.cricnexa.app.data.model.TeamEntity
import java.io.File
import java.io.FileOutputStream

object ReportExporter {

    fun shareSummaryText(context: Context, title: String, body: String) {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, title)
            putExtra(Intent.EXTRA_TEXT, body)
        }
        context.startActivity(Intent.createChooser(intent, "Share via CRICNEXA"))
    }

    fun exportLeaderboardPdf(
        context: Context,
        players: List<PlayerEntity>,
        teamsMap: Map<String, TeamEntity>,
        careers: Map<String, PlayerCareerStats>
    ) {
        val reportsDir = File(context.cacheDir, "reports").apply { mkdirs() }
        val outFile = File(reportsDir, "cricnexa-analytics-report.pdf")

        val doc = PdfDocument()
        val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
        val page = doc.startPage(pageInfo)
        val canvas = page.canvas

        val titlePaint = Paint().apply {
            color = Color.rgb(16, 185, 129)
            textSize = 18f
            isFakeBoldText = true
        }
        val bodyPaint = Paint().apply {
            color = Color.rgb(20, 30, 48)
            textSize = 11f
        }
        val headerPaint = Paint().apply {
            color = Color.rgb(15, 23, 42)
            textSize = 11f
            isFakeBoldText = true
        }

        canvas.drawText("CRICNEXA — Performance & Analytics Report", 36f, 44f, titlePaint)
        canvas.drawText("Every Run. Every Wicket. Every Record.", 36f, 62f, bodyPaint)
        canvas.drawText("Player | Team | Mat | Runs | Avg | SR | Wkts | Econ | MVP", 36f, 94f, headerPaint)

        var y = 116f
        val sorted = players.sortedByDescending { careers[it.id]?.mvpPoints ?: 0 }.take(24)
        for (p in sorted) {
            val c = careers[p.id] ?: continue
            val team = teamsMap[p.teamId]?.shortName ?: "CLB"
            val line = "${p.name} ($team) | ${c.matches} | ${c.runs} | " +
                "${"%.1f".format(c.battingAverage)} | ${"%.1f".format(c.strikeRate)} | " +
                "${c.wickets} | ${"%.2f".format(c.economy)} | ${c.mvpPoints}"
            canvas.drawText(line, 36f, y, bodyPaint)
            y += 22f
            if (y > 800f) break
        }
        doc.finishPage(page)

        FileOutputStream(outFile).use { doc.writeTo(it) }
        doc.close()

        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            outFile
        )
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(shareIntent, "Export CRICNEXA PDF Report"))
    }

    fun exportCsvReport(
        context: Context,
        players: List<PlayerEntity>,
        teamsMap: Map<String, TeamEntity>,
        careers: Map<String, PlayerCareerStats>
    ) {
        val reportsDir = File(context.cacheDir, "reports").apply { mkdirs() }
        val outFile = File(reportsDir, "cricnexa-stats.csv")
        val sb = StringBuilder("Player,Team,Role,Matches,Runs,Average,StrikeRate,Wickets,Economy,Catches,MVP\n")
        for (p in players) {
            val c = careers[p.id] ?: continue
            val team = teamsMap[p.teamId]?.shortName ?: "CLB"
            sb.append(
                "\"${p.name}\",$team,${p.role.label},${c.matches},${c.runs}," +
                    "${"%.2f".format(c.battingAverage)},${"%.2f".format(c.strikeRate)}," +
                    "${c.wickets},${"%.2f".format(c.economy)},${c.catches},${c.mvpPoints}\n"
            )
        }
        outFile.writeText(sb.toString())

        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            outFile
        )
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "text/csv"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(shareIntent, "Export CRICNEXA CSV"))
    }
}
