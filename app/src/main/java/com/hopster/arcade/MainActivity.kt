package com.hopster.arcade

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.hopster.arcade.data.PlayerPrefs
import com.hopster.arcade.ui.HopsterRoot
import com.hopster.arcade.ui.theme.HopsterTheme

class MainActivity : ComponentActivity() {
    private val prefs by lazy { PlayerPrefs(this) }

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val play = (application as HopsterApp).playGames
        play.signInOnStart(this)
        setContent {
            val player by prefs.state.collectAsState(initial = com.hopster.arcade.data.PlayerState())
            HopsterTheme(darkTheme = player.dark) {
                val playState by play.state.collectAsState()
                HopsterRoot(
                    prefs = prefs,
                    playGames = play,
                    playState = playState,
                    activity = this,
                    player = player,
                )
            }
        }
    }
}
