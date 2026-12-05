export const MAX_UPGRADE = 5;

export type UpgradeId = "hop" | "gust" | "jar" | "wall" | "mooszug";

export const UPGRADE_ORDER: UpgradeId[] = ["hop", "gust", "jar", "wall", "mooszug"];

export interface Upgrades {
  hop: number;
  mooszug: number;
  jar: number;
  gust: number;
  wall: number;
}

const BASE: Record<UpgradeId, number> = {
  hop: 10,
  mooszug: 12,
  jar: 18,
  gust: 16,
  wall: 14,
};

export function emptyUpgrades(): Upgrades {
  return { hop: 0, mooszug: 0, jar: 0, gust: 0, wall: 0 };
}

export function clampLevel(n: unknown): number {
  const v = Math.floor(Number(n) || 0);
  return Math.max(0, Math.min(MAX_UPGRADE, v));
}

export function sanitizeUpgrades(raw?: Partial<Upgrades> | null): Upgrades {
  return {
    hop: clampLevel(raw?.hop),
    mooszug: clampLevel(raw?.mooszug),
    jar: clampLevel(raw?.jar),
    gust: clampLevel(raw?.gust),
    wall: clampLevel(raw?.wall),
  };
}

export function upgradeCost(id: UpgradeId, level: number): number | null {
  if (level < 0 || level >= MAX_UPGRADE) return null;
  return Math.round(BASE[id] * (1 + level) * (1 + level * 0.35));
}

export function buyUpgrade(
  coins: number,
  upgrades: Upgrades,
  id: UpgradeId,
): { coins: number; upgrades: Upgrades; ok: boolean; cost: number | null } {
  const held = Math.max(0, Math.floor(coins));
  const next = sanitizeUpgrades(upgrades);
  const cost = upgradeCost(id, next[id]);
  if (cost == null || held < cost) return { coins: held, upgrades: next, ok: false, cost };
  return {
    coins: held - cost,
    upgrades: { ...next, [id]: next[id] + 1 },
    ok: true,
    cost,
  };
}

export function mooszugRadius(level: number): number {
  return 52 + clampLevel(level) * 24;
}

export function mooszugDuration(level: number): number {
  return 1.05 + clampLevel(level) * 0.32;
}

export function hopJump(level: number): number {
  return -705 - clampLevel(level) * 58;
}

export function hopBonusPct(level: number): number {
  return Math.round((58 * clampLevel(level)) / 705 * 100);
}

export function jarDuration(level: number): number {
  return 2.45 + clampLevel(level) * 0.42;
}

export function jarLift(level: number): number {
  return -455 - clampLevel(level) * 52;
}

export function gustBoost(level: number): number {
  return -560 - clampLevel(level) * 62;
}

export function gustDuration(level: number): number {
  return 0.28 + clampLevel(level) * 0.07;
}

export function clingTime(level: number): number {
  return 0.34 + clampLevel(level) * 0.1;
}

export function wallCharges(level: number): number {
  return 1 + clampLevel(level);
}

export function wallKickVy(hopLevel: number, wallLevel: number): number {
  return hopJump(hopLevel) * 0.91 - clampLevel(wallLevel) * 22;
}
