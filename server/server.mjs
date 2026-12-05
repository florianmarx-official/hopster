import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const STORE = process.env.HOPSTER_SCORE_FILE || path.join(__dir, "scores.json");
const MAX = 100;
const buckets = new Map();

function sanitizeName(raw) {
  const trimmed = String(raw ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>&"'`]/g, "")
    .trim()
    .slice(0, 20);
  return trimmed || "Gast";
}

function clampScore(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(9_999_999, Math.floor(v)));
}

function load() {
  try {
    const data = JSON.parse(fs.readFileSync(STORE, "utf8"));
    return Array.isArray(data.scores) ? data.scores : [];
  } catch {
    return [];
  }
}

function save(scores) {
  fs.writeFileSync(STORE, JSON.stringify({ scores }, null, 2));
}

function limited(ip) {
  const now = Date.now();
  const hits = (buckets.get(ip) || []).filter((t) => now - t < 60_000);
  hits.push(now);
  buckets.set(ip, hits);
  return hits.length > 20;
}

function send(res, status, body, origin = "*") {
  const json = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(json),
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Accept",
    "Cache-Control": "no-store",
  });
  res.end(json);
}

const server = http.createServer((req, res) => {
  const origin = req.headers.origin || "*";
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type,Accept",
    });
    res.end();
    return;
  }

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/health") {
    send(res, 200, { ok: true, service: "hopster-scores" }, origin);
    return;
  }

  if (url.pathname !== "/api/scores") {
    send(res, 404, { error: "not_found" }, origin);
    return;
  }

  if (req.method === "GET") {
    const scores = load()
      .sort((a, b) => b.score - a.score)
      .slice(0, 25);
    send(res, 200, { scores }, origin);
    return;
  }

  if (req.method !== "POST") {
    send(res, 405, { error: "method" }, origin);
    return;
  }

  const ip = req.socket.remoteAddress || "unknown";
  if (limited(ip)) {
    send(res, 429, { error: "rate_limited" }, origin);
    return;
  }

  let raw = "";
  req.on("data", (c) => {
    raw += c;
    if (raw.length > 4000) req.destroy();
  });
  req.on("end", () => {
    let body;
    try {
      body = JSON.parse(raw || "{}");
    } catch {
      send(res, 400, { error: "json" }, origin);
      return;
    }
    const entry = {
      name: sanitizeName(body.name),
      score: clampScore(body.score),
      timestamp: Number(body.timestamp) || Date.now(),
    };
    const scores = load();
    scores.push(entry);
    scores.sort((a, b) => b.score - a.score);
    const trimmed = scores.slice(0, MAX);
    save(trimmed);
    send(res, 200, { ok: true, scores: trimmed.slice(0, 25) }, origin);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Hopster score API on http://127.0.0.1:${PORT} (file ${STORE})`);
});
