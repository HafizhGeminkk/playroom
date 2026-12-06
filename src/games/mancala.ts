import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, circle, pcolor, rrect, text, INK } from "@/sdk/draw";
import { sidebar } from "@/sdk/kit";

const W = 960, H = 540;
/** pits 0-5 belong to seat 0 (store 6), pits 7-12 to seat 1 (store 13). Sowing runs counter-clockwise. */
type S = { ids: string[]; pits: number[]; turn: number; done: boolean };
const pos = (i: number) => (i === 6 ? { x: 905, y: 270 } : i === 13 ? { x: 295, y: 270 } : i < 6 ? { x: 375 + i * 90, y: 365 } : { x: 375 + (12 - i) * 90, y: 175 });

const game: GameDef<S> = {
  meta: {
    id: "mancala", name: "Mancala", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "Sow seeds around the board and bank more than your rival.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "medium", minutes: 5,
    howTo: ["Tap one of your pits to sow its seeds one by one, counter-clockwise.", "Finish in your store to go again. Finish in your own empty pit to capture the seeds opposite.", "When one side is empty the game ends. Most seeds banked wins."],
    style: "Carved wood", accent: "#bc6c25",
  },
  W, H,
  init: (players) => ({ ids: players.map((p) => p.id), pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turn: 0, done: false }),
  action(s, pid, a) {
    const k = s.turn, lo = k * 7;
    if (s.done || s.ids[k] !== pid || !Number.isInteger(a.i) || a.i < lo || a.i > lo + 5 || !s.pits[a.i]) return;
    let n = s.pits[a.i], i = a.i; s.pits[i] = 0; const mine = lo + 6, theirs = (1 - k) * 7 + 6;
    while (n > 0) { i = (i + 1) % 14; if (i === theirs) continue; s.pits[i]++; n--; }
    fx(s, "drop");
    if (i !== mine && i >= lo && i <= lo + 5 && s.pits[i] === 1 && s.pits[12 - i] > 0) { s.pits[mine] += s.pits[12 - i] + 1; s.pits[i] = 0; s.pits[12 - i] = 0; fx(s, "eat"); }
    const empty = (side: number) => s.pits.slice(side * 7, side * 7 + 6).every((v) => !v);
    if (empty(0) || empty(1)) { for (const side of [0, 1]) for (let j = side * 7; j < side * 7 + 6; j++) { s.pits[side * 7 + 6] += s.pits[j]; s.pits[j] = 0; } s.done = true; fx(s, "win"); return; }
    if (i !== mine) s.turn = 1 - k;
  },
  turn: (s) => (s.done ? null : s.ids[s.turn]),
  result: (s) => (s.done ? byScore({ [s.ids[0]]: s.pits[6], [s.ids[1]]: s.pits[13] }) : null),
  render(g, s, env) {
    bg(g, W, H, "#fefae0"); sidebar(g, env, s.done ? null : s.ids[s.turn], { [s.ids[0]]: s.pits[6], [s.ids[1]]: s.pits[13] }, "Bottom row: seat 1");
    rrect(g, 250, 90, 700, 360, 40, "#dda15e");
    s.pits.forEach((n, i) => {
      const p = pos(i), store = i === 6 || i === 13, owner = i < 7 ? 0 : 1, live = !s.done && !store && owner === s.turn && n > 0;
      if (store) rrect(g, p.x - 34, 130, 68, 280, 34, "#bc6c25", pcolor(env.players, s.ids[owner]), 5); else circle(g, p.x, p.y, 38, "#bc6c25", live ? pcolor(env.players, s.ids[owner]) : INK, live ? 6 : 3);
      for (let k = 0; k < Math.min(n, 14); k++) { const a = k * 2.4, r = store ? 6 + (k % 5) * 5 : k === 0 ? 0 : 10 + (k % 3) * 7; circle(g, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * (store ? 3.2 : 1), 7, ["#fefae0", "#606c38", "#283618", "#e9edc9"][k % 4], INK, 1.5); }
      text(g, String(n), p.x, store ? 430 : p.y + (owner ? -54 : 54), 20, INK);
    });
  },
  pointer(s, env, ev) {
    if (ev.type !== "down" || !env.me) return null; const k = s.ids.indexOf(env.me);
    for (let i = k * 7; i < k * 7 + 6; i++) { const p = pos(i); if (Math.hypot(ev.x - p.x, ev.y - p.y) < 40) return { i }; }
    return null;
  },
};
export default game;
