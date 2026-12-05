# Hopster web highscore API

Minimal HTTPS-ready JSON service. Stores **display name, score, timestamp** only.

## Local

```bash
cd server
npm start
# GET/POST http://127.0.0.1:8787/api/scores
```

The Vite app proxies `/api` to this port during `npm run dev`.

## Deploy

Any Node 18+ host (Fly.io, Railway, a VPS behind Caddy/nginx):

```bash
PORT=8787 node server.mjs
```

Put TLS in front. Then open the PWA with `?api=https://your-host.example`.

Environment:

- `PORT` — listen port (default 8787)
- `HOPSTER_SCORE_FILE` — JSON path (default `./scores.json`)

No accounts, no cookies, no Firebase. Rate limit: 20 POSTs / IP / minute.
