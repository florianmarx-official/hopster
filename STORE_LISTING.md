# Play Store listing — Hopster

**App title DE:** Hopster: Arcade-Kletterer  
**App title EN:** Hopster: Arcade Climber  
**applicationId:** `com.hopster.arcade`  
**Play Console:** new listing being created for this package (do not reuse the old personal-named package).  
**Audience:** teens/adults, 13+. Not kids/family. Distinct from hopster.tv.  
**Support / privacy email:** florianmarx75@gmail.com  
**Postal address:** [ANGEBEN] (do not invent street/city)  
**Play upload:** Florian signs and uploads the AAB from his Play developer account. Leave `PLAY_GAMES_APP_ID=0` until Games IDs exist.

Assets in `store/`:

- `icon-512.png` — high-res icon
- `feature-graphic-1024x500.png` — feature graphic (moss terraces, Pip)

Source art: `hopster-art/`.

## Deutsch

**Kurztitel:** Hopster: Arcade-Kletterer

**Kurzbeschreibung (80):**  
Endlos klettern: Blattwind, Glühwürmchen-Glas, Dornenranken, Mooskick.

**Vollständige Beschreibung:**  
Hopster ist ein originaler Endlos-Aufstieg durch steinerne Moosgärten. Steuere Pip — den orangenen Federhamster mit einem Petrol-Sneaker — über bemooste Steinleisten, hängendes Moos und bröckelnde Erde.

Einzigartig: an seitlichen Moosflecken kurz klammern und mit einem Wandtritt abdrücken. Moosböen (Blätterwind) und Glühwürmchen-Gläser heben dich. Dornenranken beenden den Flug.

Punkte = Höhe in Metern plus Stilbonus für Wandtritte und Böen-Kombos. Lokale Bestleistung, optionale Google Play Games („Höchster Flug“, Erfolge).

Arcade für Jugendliche und Erwachsene (ab 13). Nicht hopster.tv.

**Kategorie:** Spiel / Arcade  
**Tags:** Jump, Climb, Casual, Offline

**Play Games — Bestenliste:** Höchster Flug

**Play Games — Erfolge (exakte Namen):**

| Name | Bedingung |
| --- | --- |
| Federstart | erster abgeschlossener Hop |
| Blattwind | eine Moosböe / Blattwind genutzt |
| Glühwürmchen-Glas | ein Glühwürmchen-Glas genutzt |
| Mooskick | einen Wandtritt an Moos gelandet |
| Dornenpass | an einer Dornenranke vorbeigekommen |
| Federkern | 150 m in einem Flug |
| Dauerflug | 400 m in einem Flug |
| Gipfelhamster | 800 m in einem Flug |

## English

**Short title:** Hopster: Arcade Climber

**Short description (80):**  
Endless climb: leaf wind, firefly jar, thorn vines, moss-kick.

**Full description:**  
Hopster is an original endless climb through stone moss gardens. Steer Pip — the orange spring-hamster with one teal sneaker — across mossy ledges, hanging moss and crumbling earth.

Unique: cling briefly to side moss patches and kick off. Leaf-wind gusts and firefly jars lift you. Thorn vines end the run.

Score = height in metres plus style for wall-kicks and gust combos. Local best, optional Google Play Games (“Highest Flight”, achievements).

Arcade for teens and adults (13+). Not hopster.tv.

**Play Games leaderboard:** Highest Flight

**Play Games achievements (exact names, same DE titles in Console):** Federstart, Blattwind, Glühwürmchen-Glas, Mooskick, Dornenpass, Federkern (150 m), Dauerflug (400 m), Gipfelhamster (800 m).

## Play Data Safety (declare in Console)

| Data | Collected | Shared | Purpose | Optional |
| --- | --- | --- | --- | --- |
| Play Games display name / player id | Yes, if signed in | With Google Play Games | Leaderboards, achievements | Yes (sign-in) |
| Score / achievements | Yes, if signed in | With Google Play Games | Game progress | Yes |
| App activity timestamps | Yes, if signed in | With Google Play Games | Leaderboard ordering | Yes |
| On-device best height, mute, language | Yes (local) | No | Game settings | Required for play |
| Web board name + score + timestamp | Only if player submits on PWA | Score host you deploy | Public board | Yes |

**Not collected:** location, contacts, photos, advertising ID, payment info.  
**Sold:** no.  
**Encrypted in transit:** yes (HTTPS / Play).  
**Users can request deletion:** yes (clear app data; Play Games via Google account; web row on request).  
**Children:** not targeted; 13+ arcade, not kids/family.

## Release AAB

```bash
# 1) Web game
cd web && npm install && npm test && npm run build && cd ..

# 2) Unsigned release bundle (no upload key in this repo)
./gradlew bundleRelease --no-daemon

# Output (unsigned — no upload keystore in this repo):
# app/build/outputs/bundle/release/app-release.aab
# package com.hopster.arcade, versionCode 3, versionName 1.2.0
# published copy: dist/hopster-com.hopster.arcade-v1.1.0.aab
```

Sign with your Play upload keystore before Console upload (Play rejects an unsigned bundle):

```bash
jarsigner -keystore hopster-upload.keystore \
  app/build/outputs/bundle/release/app-release.aab upload
# or Android Gradle signingConfig once you add the keystore locally
```

Play Games: paste real IDs into `app/src/main/res/values/games-ids.xml` and `PLAY_GAMES_APP_ID` in `local.properties` (see `local.properties.example`).
