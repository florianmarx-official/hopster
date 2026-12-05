/**
 * Create Hopster leaderboard + achievements once Play Console has a Project ID.
 *
 *   set HOPSTER_PGS_APP_ID=123456789012
 *   node store/setup-play-games.js
 *
 * Uses the Play Console service account (Games configuration API).
 */
const fs = require("fs");
const path = require("path");
module.paths.unshift(
  path.join(process.env.USERPROFILE || "", "LuminaSudoku", "play", "node_modules"),
);
const { google } = require("googleapis");

const ROOT = path.join(__dirname, "..");
const KEY = path.join(
  process.env.USERPROFILE || "",
  "LuminaSudoku",
  "play",
  "play-service-account.json",
);
const APP_ID = (process.env.HOPSTER_PGS_APP_ID || "").trim();
const IDS_XML = path.join(ROOT, "app", "src", "main", "res", "values", "games-ids.xml");
const LOCAL = path.join(ROOT, "local.properties");
const LOCALE = "en-US";

const ACHIEVEMENTS = [
  { key: "achievement_federstart", nameDe: "Federstart", nameEn: "Spring start", descDe: "Erster abgeschlossener Hop.", descEn: "Complete the first hop.", points: 5 },
  { key: "achievement_blattwind", nameDe: "Blattwind", nameEn: "Leaf wind", descDe: "Eine Moosböe genutzt.", descEn: "Ride a leaf-wind gust.", points: 10 },
  { key: "achievement_jar", nameDe: "Glühwürmchen-Glas", nameEn: "Firefly jar", descDe: "Ein Glühwürmchen-Glas genutzt.", descEn: "Use a firefly jar.", points: 10 },
  { key: "achievement_mooskick", nameDe: "Mooskick", nameEn: "Moss kick", descDe: "Einen Wandtritt an Moos geschafft.", descEn: "Kick off a moss wall.", points: 15 },
  { key: "achievement_dornenpass", nameDe: "Dornenpass", nameEn: "Thorn pass", descDe: "An einer Dornenranke vorbeigekommen.", descEn: "Pass a thorn vine.", points: 15 },
  { key: "achievement_federkern", nameDe: "Federkern", nameEn: "Spring core", descDe: "150 m Höhe in einem Flug.", descEn: "Reach 150 m in one flight.", points: 20 },
  { key: "achievement_dauerflug", nameDe: "Dauerflug", nameEn: "Long flight", descDe: "400 m Höhe in einem Flug.", descEn: "Reach 400 m in one flight.", points: 25 },
  { key: "achievement_gipfel", nameDe: "Gipfelhamster", nameEn: "Summit hamster", descDe: "800 m Höhe in einem Flug.", descEn: "Reach 800 m in one flight.", points: 50 },
];

function loc(en, de) {
  return {
    kind: "gamesConfiguration#localizedStringBundle",
    translations: [{ kind: "gamesConfiguration#localizedString", locale: LOCALE, value: en || de }],
  };
}

function writeIds(appId, leaderboardId, achievements) {
  const lines = [
    '<?xml version="1.0" encoding="utf-8"?>',
    "<resources>",
    `    <string name="game_services_project_id" translatable="false">${appId}</string>`,
    `    <string name="leaderboard_highest_climb" translatable="false">${leaderboardId}</string>`,
  ];
  for (const a of ACHIEVEMENTS) {
    lines.push(`    <string name="${a.key}" translatable="false">${achievements[a.key]}</string>`);
  }
  lines.push("</resources>");
  fs.writeFileSync(IDS_XML, lines.join("\n") + "\n", "utf8");
  let props = fs.existsSync(LOCAL) ? fs.readFileSync(LOCAL, "utf8") : "";
  if (/PLAY_GAMES_APP_ID=/.test(props)) {
    props = props.replace(/PLAY_GAMES_APP_ID=.*/g, `PLAY_GAMES_APP_ID=${appId}`);
  } else {
    props += `\nPLAY_GAMES_APP_ID=${appId}\n`;
  }
  fs.writeFileSync(LOCAL, props, "utf8");
  const manifest = path.join(ROOT, "app", "src", "main", "AndroidManifest.xml");
  let man = fs.readFileSync(manifest, "utf8");
  if (man.includes('tools:node="remove"')) {
    man = man.replace(
      /\s*tools:node="remove" /,
      " ",
    );
    fs.writeFileSync(manifest, man, "utf8");
    console.log("Enabled PlayGamesInitProvider in AndroidManifest.xml");
  }
  console.log("Wrote", IDS_XML);
  console.log("Updated PLAY_GAMES_APP_ID in local.properties");
}

async function main() {
  if (!APP_ID) {
    console.error("Set HOPSTER_PGS_APP_ID to the Play Games Project ID from Console.");
    process.exit(1);
  }
  const auth = new google.auth.GoogleAuth({
    keyFile: KEY,
    scopes: [
      "https://www.googleapis.com/auth/games",
      "https://www.googleapis.com/auth/androidpublisher",
    ],
  });
  const client = await auth.getClient();
  const base = "https://www.googleapis.com/games/v1configuration";

  async function api(method, urlPath, body) {
    const res = await client.request({ url: base + urlPath, method, data: body });
    return res.data;
  }

  const existingLbs = (await api("GET", `/applications/${APP_ID}/leaderboards`)) || { items: [] };
  let leaderboardId = (existingLbs.items || []).find((i) =>
    JSON.stringify(i).includes("Highest Flight") || JSON.stringify(i).includes("Höchster"),
  )?.id;
  if (!leaderboardId) {
    const created = await api("POST", `/applications/${APP_ID}/leaderboards`, {
      kind: "gamesConfiguration#leaderboardConfiguration",
      scoreOrder: "LARGER_IS_BETTER",
      draft: {
        kind: "gamesConfiguration#leaderboardConfigurationDetail",
        name: loc("Highest Flight", "Höchster Flug"),
        scoreFormat: {
          kind: "gamesConfiguration#leaderboardScoreFormat",
          numberFormatType: "NUMERIC",
        },
      },
    });
    leaderboardId = created.id;
    console.log("created leaderboard", leaderboardId);
  } else {
    console.log("existing leaderboard", leaderboardId);
  }

  const existingAchs = (await api("GET", `/applications/${APP_ID}/achievements`)) || { items: [] };
  const byName = new Map();
  for (const item of existingAchs.items || []) {
    const name = item.draft?.name?.translations?.[0]?.value || item.published?.name?.translations?.[0]?.value;
    if (name) byName.set(name, item.id);
  }
  const achievementIds = {};
  for (const a of ACHIEVEMENTS) {
    const found = byName.get(a.nameEn) || byName.get(a.nameDe);
    if (found) {
      achievementIds[a.key] = found;
      console.log("existing", a.key, found);
      continue;
    }
    const created = await api("POST", `/applications/${APP_ID}/achievements`, {
      kind: "gamesConfiguration#achievementConfiguration",
      achievementType: "STANDARD",
      initialState: "REVEALED",
      stepsToUnlock: 1,
      draft: {
        kind: "gamesConfiguration#achievementConfigurationDetail",
        name: loc(a.nameEn, a.nameDe),
        description: loc(a.descEn, a.descDe),
        pointValue: a.points,
      },
    });
    achievementIds[a.key] = created.id;
    console.log("created", a.key, created.id);
  }

  writeIds(APP_ID, leaderboardId, achievementIds);
}

main().catch((e) => {
  console.error(e.response?.data?.error?.message || e.message);
  process.exit(1);
});
