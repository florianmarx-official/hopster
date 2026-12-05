# Hopster

Original moss-garden climber by **Florian Marx**. Android app (Material 3) + iOS-friendly web PWA.

Pip (orange spring-hamster, teal sneaker) hops stone terraces, rides **Moosböen**, lifts with **Glühwürmchen-Gläser**, avoids **Dornenranken**, and wall-kicks moss patches. Arcade **13+**, not hopster.tv.

This repository used to be a Grok Build chat template. It is now Hopster (`com.hopster.arcade`). See `LEGAL.md`.

## Layout

```
web/       TypeScript canvas game + PWA (Vite)
server/    Minimal JSON highscore API (name, score, timestamp)
app/       Kotlin + Jetpack Compose shell, WebView hosts web/dist
store/     Play icon + feature graphic
LEGAL.md   Originality note
STORE_LISTING.md
```

## Web / PWA (Safari Add to Home Screen)

```bash
cd server && node server.mjs          # http://127.0.0.1:8787
cd web && npm install && npm test && npm run dev
```

- Standalone `manifest.webmanifest`, apple-touch-icon, safe areas
- Guest nickname on the garden board
- No Play Games on iOS web
- Deploy `web/dist` to any static HTTPS host; point `?api=https://your-score-host` at `server/`

## Android

```bash
cd web && npm install && npm run build
./gradlew assembleDebug
# unsigned release AAB:
./gradlew bundleRelease
```

Package **`com.hopster.arcade`**. Cold start signs into **Play Games v2** when `PLAY_GAMES_APP_ID` is set. Otherwise the app runs with a local best. Leaderboard *Höchster Flug* / Highest Flight. Eight achievements: Federstart, Blattwind, Glühwürmchen-Glas, Mooskick, Dornenpass, Federkern (150 m), Dauerflug (400 m), Gipfelhamster (800 m). IDs: `app/src/main/res/values/games-ids.xml`.

## Tests

```bash
cd web && npm test
./gradlew assembleDebug
```


---
## Hinweis zum GitHub-Backup (2026-12-05)

Privates Backup der Quelltexte von Florian Marx. Quelle: PC: C:\Users\flori\source\hopster.

Nicht enthalten (Secrets/Binärdateien): keystore.properties, local.properties, Upload-Keystore/-Zertifikat.
Die Werte wurden entfernt oder durch `REDACTED` ersetzt; bitte vor dem Einsatz aus der lokalen Konfiguration ergänzen (siehe `.env.example`/`config.example`, falls vorhanden).
