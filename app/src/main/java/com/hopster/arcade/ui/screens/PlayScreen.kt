package com.hopster.arcade.ui.screens

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.hopster.arcade.R
import com.hopster.arcade.data.PlayerPrefs
import com.hopster.arcade.data.PlayerState
import com.hopster.arcade.play.PlayGamesFacade
import com.hopster.arcade.ui.theme.MossDeep
import com.hopster.arcade.ui.theme.Paper
import androidx.compose.ui.draw.clip
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONObject

class HopsterJsBridge(
    private val onHud: (JSONObject) -> Unit,
    private val onOver: (JSONObject) -> Unit,
    private val onAchievement: (String) -> Unit,
    private val onPause: () -> Unit,
) {
    @JavascriptInterface
    fun onReady() {
        runCatching { /* game canvas ready */ }
    }

    @JavascriptInterface
    fun onHud(payload: String) {
        runCatching { onHud(JSONObject(payload)) }
    }

    @JavascriptInterface
    fun onGameOver(payload: String) {
        runCatching { onOver(JSONObject(payload)) }
    }

    @JavascriptInterface
    fun onAchievement(id: String) {
        runCatching { onAchievement(id) }
    }

    @JavascriptInterface
    fun onPause() {
        runCatching { onPause() }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun PlayScreen(
    prefs: PlayerPrefs,
    playGames: PlayGamesFacade,
    activity: Activity,
    player: PlayerState,
    onExit: () -> Unit,
    onGameOver: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var webView by remember { mutableStateOf<WebView?>(null) }
    var meters by remember { mutableIntStateOf(0) }
    var score by remember { mutableIntStateOf(0) }
    var style by remember { mutableIntStateOf(0) }
    var paused by remember { mutableStateOf(false) }
    val lang = if (player.lang == "en") "en" else "de"
    val pending = remember { mutableSetOf<String>() }
    val main = remember { Handler(Looper.getMainLooper()) }

    fun eval(js: String) {
        webView?.post { webView?.evaluateJavascript(js, null) }
    }

    BackHandler {
        if (!paused) {
            paused = true
            eval("window.hopster && hopster.pause()")
        } else {
            eval("window.hopster && hopster.toMenu()")
            onExit()
        }
    }

    DisposableEffect(Unit) {
        onDispose { webView?.destroy() }
    }

    Box(Modifier.fillMaxSize()) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { context ->
                    WebView(context).apply {
                        layoutParams = ViewGroup.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT,
                        )
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.allowFileAccess = true
                        settings.mediaPlaybackRequiresUserGesture = false
                        settings.cacheMode = WebSettings.LOAD_DEFAULT
                        settings.useWideViewPort = true
                        settings.loadWithOverviewMode = true
                        isHapticFeedbackEnabled = true
                        webChromeClient = WebChromeClient()
                        val assets = WebViewAssetLoader.Builder()
                            .setDomain("appassets.androidplatform.net")
                            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
                            .build()
                        webViewClient = object : WebViewClientCompat() {
                            override fun shouldInterceptRequest(
                                view: WebView,
                                request: WebResourceRequest,
                            ): WebResourceResponse? = assets.shouldInterceptRequest(request.url)

                            override fun onPageFinished(view: WebView, url: String?) {
                                if (url?.contains("game/index.html") == true) {
                                    eval(
                                        """
                                        window.hopster && hopster.applyProgress({
                                          coins: ${player.coins},
                                          muted: ${player.muted},
                                          upgrades: {
                                            hop: ${player.upgradeHop},
                                            mooszug: ${player.upgradeMooszug},
                                            jar: ${player.upgradeJar},
                                            gust: ${player.upgradeGust},
                                            wall: ${player.upgradeWall}
                                          }
                                        });
                                        window.hopster && hopster.play();
                                        """.trimIndent(),
                                    )
                                }
                            }
                        }
                        addJavascriptInterface(
                            HopsterJsBridge(
                                onHud = { json ->
                                    main.post {
                                        meters = json.optDouble("meters", 0.0).toInt()
                                        score = json.optInt("score", 0)
                                        style = json.optDouble("style", 0.0).toInt()
                                        paused = json.optString("phase") == "paused"
                                    }
                                    val coins = json.optInt("coins", -1)
                                    if (coins >= 0) {
                                        scope.launch(Dispatchers.IO) { runCatching { prefs.setCoins(coins) } }
                                    }
                                },
                                onOver = { json ->
                                    val sc = json.optInt("score", 0)
                                    val m = json.optDouble("meters", 0.0).toInt()
                                    val coins = json.optInt("coins", 0)
                                    val runCoins = json.optInt("runCoins", 0)
                                    scope.launch(Dispatchers.IO) {
                                        runCatching {
                                            prefs.recordRun(
                                                sc,
                                                m,
                                                json.optString("name", "Gast"),
                                                pending.toSet(),
                                                coins,
                                                runCoins,
                                            )
                                        }
                                    }
                                    main.post {
                                        playGames.submitScore(activity, sc.toLong())
                                        pending.forEach { playGames.unlock(activity, it) }
                                        onGameOver()
                                    }
                                },
                                onAchievement = { id ->
                                    pending += id
                                    scope.launch { prefs.unlock(id) }
                                    main.post { playGames.unlock(activity, id) }
                                },
                                onPause = { main.post { paused = true } },
                            ),
                            "HopsterNative",
                        )
                        val api = com.hopster.arcade.BuildConfig.WEB_SCORE_API
                        val q = buildString {
                            append("https://appassets.androidplatform.net/assets/game/index.html?shell=native&lang=")
                            append(lang)
                            append("&theme=").append(if (player.dark) "dark" else "light")
                            if (api.isNotBlank()) append("&api=").append(api)
                        }
                        loadUrl(q)
                        webView = this
                    }
                },
                update = { webView = it },
            )

            Row(
                Modifier
                    .align(Alignment.TopCenter)
                    .statusBarsPadding()
                    .padding(horizontal = 12.dp, vertical = 10.dp)
                    .fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
            ) {
                val chip = Modifier
                    .clip(RoundedCornerShape(999.dp))
                    .background(MossDeep.copy(alpha = 0.62f))
                    .padding(horizontal = 14.dp, vertical = 8.dp)
                val iconColors = IconButtonDefaults.filledTonalIconButtonColors(
                    containerColor = MossDeep.copy(alpha = 0.62f),
                    contentColor = Paper,
                )
                Column(chip) {
                    Text(
                        stringResource(R.string.meters_fmt, meters),
                        style = MaterialTheme.typography.titleLarge,
                        color = Paper,
                    )
                    Text(
                        "${stringResource(R.string.score_label)} $score · ${stringResource(R.string.style)} $style",
                        style = MaterialTheme.typography.labelLarge,
                        color = Paper.copy(alpha = 0.86f),
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilledTonalIconButton(
                        onClick = { playGames.openPlayGamesPanel(activity) },
                        colors = iconColors,
                    ) {
                        Icon(Icons.Default.SportsEsports, stringResource(R.string.cd_play_games))
                    }
                    FilledTonalIconButton(
                        onClick = {
                            paused = true
                            eval("window.hopster && hopster.pause()")
                        },
                        colors = iconColors,
                    ) {
                        Icon(Icons.Default.Pause, stringResource(R.string.pause))
                    }
                }
            }
        }
}
