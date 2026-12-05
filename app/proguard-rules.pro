-keep class com.hopster.arcade.** { *; }
-keepclassmembers class com.hopster.arcade.ui.screens.HopsterJsBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-dontwarn com.google.android.gms.**
-keep class com.google.android.gms.games.** { *; }
