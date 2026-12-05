package com.hopster.arcade.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.hopster.arcade.R
import com.hopster.arcade.data.PlayerState
import com.hopster.arcade.ui.components.GardenScreen
import com.hopster.arcade.ui.components.GlassPanel
import com.hopster.arcade.ui.components.PlayCta
import com.hopster.arcade.ui.components.ScreenTitle
import com.hopster.arcade.ui.components.StatChip
import com.hopster.arcade.ui.components.TonalTile


@Composable
fun GameOverScreen(
    player: PlayerState,
    onAgain: () -> Unit,
    onHome: () -> Unit,
    onBoard: () -> Unit,
) {
    GardenScreen {
        Spacer(Modifier.height(36.dp))
        ScreenTitle(
            text = "${player.lastScore}",
            kicker = stringResource(if (player.lastNewBest) R.string.new_best else R.string.game_over),
        )
        Text(
            "${stringResource(R.string.height)} ${stringResource(R.string.meters_fmt, player.lastMeters)}",
            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.9f),
            style = MaterialTheme.typography.titleMedium,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
        GlassPanel(Modifier.fillMaxWidth()) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatChip(
                    label = stringResource(R.string.best),
                    value = "${player.best}",
                    modifier = Modifier.weight(1f),
                )
                StatChip(
                    label = stringResource(R.string.coins),
                    value = "${player.coins}",
                    modifier = Modifier.weight(1f),
                    seed = true,
                )
            }
            Text("${stringResource(R.string.run_seeds)} ${player.lastRunCoins}")
            PlayCta(stringResource(R.string.again), onAgain)
            TonalTile(stringResource(R.string.leaderboard), onBoard, Modifier.fillMaxWidth())
            TonalTile(stringResource(R.string.home), onHome, Modifier.fillMaxWidth())
        }
        Spacer(Modifier.height(16.dp))
    }
}
