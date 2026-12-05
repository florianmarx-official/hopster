package com.hopster.arcade.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val Moss = Color(0xFF2F6B4A)
val MossDeep = Color(0xFF14261C)
val NightSky = Color(0xFF07110D)
val NightHill = Color(0xFF0C1C16)
val Paper = Color(0xFFFFF6E6)
val PaperGlass = Color(0xEBFFF6E6)
val PaperDim = Color(0xFFF3E4C4)
val PanelNight = Color(0xFF1A2820)
val PanelNightDim = Color(0xFF24352C)
val Ink = Color(0xFF1A1814)
val InkSoft = Color(0xFF5A5348)
val CreamSoft = Color(0xFFD5CBB8)
val Teal = Color(0xFF1FA89A)
val Orange = Color(0xFFE07A2E)
val Seed = Color(0xFFF0B429)
val SkyGold = Color(0xFFF0C24A)

val LocalDarkGarden = staticCompositionLocalOf { false }

private val LightColors = lightColorScheme(
    primary = Moss,
    onPrimary = Paper,
    primaryContainer = Color(0xFFC8DCC9),
    onPrimaryContainer = MossDeep,
    secondary = Teal,
    onSecondary = Paper,
    tertiary = Orange,
    onTertiary = Ink,
    background = MossDeep,
    onBackground = Paper,
    surface = Paper,
    onSurface = Ink,
    surfaceVariant = PaperDim,
    onSurfaceVariant = InkSoft,
    outline = Color(0xFF7A7264),
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFF7CB392),
    onPrimary = NightSky,
    primaryContainer = Color(0xFF1E3A2A),
    onPrimaryContainer = Paper,
    secondary = Teal,
    onSecondary = NightSky,
    tertiary = Orange,
    onTertiary = Paper,
    background = NightSky,
    onBackground = Paper,
    surface = PanelNight,
    onSurface = Paper,
    surfaceVariant = PanelNightDim,
    onSurfaceVariant = CreamSoft,
    outline = Color(0xFF6B7A70),
)

private val rounded = FontFamily.SansSerif

private val HopsterTypography = Typography(
    displayLarge = TextStyle(fontFamily = rounded, fontWeight = FontWeight.SemiBold, fontSize = 52.sp, letterSpacing = (-1).sp),
    displaySmall = TextStyle(fontFamily = rounded, fontWeight = FontWeight.SemiBold, fontSize = 40.sp, letterSpacing = (-1).sp),
    headlineMedium = TextStyle(fontFamily = rounded, fontWeight = FontWeight.SemiBold, fontSize = 28.sp),
    titleLarge = TextStyle(fontFamily = rounded, fontWeight = FontWeight.SemiBold, fontSize = 22.sp),
    titleMedium = TextStyle(fontFamily = rounded, fontWeight = FontWeight.SemiBold, fontSize = 18.sp),
    bodyLarge = TextStyle(fontFamily = rounded, fontSize = 16.sp, lineHeight = 22.sp),
    bodyMedium = TextStyle(fontFamily = rounded, fontSize = 14.sp, lineHeight = 20.sp),
    labelLarge = TextStyle(fontFamily = rounded, fontWeight = FontWeight.SemiBold, fontSize = 16.sp, letterSpacing = 0.4.sp),
    labelSmall = TextStyle(fontFamily = rounded, fontWeight = FontWeight.Bold, fontSize = 11.sp, letterSpacing = 0.8.sp),
)

@Composable
fun HopsterTheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit,
) {
    CompositionLocalProvider(LocalDarkGarden provides darkTheme) {
        MaterialTheme(
            colorScheme = if (darkTheme) DarkColors else LightColors,
            typography = HopsterTypography,
            content = content,
        )
    }
}
