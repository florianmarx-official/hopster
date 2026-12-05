package com.hopster.arcade.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Leaderboard
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.hopster.arcade.R
import com.hopster.arcade.ui.components.GardenScreen
import com.hopster.arcade.ui.components.GlassPanel
import com.hopster.arcade.ui.components.PlayCta
import com.hopster.arcade.ui.components.StatChip
import com.hopster.arcade.ui.components.TonalTile


@Composable
fun HomeScreen(
    best: Int,
    coins: Int,
    muted: Boolean,
    onPlay: () -> Unit,
    onShop: () -> Unit,
    onBoard: () -> Unit,
    onSettings: () -> Unit,
    onPlayGames: () -> Unit,
    onToggleMute: () -> Unit,
) {
    GardenScreen(
        topBar = {
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
            ) {
                val cs = MaterialTheme.colorScheme
                val colors = IconButtonDefaults.filledTonalIconButtonColors(
                    containerColor = cs.surface.copy(alpha = 0.88f),
                    contentColor = cs.onSurface,
                )
                FilledTonalIconButton(onClick = onToggleMute, colors = colors) {
                    Icon(
                        if (muted) Icons.Default.VolumeOff else Icons.Default.VolumeUp,
                        stringResource(R.string.sound),
                    )
                }
                FilledTonalIconButton(onClick = onPlayGames, colors = colors) {
                    Icon(Icons.Default.SportsEsports, stringResource(R.string.cd_play_games))
                }
                FilledTonalIconButton(onClick = onSettings, colors = colors) {
                    Icon(Icons.Default.Settings, stringResource(R.string.settings))
                }
            }
        },
    ) {
        Spacer(Modifier.height(48.dp))
        Image(
            painterResource(R.drawable.ic_launcher_full),
            contentDescription = null,
            modifier = Modifier.size(148.dp),
        )
        Text(
            stringResource(R.string.tagline).uppercase(),
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.88f),
            textAlign = TextAlign.Center,
        )
        Text(
            stringResource(R.string.home_title),
            style = MaterialTheme.typography.displaySmall,
            color = MaterialTheme.colorScheme.onBackground,
            textAlign = TextAlign.Center,
        )
        GlassPanel(Modifier.fillMaxWidth()) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                StatChip(
                    label = stringResource(R.string.best),
                    value = "$best",
                    modifier = Modifier.weight(1f),
                )
                StatChip(
                    label = stringResource(R.string.coins),
                    value = "$coins",
                    modifier = Modifier.weight(1f),
                    seed = true,
                )
            }
            PlayCta(stringResource(R.string.play), onPlay)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                TonalTile(
                    text = stringResource(R.string.shop),
                    onClick = onShop,
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Default.ShoppingBag, null)
                }
                TonalTile(
                    text = stringResource(R.string.leaderboard),
                    onClick = onBoard,
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Default.Leaderboard, null)
                }
            }
        }
        Spacer(Modifier.height(12.dp))
    }
}
