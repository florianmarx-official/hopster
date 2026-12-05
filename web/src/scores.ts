import { clampScore, sanitizeDisplayName } from "./score";

export interface BoardEntry {
  name: string;
  score: number;
  timestamp: number;
}

export function apiBase(): string {
  const q = new URLSearchParams(location.search).get("api");
  if (q) return q.replace(/\/$/, "");
  const injected = (window as unknown as { HOPSTER_API?: string }).HOPSTER_API;
  if (injected) return injected.replace(/\/$/, "");
  return "";
}

export async function fetchBoard(): Promise<BoardEntry[]> {
  const base = apiBase();
  const url = `${base}/api/scores`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`board ${res.status}`);
  const data = (await res.json()) as { scores?: BoardEntry[] };
  return Array.isArray(data.scores) ? data.scores : [];
}

export async function submitBoard(name: string, score: number): Promise<BoardEntry[]> {
  const base = apiBase();
  const url = `${base}/api/scores`;
  const body = {
    name: sanitizeDisplayName(name),
    score: clampScore(score),
    timestamp: Date.now(),
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`submit ${res.status}`);
  const data = (await res.json()) as { scores?: BoardEntry[] };
  return Array.isArray(data.scores) ? data.scores : [];
}
