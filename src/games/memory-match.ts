import { GameDef, byScore, fx, shuffle } from "@/sdk/types";
import { bg, rrect, text, INK } from "@/sdk/draw";
import { cellAt, sidebar } from "@/sdk/kit";

const W = 960, H = 540, COLS = 6, ROWS = 4, C = 104, OX = 290, OY = 60;
const FACES = ["🍉", "🚀", "🎸", "🦊", "🌵", "🍩", "⚽", "🎲", "🐙", "🌈", "🔑", "🍄"];
type S = { ids: string[]; cards: number[]; up: number[]; gone: boolean[]; turn: number; score: number[]; wait: number };

const game: GameDef<S> = {
  meta: {
    id: "memory-match", name: "Memory Match", category: "strategy", minPlayers: 2, maxPlayers: 4,
    description: "Flip two cards. Find a pair to score and go again.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "easy", minutes: 4,
    howTo: ["On your turn, tap two face-down cards.", "A matching pair scores a point and earns another turn.", "Most pairs when the table is clear wins."],
    style: "Sticker cards", accent: "#f15bb5",
  },
  W, H,
  init: (players, rng) => ({ ids: players.map((p) => p.id), cards: shuffle([...Array(12).keys(), ...Array(12).keys()], rng), up: [], gone: new Array(24).fill(false), turn: 0, score: players.map(() => 0), wait: 0 }),
  tick(s, _i, dt) {
    if (s.wait <= 0) return; s.wait -= dt; if (s.wait > 0) return;
    const [a, b] = s.up;
    if (s.cards[a] === s.cards[b]) { s.gone[a] = s.gone[b] = true; s.score[s.turn]++; fx(s, "win"); } else s.turn = (s.turn + 1) % s.ids.length;
    s.up = [];
  },
  action(s, pid, a) {
    if (s.wait > 0 || s.ids[s.turn] !== pid || !Number.isInteger(a.i) || a.i < 0 || a.i >= 24 || s.gone[a.i] || s.up.includes(a.i)) return;
    s.up.push(a.i); fx(s, "drop"); if (s.up.length === 2) s.wait = 1.1;
  },
  turn: (s) => s.ids[s.turn],
  result: (s) => (s.gone.every(Boolean) ? byScore(Object.fromEntries(s.ids.map((id, i) => [id, s.score[i]]))) : null),
  render(g, s, env) {
    bg(g, W, H, "#fde4f2"); sidebar(g, env, s.ids[s.turn], Object.fromEntries(s.ids.map((id, i) => [id, `${s.score[i]} pairs`])));
    for (let i = 0; i < 24; i++) {
      if (s.gone[i]) continue; const x = OX + (i % COLS) * C, y = OY + Math.floor(i / COLS) * C, up = s.up.includes(i);
      rrect(g, x + 6, y + 6, C - 12, C - 12, 14, up ? "#fff" : "#9b5de5");
      if (up) text(g, FACES[s.cards[i]], x + C / 2, y + C / 2 + 4, 50); else text(g, "?", x + C / 2, y + C / 2 + 2, 40, "#c8a8f5");
    }
  },
  pointer(s, env, ev) { if (ev.type !== "down") return null; const c = cellAt(ev.x, ev.y, OX, OY, C, COLS, ROWS); return c ? { i: c[1] * COLS + c[0] } : null; },
};
export default game;
