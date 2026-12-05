package com.hopster.arcade.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.hopster.arcade.R
import com.hopster.arcade.data.PlayerState
import com.hopster.arcade.play.PlayGamesUiState
import com.hopster.arcade.ui.components.BackChip
import com.hopster.arcade.ui.components.GardenScreen
import com.hopster.arcade.ui.components.GlassPanel
import com.hopster.arcade.ui.components.ScreenTitle
import com.hopster.arcade.ui.components.TonalTile
import com.hopster.arcade.ui.theme.Orange
import com.hopster.arcade.ui.theme.Seed

@Composable
fun LeaderboardScreen(
    player: PlayerState,
    playState: PlayGamesUiState,
    onBack: () -> Unit,
    onPlayGames: () -> Unit,
) {
    GardenScreen(
        topBar = { BackChip(onBack) },
    ) {
        Spacer(Modifier.height(52.dp))
        ScreenTitle(stringResource(R.string.highest_flight), "${stringResource(R.string.best)} ${player.best}")
        GlassPanel(Modifier.fillMaxWidth()) {
            TonalTile(
                text = stringResource(R.string.open_play_panel),
                onClick = onPlayGames,
                enabled = playState.signedIn,
                modifier = Modifier.fillMaxWidth(),
            )
            if (player.localBoard.isEmpty()) {
                Text(stringResource(R.string.local_only), style = MaterialTheme.typography.bodyMedium)
            } else {
                player.localBoard.forEachIndexed { index, row ->
                    val bg = when (index) {
                        0 -> Seed.copy(alpha = 0.28f)
                        1 -> MaterialTheme.colorScheme.surfaceVariant
                        2 -> Orange.copy(alpha = 0.16f)
                        else -> MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f)
                    }
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(bg)
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("${index + 1}  ${row.first}", style = MaterialTheme.typography.titleMedium)
                        Text("${row.second}", style = MaterialTheme.typography.titleMedium)
                    }
                }
            }
        }
        Spacer(Modifier.height(16.dp))
    }
}
