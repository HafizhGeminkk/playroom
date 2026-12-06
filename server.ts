import { createServer } from "node:http";
import path from "node:path";
import next from "next";
import { Server } from "socket.io";
import { attachRooms } from "./src/server/rooms";
import { FileStore } from "./src/server/store";
import { GAME_MAP } from "./src/games";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT || 3000);
const app = next({ dev });
const handle = app.getRequestHandler();
const store = new FileStore(process.env.PLAYROOM_DB === "memory" ? null : process.env.PLAYROOM_DB || path.join(process.cwd(), "data", "db.json"));

let rooms: ReturnType<typeof attachRooms>["rooms"] | null = null;
app.prepare().then(() => {
  const server = createServer((req, res) => {
    const url = new URL(req.url || "/", "http://x");
    const json = (code: number, body: unknown) => { res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
    if (url.pathname === "/api/health") return json(200, { ok: true });
    if (url.pathname === "/api/leaderboard") {
      const game = url.searchParams.get("game") || undefined;
      if (game && !GAME_MAP[game]) return json(400, { error: "unknown game" });
      const since = url.searchParams.get("period") === "week" ? Date.now() - 7 * 864e5 : undefined;
      return json(200, { rows: store.leaderboard({ gameId: game, since }) });
    }
    const m = url.pathname.match(/^\/api\/profile\/([a-f0-9]{12})$/);
    if (m) return json(200, { profile: store.profile(m[1]) });
    const rm = url.pathname.match(/^\/api\/room\/([A-Za-z]{4})$/);
    if (rm) { const r = rooms?.get(rm[1].toUpperCase()); return json(200, { exists: !!r, screen: !!r?.screen }); }
    handle(req, res);
  });
  const io = new Server(server, { maxHttpBufferSize: 1e5, perMessageDeflate: { threshold: 1024 } });
  rooms = attachRooms(io, store).rooms;
  server.listen(port, () => console.log(`PLAYROOM ready on http://localhost:${port}`));
});
