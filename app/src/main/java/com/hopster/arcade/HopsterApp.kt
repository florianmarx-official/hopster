package com.hopster.arcade

import android.app.Application
import com.hopster.arcade.play.PlayGamesFacade

class HopsterApp : Application() {
    lateinit var playGames: PlayGamesFacade
        private set

    override fun onCreate() {
        super.onCreate()
        playGames = PlayGamesFacade(this)
        playGames.initializeSdk()
    }
}
