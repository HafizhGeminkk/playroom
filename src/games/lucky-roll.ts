import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, circle, pcolor, pname, rrect, text, INK } from "@/sdk/draw";
import { sidebar } from "@/sdk/kit";

const W = 960, H = 540, GOAL = 50;
type S = { ids: string[]; bank: Record<string, number>; turn: number; pot: number; die: number; bust: boolean; rolls: number; done: boolean };
const BTN = { roll: [330, 400, 240, 90], hold: [610, 400, 240, 90] } as const;
const PIPS: number[][] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

const game: GameDef<S> = {
  meta: {
    id: "lucky-roll", name: "Lucky Roll", category: "party", minPlayers: 2, maxPlayers: 4,
    description: "Roll to build your pot, bank it before a 1 wipes it out. First to 50.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "easy", minutes: 3,
    howTo: ["On your turn tap Roll. Whatever you roll is added to your pot.", "Tap Bank to keep the pot and pass the die.", "Roll a 1 and the pot is lost and your turn ends. First to bank 50 wins."],
    style: "Felt table", accent: "#2a9d8f",
  },
  W, H,
  init(players) { const ids = players.map((p) => p.id); return { ids, bank: Object.fromEntries(ids.map((id) => [id, 0])), turn: 0, pot: 0, die: 0, bust: false, rolls: 0, done: false }; },
  action(s, pid, a, rng) {
    if (s.done || s.ids[s.turn] !== pid) return;
    if (a.k === "roll") {
      s.die = 1 + Math.floor(rng() * 6); s.rolls++; s.bust = s.die === 1;
      if (s.bust) { s.pot = 0; s.turn = (s.turn + 1) % s.ids.length; fx(s, "wrong"); } else { s.pot += s.die; fx(s, "click"); }
    } else if (a.k === "hold" && s.pot > 0) {
      s.bank[pid] += s.pot; s.pot = 0; s.bust = false; s.die = 0;
      if (s.bank[pid] >= GOAL) { s.done = true; fx(s, "win"); } else { s.turn = (s.turn + 1) % s.ids.length; fx(s, "pass"); }
    }
  },
  turn: (s) => (s.done ? null : s.ids[s.turn]),
  result: (s) => (s.done ? byScore(s.bank) : null),
  render(g, s, env) {
    bg(g, W, H, "#264653"); sidebar(g, env, s.done ? null : s.ids[s.turn], s.bank, `First to ${GOAL}`);
    const id = s.ids[s.turn], c = pcolor(env.players, id);
    text(g, s.bust ? "Rolled a 1! Pot lost." : `${pname(env.players, id)}'s pot`, 590, 70, 26, "#fff", "center", INK); text(g, String(s.pot), 590, 130, 72, "#e9c46a", "center", INK);
    const dx = 520, dy = 190, ds = 140; rrect(g, dx, dy, ds, ds, 24, "#fff", s.bust ? "#e76f51" : INK, s.bust ? 8 : 4);
    for (const p of PIPS[s.die] || []) circle(g, dx + 30 + (p % 3) * 40, dy + 30 + Math.floor(p / 3) * 40, 12, INK, null);
    if (!s.die) text(g, "?", dx + ds / 2, dy + ds / 2, 70, "#ccc");
    rrect(g, ...BTN.roll, 20, c); text(g, "Roll", BTN.roll[0] + 120, BTN.roll[1] + 46, 40, "#fff", "center", INK);
    g.globalAlpha = s.pot > 0 ? 1 : 0.4; rrect(g, ...BTN.hold, 20, "#e9c46a"); text(g, "Bank", BTN.hold[0] + 120, BTN.hold[1] + 46, 40, "#fff", "center", INK); g.globalAlpha = 1;
  },
  pointer(_s, env, ev) {
    if (ev.type !== "down" || !env.me) return null;
    for (const k of ["roll", "hold"] as const) { const [x, y, w, h] = BTN[k]; if (ev.x >= x && ev.x <= x + w && ev.y >= y && ev.y <= y + h) return { k }; }
    return null;
  },
};
export default game;
