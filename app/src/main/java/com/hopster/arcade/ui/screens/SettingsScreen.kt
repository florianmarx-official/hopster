package com.hopster.arcade.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.hopster.arcade.BuildConfig
import com.hopster.arcade.R
import com.hopster.arcade.data.PlayerState
import com.hopster.arcade.play.PlayConnect
import com.hopster.arcade.play.PlayGamesUiState
import com.hopster.arcade.ui.components.BackChip
import com.hopster.arcade.ui.components.GardenScreen
import com.hopster.arcade.ui.components.GlassPanel
import com.hopster.arcade.ui.components.ScreenTitle
import com.hopster.arcade.ui.components.TonalTile
import com.hopster.arcade.ui.theme.Moss

@Composable
fun SettingsScreen(
    player: PlayerState,
    playState: PlayGamesUiState,
    onBack: () -> Unit,
    onPrivacy: () -> Unit,
    onImprint: () -> Unit,
    onSignIn: () -> Unit,
    onPlayPanel: () -> Unit,
    onAchievements: () -> Unit,
    onToggleMute: () -> Unit,
    onLang: (String) -> Unit,
    onNickname: (String) -> Unit,
    onToggleDark: () -> Unit,
) {
    var nick by remember { mutableStateOf(player.nickname) }
    LaunchedEffect(player.nickname) { nick = player.nickname }
    val playLabel = when {
        playState.status == PlayConnect.Connecting || playState.connecting -> stringResource(R.string.play_connecting)
        playState.signedIn || playState.status == PlayConnect.Connected ->
            playState.displayName?.let { stringResource(R.string.signed_in, it) }
                ?: stringResource(R.string.play_connected)
        playState.configured -> stringResource(R.string.sign_in)
        else -> stringResource(R.string.play_unavailable)
    }
    GardenScreen(
        topBar = { BackChip(onBack) },
    ) {
        Spacer(Modifier.height(52.dp))
        ScreenTitle(stringResource(R.string.settings), "Hopster ${BuildConfig.VERSION_NAME}")
        GlassPanel(Modifier.fillMaxWidth()) {
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(stringResource(R.string.sound), style = MaterialTheme.typography.titleMedium)
                Switch(checked = !player.muted, onCheckedChange = { onToggleMute() })
            }
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(stringResource(R.string.dark_mode), style = MaterialTheme.typography.titleMedium)
                Switch(checked = player.dark, onCheckedChange = { onToggleDark() })
            }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                TonalTile(
                    text = stringResource(R.string.german),
                    onClick = { onLang("de") },
                    enabled = player.lang != "de",
                    modifier = Modifier.weight(1f),
                )
                TonalTile(
                    text = stringResource(R.string.english),
                    onClick = { onLang("en") },
                    enabled = player.lang != "en",
                    modifier = Modifier.weight(1f),
                )
            }
            OutlinedTextField(
                value = nick,
                onValueChange = {
                    nick = it.take(20)
                    onNickname(it)
                },
                label = { Text(stringResource(R.string.nickname)) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            TonalTile(playLabel, onSignIn, Modifier.fillMaxWidth())
            TonalTile(stringResource(R.string.play_games), onPlayPanel, Modifier.fillMaxWidth())
            TonalTile(stringResource(R.string.achievements), onAchievements, Modifier.fillMaxWidth())
            TonalTile(stringResource(R.string.privacy), onPrivacy, Modifier.fillMaxWidth())
            TonalTile(stringResource(R.string.imprint), onImprint, Modifier.fillMaxWidth())
            Text(
                "Hopster ${BuildConfig.VERSION_NAME}",
                style = MaterialTheme.typography.labelLarge,
                color = Moss,
            )
        }
        Spacer(Modifier.height(16.dp))
    }
}
