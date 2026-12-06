import { createHash } from "node:crypto";
import type { Server, Socket } from "socket.io";
import { z } from "zod";
import { GAMES, getGame } from "@/games";
import { Match } from "@/sdk/match";
import { SEAT_COLORS } from "@/sdk/colors";
import { placePoints, placements, SERIES_LENGTHS } from "@/sdk/series";
import type { PlayerInfo, Result } from "@/sdk/types";
import { cleanChat, cleanName } from "./chat";
import type { Store } from "./store";

interface RP { id: string; name: string; avatar: string; color: string; ready: boolean; connected: boolean; socketId: string | null; gone?: NodeJS.Timeout }
interface Series {
  games: string[];
  i: number;
  points: Record<string, number>;
  gained: Record<string, number>;
  ranks: Record<string, number>;
  scored: number;
  roster: Record<string, { name: string; avatar: string; color: string }>;
}
interface Room {
  code: string; hostId: string; isPublic: boolean; screen: boolean; gameId: string;
  players: RP[]; phase: "lobby" | "playing" | "results"; match: Match | null; matchIds: string[];
  result: Result | null; series: Series | null; loop: NodeJS.Timeout | null; last: Record<string, string>; rotation: boolean; emptySince: number;
}
const Hello = z.object({ token: z.string().min(8).max(64), name: z.string().max(40), avatar: z.string().max(8) });
const Create = z.object({ gameId: z.string().max(40).optional(), isPublic: z.boolean().optional(), screen: z.boolean().optional() });
const Code = z.object({ code: z.string().min(4).max(6) });
const InputMsg = z.object({ x: z.number(), y: z.number(), a: z.boolean(), b: z.boolean() });
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export function attachRooms(io: Server, store: Store) {
  const rooms = new Map<string, Room>();
  const mode = (r: Room) => (r.screen ? "phone" : "online");
  /** In screen mode the host is the big screen, not a player. */
  const seats = (r: Room) => r.players.filter((p) => !(r.screen && p.id === r.hostId));
  const pub = (r: Room) => ({
    code: r.code, hostId: r.hostId, isPublic: r.isPublic, screen: r.screen, gameId: r.gameId, phase: r.phase, rotation: r.rotation,
    players: r.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, color: p.color, ready: p.ready, connected: p.connected, screen: r.screen && p.id === r.hostId })),
    matchIds: r.matchIds, result: r.result, series: r.series,
  });
  const sync = (r: Room) => io.to(r.code).emit("room:state", pub(r));
  const recolor = (r: Room) => seats(r).forEach((p, i) => (p.color = SEAT_COLORS[i % SEAT_COLORS.length]));

  function stop(r: Room) { if (r.loop) clearInterval(r.loop); r.loop = null; r.match = null; r.last = {}; }
  function destroy(r: Room) { stop(r); r.players.forEach((p) => p.gone && clearTimeout(p.gone)); rooms.delete(r.code); }
  function remove(r: Room, id: string) {
    const p = r.players.find((x) => x.id === id); if (!p) return;
    if (p.gone) clearTimeout(p.gone);
    r.players = r.players.filter((x) => x.id !== id);
    if (!r.players.length) return destroy(r);
    if (r.hostId === id) {
      if (r.screen) { io.to(r.code).emit("room:closed", "The big screen left, so the party ended."); return destroy(r); }
      r.hostId = (r.players.find((x) => x.connected) || r.players[0]).id;
    }
    if (r.phase === "lobby") recolor(r);
    sync(r);
  }
  function sendViews(r: Room, force = false) {
    const m = r.match; if (!m) return;
    for (const p of r.players) {
      if (!p.socketId) continue;
      const v = m.view(r.matchIds.includes(p.id) ? p.id : null), json = JSON.stringify(v);
      if (!force && r.last[p.id] === json) continue;
      r.last[p.id] = json; io.to(p.socketId).emit("game:state", v);
    }
  }
  function finish(r: Room) {
    const m = r.match; if (!m || !m.over) return;
    sendViews(r, true);
    r.result = m.over; r.phase = "results";
    const infos = m.players;
    if (r.series && r.series.scored < r.series.i) {
      const series = r.series, ranks = placements(m.over, infos.map((p) => p.id)), gained: Record<string, number> = {};
      for (const p of infos) {
        const points = placePoints(ranks[p.id] ?? infos.length);
        series.points[p.id] = (series.points[p.id] ?? 0) + points;
        gained[p.id] = points;
        series.roster[p.id] = { name: p.name, avatar: p.avatar, color: p.color };
      }
      series.gained = gained;
      series.ranks = ranks;
      series.scored = series.i;
    }
    // Server-side score validation: results come only from the authoritative simulation, never from clients.
    store.recordMatch({ ts: Date.now(), gameId: r.gameId, players: infos.map((p) => ({ id: p.id, name: p.name, score: m.over!.scores[p.id] ?? 0, won: m.over!.winners.includes(p.id) && infos.length > 1 })) }, Object.fromEntries(infos.map((p) => [p.id, p.avatar])));
    if (r.loop) clearInterval(r.loop); r.loop = null;
    r.players.forEach((p) => (p.ready = false));
    sync(r);
  }
  function start(r: Room): string | null {
    const def = getGame(r.gameId); if (!def) return "Unknown game.";
    if (!def.meta.modes.includes(mode(r))) return `${def.meta.name} does not support ${r.screen ? "phone controllers" : "online play"}.`;
    const ps = seats(r).filter((p) => p.connected);
    if (ps.length < def.meta.minPlayers) return `Needs at least ${def.meta.minPlayers} players.`;
    if (ps.length > def.meta.maxPlayers) return `Supports at most ${def.meta.maxPlayers} players.`;
    if (ps.some((p) => !p.ready && p.id !== r.hostId)) return "Not everyone is ready.";
    stop(r); recolor(r);
    const infos: PlayerInfo[] = ps.map((p) => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar }));
    r.match = new Match(def, infos); r.matchIds = infos.map((p) => p.id); r.phase = "playing"; r.result = null;
    let n = 0, prev = Date.now();
    r.loop = setInterval(() => {
      const m = r.match; if (!m) return;
      const now = Date.now(); let steps = Math.min(6, Math.round((now - prev) / (1000 / 60))); prev = now;
      while (steps-- > 0 && !m.over) m.step(1 / 60);
      if (m.over) return finish(r);
      if (++n % 2 === 0) sendViews(r);
      if (!r.players.some((p) => p.connected)) { if (!r.emptySince) r.emptySince = now; else if (now - r.emptySince > 60000) destroy(r); } else r.emptySince = 0;
    }, 1000 / 60);
    sync(r); sendViews(r, true);
    return null;
  }

  io.on("connection", (socket: Socket) => {
    let me: { id: string; name: string; avatar: string } | null = null;
    let room: Room | null = null;
    let chatAt = 0;
    const self = () => room?.players.find((p) => p.id === me?.id);
    const isHost = () => !!room && !!me && room.hostId === me.id;
    const on = <T,>(ev: string, schema: z.ZodType<T> | null, fn: (data: T, ack: (r: any) => void) => void) =>
      socket.on(ev, (data: unknown, ack?: unknown) => {
        const reply = typeof ack === "function" ? (ack as (r: any) => void) : typeof data === "function" ? (data as (r: any) => void) : () => {};
        const parsed = schema ? schema.safeParse(data) : { success: true as const, data: undefined as T };
        if (!parsed.success) return reply({ ok: false, error: "Bad request." });
        if (!me && ev !== "hello") return reply({ ok: false, error: "Say hello first." });
        try { fn(parsed.data, reply); } catch (e) { console.error(ev, e); reply({ ok: false, error: "Server error." }); }
      });
    function leave() {
      const r = room, p = self(); room = null; if (!r || !p) return;
      socket.leave(r.code);
      if (p.socketId !== socket.id) return;
      remove(r, p.id);
    }
    function join(r: Room, reply: (r: any) => void) {
      if (room && room !== r) leave();
      let p = r.players.find((x) => x.id === me!.id);
      if (!p) {
        if (r.players.length >= 9) return reply({ ok: false, error: "This room is full." });
        p = { id: me!.id, name: me!.name, avatar: me!.avatar, color: "#888", ready: false, connected: true, socketId: socket.id };
        r.players.push(p); if (r.phase === "lobby") recolor(r); else p.color = SEAT_COLORS[(r.players.length - 1) % SEAT_COLORS.length];
      } else {
        if (p.gone) clearTimeout(p.gone); p.gone = undefined;
        if (p.socketId && p.socketId !== socket.id) io.to(p.socketId).emit("room:closed", "You joined from another tab.");
        p.connected = true; p.socketId = socket.id; p.name = me!.name; p.avatar = me!.avatar;
      }
      room = r; socket.join(r.code); delete r.last[p.id];
      reply({ ok: true, code: r.code }); sync(r);
      if (r.match) sendViews(r);
    }
    function create(o: z.infer<typeof Create>): Room {
      let code = ""; do { code = Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join(""); } while (rooms.has(code));
      const want = o.screen ? "phone" : "online";
      const gameId = o.gameId && getGame(o.gameId)?.meta.modes.includes(want) ? o.gameId : GAMES.find((g) => g.meta.modes.includes(want))!.meta.id;
      const r: Room = { code, hostId: me!.id, isPublic: !!o.isPublic && !o.screen, screen: !!o.screen, gameId, players: [], phase: "lobby", match: null, matchIds: [], result: null, series: null, loop: null, last: {}, rotation: false, emptySince: 0 };
      rooms.set(code, r); return r;
    }

    on("hello", Hello, (d, reply) => {
      const id = createHash("sha256").update(d.token).digest("hex").slice(0, 12);
      me = { id, name: cleanName(d.name), avatar: d.avatar || "🦊" };
      const p = self(); if (p) { p.name = me.name; p.avatar = me.avatar; sync(room!); }
      reply({ ok: true, id, name: me.name });
    });
    on("room:create", Create, (d, reply) => join(create(d), reply));
    on("room:join", Code, (d, reply) => { const r = rooms.get(d.code.toUpperCase()); if (!r) return reply({ ok: false, error: "Room not found. Check the code." }); join(r, reply); });
    on("room:quick", z.object({ gameId: z.string().max(40).optional() }), (d, reply) => {
      const open = [...rooms.values()].find((r) => r.isPublic && r.phase === "lobby" && r.players.some((p) => p.connected) && r.players.length < (getGame(r.gameId)?.meta.maxPlayers ?? 2) && (!d.gameId || r.gameId === d.gameId));
      join(open || create({ gameId: d.gameId, isPublic: true }), reply);
    });
    on("room:leave", null, (_d, reply) => { leave(); reply({ ok: true }); });
    on("room:set", z.object({ gameId: z.string().max(40).optional(), rotation: z.boolean().optional(), isPublic: z.boolean().optional() }), (d, reply) => {
      if (!room || !isHost() || room.phase === "playing") return reply({ ok: false, error: "Only the host can change this." });
      if (room.series && d.gameId !== undefined) return reply({ ok: false, error: "Cancel the tournament to pick a single game." });
      if (d.gameId) { const g = getGame(d.gameId); if (!g || !g.meta.modes.includes(mode(room))) return reply({ ok: false, error: "That game is not available in this kind of room." }); room.gameId = d.gameId; }
      if (d.rotation !== undefined) room.rotation = d.rotation;
      if (d.isPublic !== undefined && !room.screen) room.isPublic = d.isPublic;
      reply({ ok: true }); sync(room);
    });
    on("room:series", z.object({ games: z.array(z.string().max(40)).max(9) }), (d, reply) => {
      if (!room || !isHost() || room.phase !== "lobby") return reply({ ok: false, error: "Only the host can change this." });
      if (d.games.length === 0) {
        room.series = null;
        reply({ ok: true }); sync(room);
        return;
      }
      if (!(SERIES_LENGTHS as readonly number[]).includes(d.games.length)) return reply({ ok: false, error: "Pick 3, 5, 7 or 9 games." });
      const games = d.games.map((id) => getGame(id));
      if (games.some((game) => !game || !game.meta.modes.includes(mode(room!)))) return reply({ ok: false, error: "That game is not available in this kind of room." });
      const roster = Object.fromEntries(seats(room).map((p) => [p.id, { name: p.name, avatar: p.avatar, color: p.color }]));
      room.series = {
        games: d.games.slice(),
        i: 0,
        points: Object.fromEntries(seats(room).map((p) => [p.id, 0])),
        gained: {},
        ranks: {},
        scored: -1,
        roster,
      };
      room.gameId = d.games[0];
      reply({ ok: true }); sync(room);
    });
    on("room:ready", z.object({ ready: z.boolean() }), (d, reply) => { const p = self(); if (p && room) { p.ready = d.ready; sync(room); } reply({ ok: true }); });
    on("room:kick", z.object({ id: z.string().max(20) }), (d, reply) => {
      if (!room || !isHost() || d.id === me!.id) return reply({ ok: false, error: "Only the host can kick." });
      const p = room.players.find((x) => x.id === d.id); if (!p) return reply({ ok: false });
      if (p.socketId) { io.to(p.socketId).emit("room:closed", "The host removed you from the room."); io.sockets.sockets.get(p.socketId)?.leave(room.code); }
      remove(room, d.id); reply({ ok: true });
    });
    on("room:start", null, (_d, reply) => {
      if (!room || !isHost()) return reply({ ok: false, error: "Only the host can start." });
      if (room.phase === "playing") return reply({ ok: false, error: "Already playing." });
      const err = start(room); reply(err ? { ok: false, error: err } : { ok: true });
    });
    /** Rematch (same game) or next game in the rotation. Host only; guests are auto-ready for it. */
    on("room:again", z.object({ next: z.boolean().optional() }), (d, reply) => {
      if (!room || !isHost() || room.phase !== "results") return reply({ ok: false, error: "Only the host can do this." });
      if (room.series) {
        const series = room.series;
        if (series.i >= series.games.length - 1) return reply({ ok: false, error: "The tournament is over." });
        series.i++;
        const count = seats(room).filter((p) => p.connected).length;
        const fits = (id: string) => {
          const game = getGame(id);
          return !!game && game.meta.modes.includes(mode(room!)) && count >= game.meta.minPlayers && count <= game.meta.maxPlayers;
        };
        if (!fits(series.games[series.i])) {
          const available = GAMES.filter((g) => g.meta.modes.includes(mode(room!)) && count >= g.meta.minPlayers && count <= g.meta.maxPlayers);
          const fresh = available.filter((g) => !series.games.includes(g.meta.id));
          const pool = fresh.length ? fresh : available;
          if (pool.length) series.games[series.i] = pool[Math.floor(Math.random() * pool.length)].meta.id;
        }
        room.gameId = series.games[series.i];
      } else if (d.next) {
        const n = seats(room).filter((p) => p.connected).length, r = room;
        const pool = GAMES.filter((g) => g.meta.modes.includes(mode(r)) && n >= g.meta.minPlayers && n <= g.meta.maxPlayers && g.meta.id !== r.gameId);
        if (pool.length) room.gameId = pool[Math.floor(Math.random() * pool.length)].meta.id;
      }
      room.players.forEach((p) => (p.ready = true));
      const err = start(room); if (err) { room.phase = "lobby"; sync(room); }
      reply(err ? { ok: false, error: err } : { ok: true });
    });
    on("room:lobby", null, (_d, reply) => {
      if (room && isHost()) {
        stop(room); room.phase = "lobby"; room.result = null;
        if (room.series && room.series.scored === room.series.games.length - 1) room.series = null;
        else if (room.series && room.series.scored === room.series.i && room.series.i < room.series.games.length - 1) {
          room.series.i++; room.gameId = room.series.games[room.series.i];
        }
        room.players.forEach((p) => (p.ready = false)); recolor(room); sync(room);
      }
      reply({ ok: true });
    });
    on("room:chat", z.object({ text: z.string().max(300) }), (d, reply) => {
      const now = Date.now(); if (!room || now - chatAt < 700) return reply({ ok: false, error: "Slow down." }); chatAt = now;
      const text = cleanChat(d.text); if (text) io.to(room.code).emit("room:chat", { id: me!.id, name: me!.name, text, ts: now }); reply({ ok: true });
    });
    on("room:react", z.object({ emoji: z.enum(["👍", "😂", "🔥", "😱", "👏", "💀", "❤️", "🎉"]) }), (d) => { const now = Date.now(); if (room && now - chatAt > 300) { chatAt = now; io.to(room.code).emit("room:react", { id: me!.id, emoji: d.emoji }); } });
    on("game:input", InputMsg, (d) => { if (room?.match && me) room.match.setInput(me.id, d); });
    socket.on("game:action", (a: unknown) => {
      if (!room?.match || !me || JSON.stringify(a ?? null).length > 4000) return;
      try { room.match.act(me.id, a); } catch (e) { console.error("action", e); }
      if (room.match.over) finish(room); else sendViews(room);
    });
    socket.on("disconnect", () => {
      const r = room, p = self(); if (!r || !p || p.socketId !== socket.id) return;
      p.connected = false; p.socketId = null; p.ready = false;
      if (r.match) r.match.setInput(p.id, { x: 0, y: 0, a: false, b: false });
      // Reconnect window: the seat is kept for 45 s in the lobby and for the whole match while playing.
      const expire = () => { if (p.connected || rooms.get(r.code) !== r) return; if (r.phase === "playing") p.gone = setTimeout(expire, 5000); else remove(r, p.id); };
      p.gone = setTimeout(expire, 45000);
      if (!r.players.some((x) => x.connected) && r.phase !== "playing") setTimeout(() => { if (rooms.get(r.code) === r && !r.players.some((x) => x.connected)) destroy(r); }, 60000);
      sync(r);
    });
  });
  return { rooms };
}
