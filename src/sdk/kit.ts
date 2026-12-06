import { PlayerInfo, fx } from "./types";
import { text, INK } from "./draw";

export function ring(players: PlayerInfo[], cx: number, cy: number, r: number) {
  return players.map((p, i) => {
    const a = (i / players.length) * Math.PI * 2 - Math.PI / 2;
    return { id: p.id, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}
/** 3-2-1 start countdown. Returns true while the game should stay frozen. */
export function counting(s: { cd?: number }, dt: number): boolean {
  if (s.cd === undefined) s.cd = 3;
  if (s.cd <= 0) return false;
  const before = Math.ceil(s.cd);
  s.cd -= dt;
  if (Math.ceil(s.cd) !== before) fx(s, s.cd <= 0 ? "go" : "tick");
  return s.cd > 0;
}
export function drawCd(g: CanvasRenderingContext2D, s: { cd?: number }, w: number, h: number) {
  const cd = s.cd === undefined ? 3 : s.cd;
  if (cd > 0) text(g, String(Math.ceil(cd)), w / 2, h / 2, 140, "#fff", "center", INK);
}

import { blob, rrect, pcolor } from "./draw";
import type { Env } from "./types";
/** Left-hand player panel for board games: highlights whose turn it is. */
export function sidebar(g: CanvasRenderingContext2D, env: Env, turn: string | null, scores: Record<string, number | string>, note?: string) {
  env.players.forEach((p, i) => {
    const y = 80 + i * 86, on = p.id === turn;
    rrect(g, 20, y, 210, 70, 14, on ? "#fff" : "#ffffffaa", INK, on ? 4 : 2);
    blob(g, 58, y + 35, 20, pcolor(env.players, p.id));
    text(g, p.name.slice(0, 9) + (p.id === env.me ? " (you)" : ""), 90, y + 24, 16, INK, "left");
    text(g, String(scores[p.id] ?? ""), 90, y + 48, 20, INK, "left");
    if (on) text(g, "▶", 8, y + 35, 18, INK, "left");
  });
  if (note) text(g, note, 125, 80 + env.players.length * 86 + 24, 16, INK);
}
/** Map canvas coords to a board cell; returns null outside the board. */
export function cellAt(x: number, y: number, ox: number, oy: number, size: number, cols: number, rows = cols): [number, number] | null {
  const c = Math.floor((x - ox) / size), r = Math.floor((y - oy) / size);
  return c >= 0 && r >= 0 && c < cols && r < rows ? [c, r] : null;
}
/** Score map for games that keep `{id, score}` per player. */
export const scores = (ps: { id: string; score: number }[]) => Object.fromEntries(ps.map((p) => [p.id, p.score]));
