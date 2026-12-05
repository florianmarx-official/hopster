package com.hopster.arcade.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.hopster.arcade.R
import com.hopster.arcade.ui.theme.LocalDarkGarden
import com.hopster.arcade.ui.theme.Moss
import com.hopster.arcade.ui.theme.MossDeep
import com.hopster.arcade.ui.theme.NightHill
import com.hopster.arcade.ui.theme.NightSky
import com.hopster.arcade.ui.theme.Paper
import com.hopster.arcade.ui.theme.Seed
import com.hopster.arcade.ui.theme.SkyGold

private val PanelShape = RoundedCornerShape(28.dp)
private val PillShape = RoundedCornerShape(999.dp)

@Composable
fun GardenBackdrop(modifier: Modifier = Modifier) {
    val dark = LocalDarkGarden.current
    Canvas(modifier.fillMaxSize()) {
        val w = size.width
        val h = size.height
        drawRect(
            brush = if (dark) {
                Brush.verticalGradient(
                    0f to Color(0xFF15243A),
                    0.32f to Color(0xFF102418),
                    0.62f to Color(0xFF0C1C14),
                    1f to NightSky,
                )
            } else {
                Brush.verticalGradient(
                    0f to SkyGold,
                    0.28f to Color(0xFFE8B84A),
                    0.58f to Color(0xFF7A9A4A),
                    1f to MossDeep,
                )
            },
        )
        for (i in 0..4) {
            val path = Path()
            val baseY = h * (0.38f + i * 0.12f)
            path.moveTo(-20f, h + 20f)
            path.lineTo(-20f, baseY)
            var x = -20f
            var k = 0
            while (x < w + 80f) {
                val rise = 22f + ((i * 19 + k * 11) % 46)
                path.quadraticTo(x + 36f, baseY - rise, x + 72f, baseY + 8f)
                x += 72f
                k++
            }
            path.lineTo(w + 20f, h + 20f)
            path.close()
            drawPath(
                path,
                (if (dark) NightHill else Color(0xFF1E3A2A)).copy(alpha = 0.22f + i * 0.10f),
                style = Fill,
            )
        }
        for (i in 0 until 20) {
            val fx = ((i * 97) % 1000) / 1000f * w
            val fy = ((i * 53) % 1000) / 1000f * h * 0.62f
            drawCircle(
                color = Color(0xFFFFEC8C).copy(alpha = (if (dark) 0.42f else 0.28f) + (i % 5) * 0.08f),
                radius = 3.2f + (i % 3),
                center = Offset(fx, fy),
            )
        }
        drawRect(
            brush = Brush.verticalGradient(
                0.5f to Color.Transparent,
                1f to if (dark) Color(0xE007110D) else Color(0xE014261C),
            ),
        )
    }
}

@Composable
fun GlassPanel(
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    val cs = MaterialTheme.colorScheme
    CompositionLocalProvider(LocalContentColor provides cs.onSurface) {
        Column(
            modifier
                .clip(PanelShape)
                .background(cs.surface)
                .border(1.dp, cs.outline.copy(alpha = 0.35f), PanelShape)
                .padding(horizontal = 20.dp, vertical = 18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            content = content,
        )
    }
}

@Composable
fun PlayCta(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Button(
        onClick = onClick,
        modifier = modifier
            .fillMaxWidth()
            .height(56.dp)
            .shadow(16.dp, PillShape),
        shape = PillShape,
        colors = ButtonDefaults.buttonColors(
            containerColor = Moss,
            contentColor = Paper,
        ),
    ) {
        Text(text, style = MaterialTheme.typography.titleLarge)
    }
}

@Composable
fun StatChip(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    seed: Boolean = false,
) {
    val cs = MaterialTheme.colorScheme
    Column(
        modifier
            .clip(RoundedCornerShape(16.dp))
            .background(if (seed) Seed.copy(alpha = 0.22f) else cs.surfaceVariant.copy(alpha = 0.92f))
            .padding(horizontal = 12.dp, vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(label.uppercase(), style = MaterialTheme.typography.labelSmall, color = cs.onSurfaceVariant)
        Spacer(Modifier.height(2.dp))
        Text(
            value,
            style = MaterialTheme.typography.titleLarge,
            color = if (seed) Color(0xFFB36A12) else cs.onSurface,
        )
    }
}

@Composable
fun GardenScreen(
    modifier: Modifier = Modifier,
    scrollable: Boolean = true,
    topBar: @Composable BoxScope.() -> Unit = {},
    content: @Composable ColumnScope.() -> Unit,
) {
    Box(modifier.fillMaxSize()) {
        GardenBackdrop()
        Column(
            Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .then(if (scrollable) Modifier.verticalScroll(rememberScrollState()) else Modifier)
                .padding(horizontal = 20.dp, vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
            content = content,
        )
        Box(
            Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 8.dp, vertical = 4.dp),
            content = topBar,
        )
    }
}

@Composable
fun BackChip(onBack: () -> Unit, modifier: Modifier = Modifier) {
    val cs = MaterialTheme.colorScheme
    FilledTonalIconButton(
        onClick = onBack,
        modifier = modifier,
        colors = IconButtonDefaults.filledTonalIconButtonColors(
            containerColor = cs.surface.copy(alpha = 0.88f),
            contentColor = cs.onSurface,
        ),
    ) {
        Icon(Icons.AutoMirrored.Filled.ArrowBack, stringResource(R.string.home))
    }
}

@Composable
fun ScreenTitle(text: String, kicker: String? = null) {
    val title = MaterialTheme.colorScheme.onBackground
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        if (kicker != null) {
            Text(
                kicker.uppercase(),
                style = MaterialTheme.typography.labelLarge,
                color = title.copy(alpha = 0.86f),
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(4.dp))
        }
        Text(
            text,
            style = MaterialTheme.typography.displaySmall,
            color = title,
            textAlign = TextAlign.Center,
        )
    }
}

@Composable
fun TonalTile(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: (@Composable RowScope.() -> Unit)? = null,
) {
    val cs = MaterialTheme.colorScheme
    FilledTonalButton(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.height(56.dp),
        shape = RoundedCornerShape(18.dp),
        colors = ButtonDefaults.filledTonalButtonColors(
            containerColor = cs.surfaceVariant.copy(alpha = 0.92f),
            contentColor = cs.onSurface,
        ),
    ) {
        if (icon != null) {
            icon()
            Spacer(Modifier.width(8.dp))
        }
        Text(text)
    }
}
