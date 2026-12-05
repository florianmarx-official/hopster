package com.hopster.arcade.play

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.hopster.arcade.BuildConfig
import com.hopster.arcade.R
import com.google.android.gms.games.PlayGames
import com.google.android.gms.games.PlayGamesSdk
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

enum class PlayConnect {
    Idle,
    Connecting,
    Connected,
    SignedOut,
    Unavailable,
}

data class PlayGamesUiState(
    val configured: Boolean = false,
    val signedIn: Boolean = false,
    val connecting: Boolean = false,
    val displayName: String? = null,
    val status: PlayConnect = PlayConnect.Unavailable,
)

class PlayGamesFacade(private val appContext: Context) {
    private val _state = MutableStateFlow(
        PlayGamesUiState(configured = configured()),
    )
    val state: StateFlow<PlayGamesUiState> = _state
    private val main = Handler(Looper.getMainLooper())
    private var timeout: Runnable? = null

    private fun configured(): Boolean {
        if (BuildConfig.PLAY_GAMES_ENABLED) return true
        val id = runCatching { appContext.getString(R.string.game_services_project_id).trim() }.getOrDefault("")
        return id.length >= 6 && id.all { it.isDigit() } && !id.startsWith("0000")
    }

    fun initializeSdk() {
        if (!configured()) {
            _state.value = PlayGamesUiState(configured = false, status = PlayConnect.Unavailable)
            return
        }
        try {
            PlayGamesSdk.initialize(appContext)
            _state.value = PlayGamesUiState(configured = true, status = PlayConnect.Idle)
        } catch (error: Exception) {
            Log.w(TAG, "Play Games init skipped", error)
            _state.value = PlayGamesUiState(configured = false, status = PlayConnect.Unavailable)
        }
    }

    /** Silent check only — never auto-prompt, never block the home/play UI. */
    fun signInOnStart(activity: Activity) {
        if (!configured()) {
            _state.value = PlayGamesUiState(configured = false, status = PlayConnect.Unavailable)
            return
        }
        markConnecting()
        armTimeout(SILENT_TIMEOUT_MS)
        try {
            val client = PlayGames.getGamesSignInClient(activity)
            client.isAuthenticated.addOnCompleteListener { task ->
                val ok = runCatching { task.isSuccessful && task.result.isAuthenticated }.getOrDefault(false)
                if (ok) {
                    cancelTimeout()
                    refreshPlayer(activity)
                } else {
                    cancelTimeout()
                    _state.value = _state.value.copy(
                        connecting = false,
                        signedIn = false,
                        status = PlayConnect.SignedOut,
                    )
                }
            }
        } catch (error: Exception) {
            Log.w(TAG, "Silent sign-in skipped", error)
            cancelTimeout()
            _state.value = PlayGamesUiState(configured = true, status = PlayConnect.Unavailable)
        }
    }

    fun promptSignIn(activity: Activity) {
        if (!configured()) {
            _state.value = PlayGamesUiState(configured = false, status = PlayConnect.Unavailable)
            return
        }
        markConnecting()
        armTimeout(PROMPT_TIMEOUT_MS)
        try {
            PlayGames.getGamesSignInClient(activity).signIn().addOnCompleteListener { sign ->
                val signed = runCatching { sign.isSuccessful && sign.result.isAuthenticated }.getOrDefault(false)
                if (signed) {
                    cancelTimeout()
                    refreshPlayer(activity)
                } else {
                    cancelTimeout()
                    _state.value = _state.value.copy(
                        connecting = false,
                        signedIn = false,
                        status = PlayConnect.SignedOut,
                    )
                }
            }
        } catch (error: Exception) {
            Log.w(TAG, "Prompt sign-in skipped", error)
            cancelTimeout()
            _state.value = _state.value.copy(
                connecting = false,
                signedIn = false,
                status = PlayConnect.SignedOut,
            )
        }
    }

    fun submitScore(activity: Activity, score: Long) {
        if (!_state.value.signedIn) return
        val id = activity.getString(R.string.leaderboard_highest_climb)
        if (id.contains("PLACEHOLDER") || id.isBlank()) return
        try {
            PlayGames.getLeaderboardsClient(activity).submitScore(id, score)
        } catch (error: Exception) {
            Log.w(TAG, "submitScore", error)
        }
    }

    fun unlock(activity: Activity, achievementKey: String) {
        if (!_state.value.signedIn) return
        val resId = ACHIEVEMENT_RES[achievementKey] ?: return
        val id = activity.getString(resId)
        if (id.startsWith("ACH_") || id.isBlank()) return
        try {
            PlayGames.getAchievementsClient(activity).unlock(id)
        } catch (error: Exception) {
            Log.w(TAG, "unlock $achievementKey", error)
        }
    }

    fun openLeaderboards(activity: Activity) {
        if (!tryOfficial(activity) { act ->
                val id = act.getString(R.string.leaderboard_highest_climb)
                val client = PlayGames.getLeaderboardsClient(act)
                if (!id.startsWith("HIGHEST")) client.getLeaderboardIntent(id)
                else client.allLeaderboardsIntent
            }
        ) {
            openPlayGamesApp(activity)
        }
    }

    fun openAchievements(activity: Activity) {
        if (!tryOfficial(activity) { PlayGames.getAchievementsClient(it).achievementsIntent }) {
            openPlayGamesApp(activity)
        }
    }

    fun openPlayGamesPanel(activity: Activity) {
        if (!tryOfficial(activity) { PlayGames.getAchievementsClient(it).achievementsIntent }) {
            openPlayGamesApp(activity)
        }
    }

    private fun tryOfficial(activity: Activity, intent: (Activity) -> com.google.android.gms.tasks.Task<Intent>): Boolean {
        if (!_state.value.signedIn) return false
        return try {
            intent(activity).addOnSuccessListener { activity.startActivity(it) }
            true
        } catch (error: Exception) {
            Log.w(TAG, "official UI", error)
            false
        }
    }

    private fun openPlayGamesApp(activity: Activity) {
        try {
            val launch = activity.packageManager.getLaunchIntentForPackage("com.google.android.play.games")
            if (launch != null) activity.startActivity(launch)
        } catch (error: Exception) {
            Log.w(TAG, "Play Games app missing", error)
        }
    }

    private fun refreshPlayer(activity: Activity) {
        try {
            PlayGames.getPlayersClient(activity).currentPlayer.addOnSuccessListener { player ->
                _state.value = PlayGamesUiState(
                    configured = true,
                    signedIn = true,
                    connecting = false,
                    displayName = player.displayName,
                    status = PlayConnect.Connected,
                )
            }.addOnFailureListener {
                _state.value = PlayGamesUiState(
                    configured = true,
                    signedIn = true,
                    connecting = false,
                    displayName = null,
                    status = PlayConnect.Connected,
                )
            }
        } catch (error: Exception) {
            _state.value = PlayGamesUiState(
                configured = true,
                signedIn = true,
                connecting = false,
                status = PlayConnect.Connected,
            )
        }
    }

    private fun markConnecting() {
        _state.value = _state.value.copy(
            configured = true,
            connecting = true,
            status = PlayConnect.Connecting,
        )
    }

    private fun armTimeout(ms: Long) {
        cancelTimeout()
        val run = Runnable {
            if (!_state.value.signedIn) {
                _state.value = _state.value.copy(
                    connecting = false,
                    signedIn = false,
                    status = if (_state.value.configured) PlayConnect.SignedOut else PlayConnect.Unavailable,
                )
            }
        }
        timeout = run
        main.postDelayed(run, ms)
    }

    private fun cancelTimeout() {
        timeout?.let { main.removeCallbacks(it) }
        timeout = null
    }

    companion object {
        private const val TAG = "HopsterPGS"
        private const val SILENT_TIMEOUT_MS = 8_000L
        private const val PROMPT_TIMEOUT_MS = 10_000L
        val ACHIEVEMENT_RES = mapOf(
            "federstart" to R.string.achievement_federstart,
            "blattwind" to R.string.achievement_blattwind,
            "jar" to R.string.achievement_jar,
            "mooskick" to R.string.achievement_mooskick,
            "dornenpass" to R.string.achievement_dornenpass,
            "federkern" to R.string.achievement_federkern,
            "dauerflug" to R.string.achievement_dauerflug,
            "gipfel" to R.string.achievement_gipfel,
        )
    }
}
