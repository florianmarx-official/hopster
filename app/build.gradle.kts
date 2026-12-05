import java.util.Properties

plugins {
    alias(libs.plugins.androidApplication)
    alias(libs.plugins.jetbrainsKotlinAndroid)
    alias(libs.plugins.composeCompiler)
}

val localProps = Properties().apply {
    val f = rootProject.file("local.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

fun prop(key: String, fallback: String) =
    (localProps.getProperty(key) ?: project.findProperty(key)?.toString() ?: fallback).trim()

fun gamesXmlProjectId(): String {
    val xml = file("src/main/res/values/games-ids.xml")
    if (!xml.exists()) return "0"
    val match = Regex("game_services_project_id\"[^>]*>\\s*([^<\\s]+)").find(xml.readText())
    return match?.groupValues?.get(1)?.trim() ?: "0"
}

val playGamesAppId = sequenceOf(prop("PLAY_GAMES_APP_ID", "0"), gamesXmlProjectId())
    .firstOrNull { it.length >= 6 && !it.startsWith("0000") && it.all(Char::isDigit) }
    ?: "0"
val playGamesEnabled = playGamesAppId != "0"

val keystorePropsFile = rootProject.file("keystore.properties")
val keystoreProps = Properties().apply {
    if (keystorePropsFile.exists()) keystorePropsFile.inputStream().use { load(it) }
}

android {
    namespace = "com.hopster.arcade"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.hopster.arcade"
        minSdk = 26
        targetSdk = 35
        versionCode = 4
        versionName = "1.2.1"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables { useSupportLibrary = true }
        manifestPlaceholders["playGamesAppId"] = if (playGamesEnabled) playGamesAppId else "0"
        buildConfigField("boolean", "PLAY_GAMES_ENABLED", playGamesEnabled.toString())
        buildConfigField("String", "PLAY_GAMES_APP_ID", "\"$playGamesAppId\"")
        buildConfigField("String", "WEB_SCORE_API", "\"${prop("HOPSTER_SCORE_API", "")}\"")
    }

    if (keystoreProps.isNotEmpty()) {
        signingConfigs {
            create("release") {
                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            if (keystoreProps.isNotEmpty()) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
        debug {
            isDebuggable = true
            applicationIdSuffix = ".debug"
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    packaging {
        resources { excludes += "/META-INF/{AL2.0,LGPL2.1}" }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.webkit)
    implementation(libs.play.services.games.v2)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.coroutines.play.services)
    debugImplementation(libs.androidx.ui.tooling)
}

val npmBuildWeb by tasks.registering(Exec::class) {
    workingDir = rootProject.file("web")
    val npm = if (System.getProperty("os.name").lowercase().contains("win")) "npm.cmd" else "npm"
    commandLine(npm, "run", "build")
    isIgnoreExitValue = false
    onlyIf { rootProject.file("web/package.json").exists() }
}

val copyWebGame by tasks.registering(Sync::class) {
    dependsOn(npmBuildWeb)
    from(rootProject.file("web/dist"))
    into(layout.buildDirectory.dir("generated/webGame/game"))
    include("**/*")
}

android.sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/webGame"))

tasks.named("preBuild").configure { dependsOn(copyWebGame) }
