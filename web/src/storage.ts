import { emptyUpgrades, sanitizeUpgrades, type Upgrades } from "./shop";

const KEY = "hopster-meadow-v1";

export interface SaveData {
  version: 1;
  best: number;
  bestMeters: number;
  muted: boolean;
  dark: boolean;
  lang: "de" | "en";
  nickname: string;
  runs: number;
  lastScores: { name: string; score: number; at: number }[];
  coins: number;
  upgrades: Upgrades;
  seenHint: boolean;
}

const empty = (): SaveData => ({
  version: 1,
  best: 0,
  bestMeters: 0,
  muted: false,
  dark: false,
  lang: "de",
  nickname: "",
  runs: 0,
  lastScores: [],
  coins: 0,
  upgrades: emptyUpgrades(),
  seenHint: false,
});

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = empty();
    return {
      ...base,
      ...parsed,
      version: 1,
      best: Math.max(0, Number(parsed.best) || 0),
      bestMeters: Math.max(0, Number(parsed.bestMeters) || 0),
      muted: !!parsed.muted,
      dark: !!parsed.dark,
      lang: parsed.lang === "en" ? "en" : "de",
      nickname: typeof parsed.nickname === "string" ? parsed.nickname.slice(0, 20) : "",
      runs: Math.max(0, Number(parsed.runs) || 0),
      lastScores: Array.isArray(parsed.lastScores) ? parsed.lastScores.slice(0, 20) : [],
      coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
      upgrades: sanitizeUpgrades(parsed.upgrades),
      seenHint: !!parsed.seenHint,
    };
  } catch {
    return empty();
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...data, version: 1 }));
  } catch {
    /* private mode */
  }
}
