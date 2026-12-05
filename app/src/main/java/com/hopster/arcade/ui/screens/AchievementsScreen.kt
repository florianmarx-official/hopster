package com.hopster.arcade.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.outlined.Circle
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.hopster.arcade.R
import com.hopster.arcade.ui.components.BackChip
import com.hopster.arcade.ui.components.GardenScreen
import com.hopster.arcade.ui.components.GlassPanel
import com.hopster.arcade.ui.components.ScreenTitle
import com.hopster.arcade.ui.components.TonalTile
import com.hopster.arcade.ui.theme.Moss
import com.hopster.arcade.ui.theme.Seed

private data class AchDef(val id: String, val title: Int, val detail: Int)

private val CATALOG = listOf(
    AchDef("federstart", R.string.ach_federstart, R.string.ach_federstart_d),
    AchDef("blattwind", R.string.ach_blattwind, R.string.ach_blattwind_d),
    AchDef("jar", R.string.ach_jar, R.string.ach_jar_d),
    AchDef("mooskick", R.string.ach_mooskick, R.string.ach_mooskick_d),
    AchDef("dornenpass", R.string.ach_dornenpass, R.string.ach_dornenpass_d),
    AchDef("federkern", R.string.ach_federkern, R.string.ach_federkern_d),
    AchDef("dauerflug", R.string.ach_dauerflug, R.string.ach_dauerflug_d),
    AchDef("gipfel", R.string.ach_gipfel, R.string.ach_gipfel_d),
)

@Composable
fun AchievementsScreen(
    unlocked: Set<String>,
    onBack: () -> Unit,
    onPlayGames: () -> Unit,
) {
    GardenScreen(
        topBar = { BackChip(onBack) },
    ) {
        Spacer(Modifier.height(52.dp))
        ScreenTitle(stringResource(R.string.achievements))
        GlassPanel(Modifier.fillMaxWidth()) {
            TonalTile(stringResource(R.string.open_play_panel), onPlayGames, Modifier.fillMaxWidth())
            CATALOG.forEach { ach ->
                val done = ach.id in unlocked
                Row(
                    Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(
                            if (done) Seed.copy(alpha = 0.22f)
                            else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.85f),
                        )
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        if (done) Icons.Filled.CheckCircle else Icons.Outlined.Circle,
                        contentDescription = null,
                        tint = if (done) Moss else Moss.copy(alpha = 0.4f),
                    )
                    androidx.compose.foundation.layout.Column(Modifier.weight(1f)) {
                        Text(stringResource(ach.title), style = MaterialTheme.typography.titleMedium)
                        Text(stringResource(ach.detail), style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
        Spacer(Modifier.height(16.dp))
    }
}
