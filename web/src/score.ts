/** Height + style scoring for Hopster. Units: world pixels → metres. */

export const PX_PER_METER = 12;

export interface RunStats {
  maxHeightPx: number;
  wallKicks: number;
  gustCombos: number;
  usedFirefly: boolean;
  survivedVine: boolean;
  hops: number;
}

export interface ScoreBreakdown {
  meters: number;
  style: number;
  total: number;
}

export function metersFromHeight(maxHeightPx: number): number {
  return Math.max(0, maxHeightPx) / PX_PER_METER;
}

export function styleBonus(stats: Pick<RunStats, "wallKicks" | "gustCombos" | "usedFirefly">): number {
  const kicks = Math.max(0, stats.wallKicks);
  const gusts = Math.max(0, stats.gustCombos);
  const jar = stats.usedFirefly ? 15 : 0;
  return kicks * 40 + gusts * 25 + jar;
}

export function scoreBreakdown(stats: RunStats): ScoreBreakdown {
  const meters = metersFromHeight(stats.maxHeightPx);
  const style = styleBonus(stats);
  return {
    meters,
    style,
    total: Math.floor(meters + style),
  };
}

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(9_999_999, Math.floor(score)));
}

export function sanitizeDisplayName(raw: string): string {
  const trimmed = raw.normalize("NFC").replace(/[\u0000-\u001F\u007F]/g, "").trim();
  const cleaned = trimmed.replace(/[<>&"'`]/g, "").slice(0, 20);
  return cleaned.length > 0 ? cleaned : "Gast";
}
