package com.hopster.arcade.ui

import android.app.Activity
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.hopster.arcade.R
import com.hopster.arcade.data.PlayerPrefs
import com.hopster.arcade.data.PlayerState
import com.hopster.arcade.play.PlayGamesFacade
import com.hopster.arcade.play.PlayGamesUiState
import com.hopster.arcade.ui.screens.AchievementsScreen
import com.hopster.arcade.ui.screens.GameOverScreen
import com.hopster.arcade.ui.screens.HomeScreen
import com.hopster.arcade.ui.screens.LeaderboardScreen
import com.hopster.arcade.ui.screens.LegalScreen
import com.hopster.arcade.ui.screens.PlayScreen
import com.hopster.arcade.ui.screens.SettingsScreen
import com.hopster.arcade.ui.screens.ShopScreen
import kotlinx.coroutines.launch

object Routes {
    const val HOME = "home"
    const val PLAY = "play"
    const val OVER = "over"
    const val BOARD = "board"
    const val SHOP = "shop"
    const val ACHIEVEMENTS = "achievements"
    const val SETTINGS = "settings"
    const val PRIVACY = "privacy"
    const val IMPRINT = "imprint"
}

@Composable
fun HopsterRoot(
    prefs: PlayerPrefs,
    playGames: PlayGamesFacade,
    playState: PlayGamesUiState,
    activity: Activity,
    player: PlayerState,
) {
    val nav = rememberNavController()
    val scope = rememberCoroutineScope()
    var shopNote by remember { mutableStateOf("") }
    LaunchedEffect(Unit) { prefs.ensureDebugSeeds() }
    val needCoins = stringResource(R.string.need_coins)
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        NavHost(navController = nav, startDestination = Routes.HOME) {
            composable(Routes.HOME) {
                HomeScreen(
                    best = player.best,
                    coins = player.coins,
                    muted = player.muted,
                    onPlay = { nav.navigate(Routes.PLAY) },
                    onShop = {
                        shopNote = ""
                        nav.navigate(Routes.SHOP)
                    },
                    onBoard = { nav.navigate(Routes.BOARD) },
                    onSettings = { nav.navigate(Routes.SETTINGS) },
                    onPlayGames = { playGames.openPlayGamesPanel(activity) },
                    onToggleMute = { scope.launch { prefs.setMuted(!player.muted) } },
                )
            }
            composable(Routes.SHOP) {
                ShopScreen(
                    player = player,
                    note = shopNote,
                    onBack = { nav.popBackStack() },
                    onBuy = { id ->
                        scope.launch {
                            shopNote = if (prefs.buyUpgrade(id)) "" else needCoins
                        }
                    },
                )
            }
            composable(Routes.PLAY) {
                PlayScreen(
                    prefs = prefs,
                    playGames = playGames,
                    activity = activity,
                    player = player,
                    onExit = {
                        nav.popBackStack()
                    },
                    onGameOver = { nav.navigate(Routes.OVER) },
                )
            }
            composable(Routes.OVER) {
                GameOverScreen(
                    player = player,
                    onAgain = {
                        nav.popBackStack(Routes.HOME, inclusive = false)
                        nav.navigate(Routes.PLAY)
                    },
                    onHome = { nav.popBackStack(Routes.HOME, inclusive = false) },
                    onBoard = { nav.navigate(Routes.BOARD) },
                )
            }
            composable(Routes.BOARD) {
                LeaderboardScreen(
                    player = player,
                    playState = playState,
                    onBack = { nav.popBackStack() },
                    onPlayGames = { playGames.openLeaderboards(activity) },
                )
            }
            composable(Routes.ACHIEVEMENTS) {
                AchievementsScreen(
                    unlocked = player.unlocked,
                    onBack = { nav.popBackStack() },
                    onPlayGames = { playGames.openAchievements(activity) },
                )
            }
            composable(Routes.SETTINGS) {
                SettingsScreen(
                    player = player,
                    playState = playState,
                    onBack = { nav.popBackStack() },
                    onPrivacy = { nav.navigate(Routes.PRIVACY) },
                    onImprint = { nav.navigate(Routes.IMPRINT) },
                    onSignIn = { playGames.promptSignIn(activity) },
                    onPlayPanel = { playGames.openPlayGamesPanel(activity) },
                    onAchievements = { nav.navigate(Routes.ACHIEVEMENTS) },
                    onToggleMute = { scope.launch { prefs.setMuted(!player.muted) } },
                    onLang = { lang -> scope.launch { prefs.setLang(lang) } },
                    onNickname = { nick -> scope.launch { prefs.setNickname(nick) } },
                    onToggleDark = { scope.launch { prefs.setDark(!player.dark) } },
                )
            }
            composable(Routes.PRIVACY) {
                LegalScreen(kind = "privacy", onBack = { nav.popBackStack() })
            }
            composable(Routes.IMPRINT) {
                LegalScreen(kind = "imprint", onBack = { nav.popBackStack() })
            }
        }
    }
}
