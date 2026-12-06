# PLAYROOM

One platform. Many games. Endless moments. A browser party-game platform: 50 playable mini-games, played on one device, in online rooms, or on a big screen with phones as controllers. No downloads, no accounts.

## Run

```bash
npm install
npm run dev          # http://localhost:3000 (Next.js + Socket.IO in one Node process)
npm run build && npm start   # production
```

Environment: `PORT` (default 3000), `PLAYROOM_DB` (path of the JSON database, default `data/db.json`; `memory` keeps nothing).

## Test

```bash
npm run typecheck
npm test             # Vitest: every game fuzzed to a full result at min and max players, hidden-information checks
npm run test:e2e     # Playwright: builds, starts the server, drives real browsers (run `npx playwright install chromium` once)
```

## How it fits together

| Part | Where | Notes |
|---|---|---|
| Game SDK | `src/sdk` | `GameDef` (metadata, `init`, `tick`, `action`, `view`, `result`, `render`, `pointer`), `Match` lifecycle, canvas helpers |
| Games | `src/games/*.ts` | One file per game, registered in `src/games/index.ts` |
| Local runtime | `src/app/play/[id]` | Runs `Match` in the browser; keyboard schemes and on-screen pads |
| Room server | `src/server/rooms.ts` | Rooms, codes, ready, kick, reconnect, rematch, Quick Play, chat; runs `Match` at 60 Hz and sends each player their own view |
| Online client | `src/app/room/[code]` | Lobby, QR, invite link, game stage, results |
| Phone controller | `src/app/pad/[code]` | Phone joins the screen's room and sends stick/button input only |
| Storage | `src/server/store.ts` | `Store` interface, JSON `FileStore`; Postgres mapping in `docs/supabase-schema.sql` |

Game state is plain JSON and the simulation is the same code on client and server. Online, clients send only inputs and actions; the server validates them (Zod plus per-game checks), simulates, and records results, so scores cannot be submitted by a client.

## Deploy

The app needs a long-lived Node process with WebSockets, so serverless hosts (Netlify, Vercel functions) cannot run it. Use the `Dockerfile` on Render (`render.yaml`), Fly.io, Railway or any VPS. Mount a volume at `/data` to keep profiles and leaderboards. Run a single instance: rooms live in process memory.

## Docs

- [Game catalog and status](docs/GAMES.md)
- [Adding a game](docs/ADDING_A_GAME.md)
- [Design research notes](docs/RESEARCH.md)
- [Assets and licences](docs/LICENSES.md)
- [Limitations and roadmap](docs/LIMITATIONS_AND_ROADMAP.md)
