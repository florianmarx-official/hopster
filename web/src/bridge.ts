export type AchievementId =
  | "federstart"
  | "blattwind"
  | "jar"
  | "mooskick"
  | "dornenpass"
  | "federkern"
  | "dauerflug"
  | "gipfel";

export interface NativeHost {
  onReady?: () => void;
  onHud?: (payload: string) => void;
  onGameOver?: (payload: string) => void;
  onAchievement?: (id: string) => void;
  onPause?: () => void;
  openPlayGames?: () => void;
}

export function nativeHost(): NativeHost | undefined {
  return (window as unknown as { HopsterNative?: NativeHost }).HopsterNative;
}

export function notifyNative<K extends keyof NativeHost>(
  method: K,
  ...args: Parameters<NonNullable<NativeHost[K]>>
): void {
  try {
    const host = nativeHost();
    const fn = host?.[method];
    if (typeof fn === "function") {
      (fn as (...inner: typeof args) => void).apply(host, args);
    }
  } catch {
    /* Android WebView bridges must never stop the climb loop. */
  }
}

export function isNativeShell(): boolean {
  return new URLSearchParams(location.search).get("shell") === "native";
}

export interface GameOverPayload {
  score: number;
  meters: number;
  style: number;
  wallKicks: number;
  hops: number;
  usedFirefly: boolean;
  survivedVine: boolean;
  newBest: boolean;
  best: number;
  coins: number;
  runCoins: number;
}

export interface HudPayload {
  phase: string;
  score: number;
  meters: number;
  style: number;
  best: number;
  muted: boolean;
  wallKicks: number;
  newBest: boolean;
  coins: number;
  runCoins: number;
}
