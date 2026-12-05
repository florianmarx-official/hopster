import { HopsterGame, attachDebug } from "./game";
import { detectLang, t, type Lang } from "./i18n";
import { isNativeShell } from "./bridge";
import { privacyDe, privacyEn, impressumDe, impressumEn } from "./legal";
import { fetchBoard, submitBoard } from "./scores";
import { loadSave, writeSave } from "./storage";
import { sanitizeDisplayName } from "./score";
import { buyUpgrade, hopBonusPct, MAX_UPGRADE, UPGRADE_ORDER, type UpgradeId, upgradeCost } from "./shop";
import type { HudPayload } from "./bridge";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app missing");

const native = isNativeShell();
if (native) app.classList.add("native");

const save = loadSave();
let lang: Lang = detectLang();
if (!new URLSearchParams(location.search).get("lang") && save.lang) lang = save.lang;
const themeQ = new URLSearchParams(location.search).get("theme");
if (themeQ === "dark" || themeQ === "light") {
  save.dark = themeQ === "dark";
  writeSave(save);
}
applyTheme(save.dark);

function applyTheme(dark: boolean): void {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

const canvas = document.createElement("canvas");
canvas.setAttribute("aria-label", "Hopster");
app.appendChild(canvas);

const hudEl = document.createElement("div");
hudEl.className = "hud";
app.appendChild(hudEl);

const overlay = document.createElement("div");
overlay.className = "overlay";
app.appendChild(overlay);

const hintEl = document.createElement("p");
hintEl.className = "hint web-only";
hintEl.hidden = true;
app.appendChild(hintEl);

type Screen = "home" | "pause" | "over" | "board" | "shop" | "privacy" | "legal" | "imprint" | "none";
const bootScreen = new URLSearchParams(location.search).get("screen");
const bootOk = bootScreen === "shop" || bootScreen === "privacy" || bootScreen === "board" || bootScreen === "home";
let screen: Screen = native ? "none" : bootOk ? (bootScreen as Screen) : "home";
let lastHud: HudPayload = {
  phase: "menu",
  score: 0,
  meters: 0,
  style: 0,
  best: save.best,
  muted: save.muted,
  wallKicks: 0,
  newBest: false,
  coins: save.coins,
  runCoins: 0,
};
let nickname = save.nickname;
let submitState = "";
let shopNote = "";
let boardLines: string[] = [];

const game = new HopsterGame(canvas, (hud) => {
  lastHud = hud;
  if (hud.phase === "paused") screen = "pause";
  if (hud.phase === "over") screen = "over";
  if (hud.phase === "playing") screen = "none";
  if (!native && hud.phase === "menu" && screen === "none") screen = "home";
  paint();
});
attachDebug(game);

function persistMeta(): void {
  const next = loadSave();
  next.lang = lang;
  next.nickname = nickname;
  next.muted = game.muted;
  next.dark = document.documentElement.dataset.theme === "dark";
  writeSave(next);
}

function paintHud(): void {
  const s = t(lang);
  const playing = lastHud.phase === "playing";
  const title = playing
    ? `<div class="hud-score">
        <b>${Math.floor(lastHud.meters)}${s.meters}</b>
        <span class="chip">${s.scoreLabel} ${lastHud.score}</span>
        <span class="chip seed">${s.coins} ${lastHud.coins}</span>
      </div>`
    : `<div class="hud-score">
        <b>${s.title}</b>
        <span class="chip seed">${s.coins} ${lastHud.coins}</span>
      </div>`;
  hudEl.innerHTML = `
    ${title}
    <div class="hud-actions">
      <button class="icon-btn" type="button" data-act="mute">${lastHud.muted ? s.soundOff : s.soundOn}</button>
      ${playing ? `<button class="icon-btn" type="button" data-act="pause">${s.pause}</button>` : ""}
    </div>`;
}

const SHOP_GLYPH: Record<UpgradeId, string> = {
  hop: "⏫",
  mooszug: "🌀",
  jar: "🫙",
  gust: "🍃",
  wall: "🌿",
};

function shopEffect(id: UpgradeId, level: number, s: ReturnType<typeof t>): string {
  const n = Math.max(0, level);
  const fill = (tmpl: string, v: number) => tmpl.replace("{n}", String(v));
  if (id === "hop") return fill(s.fxHop, hopBonusPct(n));
  if (id === "gust") return fill(s.fxGust, n * 11);
  if (id === "jar") return fill(s.fxJar, n * 11);
  if (id === "wall") return fill(s.fxWall, 1 + n);
  return fill(s.fxMooszug, n * 24);
}

function shopCard(id: UpgradeId): string {
  const s = t(lang);
  const live = loadSave();
  const level = live.upgrades[id];
  const cost = upgradeCost(id, level);
  const names = {
    hop: [s.upHop, s.upHopD],
    mooszug: [s.upMooszug, s.upMooszugD],
    jar: [s.upJar, s.upJarD],
    gust: [s.upGust, s.upGustD],
    wall: [s.upWall, s.upWallD],
  } as const;
  const [name, desc] = names[id];
  const action = cost == null
    ? `<span class="chip ink">${s.maxed}</span>`
    : `<button class="secondary" type="button" data-act="buy" data-id="${id}">${s.buy} · ${cost}</button>`;
  return `<article class="shop-card">
    <div class="glyph ${id}" aria-hidden="true">${SHOP_GLYPH[id]}</div>
    <h3>${name}</h3>
    <p>${desc}</p>
    <div class="shop-meta">
      <span class="chip ink">${s.level} ${level}/${MAX_UPGRADE} · ${shopEffect(id, level, s)}</span>
      ${action}
    </div>
  </article>`;
}

function paint(): void {
  hudEl.hidden = native;
  hintEl.hidden = native || hintEl.hidden;
  if (native && screen !== "pause" && screen !== "over") {
    overlay.hidden = true;
    overlay.innerHTML = "";
    overlay.className = "overlay";
    return;
  }
  if (!native) paintHud();

  if (screen === "none") {
    overlay.hidden = true;
    overlay.innerHTML = "";
    overlay.className = "overlay";
    return;
  }
  overlay.hidden = false;
  overlay.className = `overlay overlay-${screen}`;
  const strings = t(lang);
  const live = loadSave();
  if (screen === "home") {
    overlay.innerHTML = sheet(`
      <img class="hero-pip" src="./icons/icon-192.png" alt="" />
      <p class="kicker">${strings.tagline}</p>
      <h1>${strings.title}</h1>
      <div class="stat-row">
        <div class="stat"><small>${strings.best}</small><b>${lastHud.best}</b></div>
        <div class="stat seed"><small>${strings.coins}</small><b>${lastHud.coins}</b></div>
      </div>
      <button class="primary cta" type="button" data-act="play">${strings.play}</button>
      <div class="tile-row">
        <button class="tile" type="button" data-act="shop"><span aria-hidden="true">🌱</span>${strings.shop}</button>
        <button class="tile" type="button" data-act="board"><span aria-hidden="true">🏆</span>${strings.leaderboard}</button>
      </div>
      <div class="row compact">
        <button class="ghost" type="button" data-act="mute">${lastHud.muted ? strings.soundOff : strings.soundOn}</button>
        <button class="ghost" type="button" data-act="lang">${lang === "de" ? strings.english : strings.german}</button>
        <button class="ghost" type="button" data-act="privacy">${strings.settings}</button>
      </div>`, "home-sheet");
  } else if (screen === "shop") {
    overlay.innerHTML = sheet(`
      <p class="kicker">${strings.coins} ${live.coins}</p>
      <h2>${strings.shop}</h2>
      <p>${strings.shopBlurb}</p>
      ${shopNote ? `<p class="age">${shopNote}</p>` : ""}
      ${UPGRADE_ORDER.map(shopCard).join("")}
      <button class="primary" type="button" data-act="home">${strings.home}</button>`, "legal-sheet");
  } else if (screen === "pause") {
    overlay.innerHTML = sheet(`
      <p class="kicker">${strings.title}</p>
      <h2>${strings.paused}</h2>
      <div class="actions">
        <button class="primary cta" type="button" data-act="resume">${strings.resume}</button>
        <button class="secondary" type="button" data-act="home">${strings.home}</button>
      </div>`);
  } else if (screen === "over") {
    overlay.innerHTML = sheet(`
      <p class="kicker">${lastHud.newBest ? strings.newBest : strings.gameOver}</p>
      <h2 class="over-score">${lastHud.score}</h2>
      <p class="home-meta">${strings.height} ${Math.floor(lastHud.meters)}${strings.meters} · ${strings.runSeeds} ${lastHud.runCoins}</p>
      <div class="stat-row">
        <div class="stat"><small>${strings.best}</small><b>${lastHud.best}</b></div>
        <div class="stat seed"><small>${strings.coins}</small><b>${lastHud.coins}</b></div>
      </div>
      <label>${strings.nickname}<br><input id="nick" maxlength="20" value="${escapeAttr(nickname)}" /></label>
      <button class="secondary" type="button" data-act="submit">${submitState || strings.submitScore}</button>
      <div class="row">
        <button class="primary cta" type="button" data-act="play">${strings.restart}</button>
        <button class="secondary" type="button" data-act="home">${strings.home}</button>
      </div>`);
  } else if (screen === "board") {
    overlay.innerHTML = sheet(`
      <p class="kicker">${strings.title}</p>
      <h2>${strings.onlineBoard}</h2>
      ${boardLines.length ? `<ol class="board">${boardLines.map((l) => `<li>${l}</li>`).join("")}</ol>` : `<p>${strings.localOnly}</p>`}
      <button class="primary" type="button" data-act="home">${strings.home}</button>`);
  } else if (screen === "privacy") {
    overlay.innerHTML = sheet(`
      <h2>${strings.settingsTitle}</h2>
      <div class="row">
        <button class="secondary" type="button" data-act="mute">${lastHud.muted ? strings.soundOff : strings.soundOn}</button>
        <button class="secondary" type="button" data-act="lang">${lang === "de" ? strings.english : strings.german}</button>
      </div>
      <div class="row">
        <button class="secondary" type="button" data-act="theme">${strings.darkMode}: ${live.dark ? strings.themeDark : strings.themeLight}</button>
      </div>
      <label>${strings.nickname}<br><input id="nick" maxlength="20" value="${escapeAttr(nickname)}" /></label>
      <button class="secondary" type="button" data-act="show-legal">${strings.privacy}</button>
      <button class="secondary" type="button" data-act="imprint">${strings.imprint}</button>
      <button class="primary" type="button" data-act="home">${strings.home}</button>`, "home-sheet");
  } else if (screen === "legal") {
    overlay.innerHTML = sheet(
      `<h2>${strings.privacy}</h2><p class="legal">${lang === "en" ? privacyEn : privacyDe}</p><button class="primary" type="button" data-act="privacy">${strings.settingsTitle}</button>`,
      "legal-sheet",
    );
  } else if (screen === "imprint") {
    overlay.innerHTML = sheet(
      `<h2>${strings.imprint}</h2><p class="legal">${lang === "en" ? impressumEn : impressumDe}</p><button class="primary" type="button" data-act="privacy">${strings.settingsTitle}</button>`,
      "legal-sheet",
    );
  }
}

function sheet(inner: string, extra = ""): string {
  const handle = extra.includes("home-sheet")
    ? ""
    : `<div class="sheet-handle" aria-hidden="true"></div>`;
  return `<div class="sheet ${extra}">${handle}${inner}</div>`;
}

function escapeAttr(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function showHint(): void {
  const live = loadSave();
  if (live.seenHint || live.runs > 0) {
    hintEl.hidden = true;
    return;
  }
  hintEl.textContent = t(lang).startHint;
  hintEl.hidden = false;
  window.setTimeout(() => {
    hintEl.hidden = true;
    game.markHintSeen();
  }, 2600);
}

async function openBoard(): Promise<void> {
  if (lastHud.phase === "playing") game.pause();
  screen = "board";
  try {
    const rows = await fetchBoard();
    boardLines = rows.map((r) => `${r.name} — ${r.score}`);
  } catch {
    boardLines = loadSave().lastScores.map((r) => `${r.name} — ${r.score}`);
  }
}

function buy(id: UpgradeId): void {
  const live = loadSave();
  const result = buyUpgrade(live.coins, live.upgrades, id);
  shopNote = result.ok ? "" : t(lang).needCoins;
  if (result.ok) {
    live.coins = result.coins;
    live.upgrades = result.upgrades;
    writeSave(live);
    game.applyProgress({ coins: result.coins, upgrades: result.upgrades });
  }
}

overlay.addEventListener("click", async (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
  if (!btn) return;
  const act = btn.dataset.act;
  const nick = overlay.querySelector<HTMLInputElement>("#nick");
  if (nick) nickname = sanitizeDisplayName(nick.value);
  if (act === "play") {
    submitState = "";
    game.play();
    screen = "none";
    showHint();
  } else if (act === "resume") game.resume();
  else if (act === "pause") game.pause();
  else if (act === "home") {
    game.toMenu();
    shopNote = "";
    screen = "home";
  } else if (act === "mute") game.toggleMute();
  else if (act === "theme") {
    const next = loadSave();
    next.dark = !next.dark;
    writeSave(next);
    applyTheme(next.dark);
  } else if (act === "lang") {
    lang = lang === "de" ? "en" : "de";
    persistMeta();
  } else if (act === "privacy") screen = "privacy";
  else if (act === "show-legal") screen = "legal";
  else if (act === "imprint") screen = "imprint";
  else if (act === "shop") {
    shopNote = "";
    screen = "shop";
  } else if (act === "buy" && btn.dataset.id) buy(btn.dataset.id as UpgradeId);
  else if (act === "board") await openBoard();
  else if (act === "submit") {
    persistMeta();
    submitState = t(lang).submitting;
    paint();
    try {
      const rows = await submitBoard(nickname, lastHud.score);
      boardLines = rows.map((r) => `${r.name} — ${r.score}`);
      submitState = t(lang).submitted;
    } catch {
      submitState = t(lang).submitFailed;
    }
  }
  persistMeta();
  paint();
});

hudEl.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
  if (!btn) return;
  if (btn.dataset.act === "mute") game.toggleMute();
  if (btn.dataset.act === "pause") game.pause();
  persistMeta();
  paint();
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("./sw.js");
  });
}

paint();

(window as unknown as { hopster: HopsterGame }).hopster = game;
