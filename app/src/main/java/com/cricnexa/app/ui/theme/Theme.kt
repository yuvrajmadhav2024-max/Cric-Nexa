package com.cricnexa.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object CricNexaColors {
    val DeepBlack = Color(0xFF04070D)
    val Background = Color(0xFF060B14)
    val Surface = Color(0xFF0B1220)
    val SurfaceElevated = Color(0xFF10192B)
    val Border = Color(0x18FFFFFF)
    val Emerald = Color(0xFF10B981)
    val NeonGreen = Color(0xFF34D399)
    val SkyAccent = Color(0xFF38BDF8)
    val AmberAccent = Color(0xFFF59E0B)
    val RoseAlert = Color(0xFFF43F5E)
    val TextPrimary = Color(0xFFF8FAFC)
    val TextSecondary = Color(0xFF94A3B8)
    val TextMuted = Color(0xFF64748B)
}

private val CricNexaDarkColorScheme = darkColorScheme(
    primary = CricNexaColors.Emerald,
    onPrimary = Color(0xFF022C22),
    primaryContainer = Color(0xFF064E3B),
    onPrimaryContainer = CricNexaColors.NeonGreen,
    secondary = CricNexaColors.SkyAccent,
    onSecondary = Color(0xFF082F49),
    tertiary = CricNexaColors.AmberAccent,
    background = CricNexaColors.Background,
    onBackground = CricNexaColors.TextPrimary,
    surface = CricNexaColors.Surface,
    onSurface = CricNexaColors.TextPrimary,
    surfaceVariant = CricNexaColors.SurfaceElevated,
    onSurfaceVariant = CricNexaColors.TextSecondary,
    outline = CricNexaColors.Border,
    error = CricNexaColors.RoseAlert
)

private val CricNexaTypography = Typography(
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 24.sp,
        lineHeight = 30.sp
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 18.sp,
        lineHeight = 24.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 20.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 18.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        lineHeight = 14.sp
    )
)

@Composable
fun CricNexaTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = CricNexaDarkColorScheme,
        typography = CricNexaTypography,
        content = content
    )
}
