import { GameDef, fx } from "@/sdk/types";
import { bg, pcolor, pname, rrect, text, timer, INK } from "@/sdk/draw";

const W = 960, H = 540, TIME = 120, C = 110, OX = 90, OY = 130;
/** board[i] = tile number at cell i; 0 is the gap. Solved = 1..8 then the gap. */
type S = { ids: string[]; boards: Record<string, number[]>; t: number; win: string | null };
const neighbours = (i: number) => [i % 3 > 0 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].filter((j) => j >= 0 && j < 9);
const placed = (b: number[]) => b.filter((v, i) => v === (i + 1) % 9).length;

const game: GameDef<S> = {
  meta: {
    id: "puzzle-race", name: "Puzzle Race", category: "strategy", minPlayers: 1, maxPlayers: 4,
    description: "Everyone gets the same scrambled sliding puzzle. First to put it in order wins.",
    modes: ["online"], controls: ["pointer"], difficulty: "hard", minutes: 2,
    howTo: ["Tap a tile next to the gap to slide it.", "Arrange the tiles 1 to 8 in reading order with the gap last.", "The first to finish wins. After 2 minutes the most tiles in place wins."],
    style: "Chunky tiles", accent: "#7209b7",
  },
  W, H,
  init(players, rng) {
    const b = [1, 2, 3, 4, 5, 6, 7, 8, 0]; let gap = 8, prev = -1;
    for (let k = 0; k < 60; k++) { const opts = neighbours(gap).filter((j) => j !== prev), j = opts[Math.floor(rng() * opts.length)]; b[gap] = b[j]; b[j] = 0; prev = gap; gap = j; }
    if (placed(b) === 9) { b[8] = b[7]; b[7] = 0; }
    const ids = players.map((p) => p.id); return { ids, boards: Object.fromEntries(ids.map((id) => [id, [...b]])), t: TIME, win: null };
  },
  tick(s, _i, dt) { s.t -= dt; },
  action(s, pid, a) {
    const b = s.boards[pid]; if (!b || s.win || !Number.isInteger(a.i) || a.i < 0 || a.i > 8) return;
    const gap = b.indexOf(0); if (!neighbours(gap).includes(a.i)) return;
    b[gap] = b[a.i]; b[a.i] = 0; fx(s, "click");
    if (placed(b) === 9) { s.win = pid; fx(s, "win"); }
  },
  result(s) {
    if (!s.win && s.t > 0) return null;
    const sc = Object.fromEntries(s.ids.map((id) => [id, placed(s.boards[id]) + (id === s.win ? 100 : 0)])), best = Math.max(...Object.values(sc));
    return { scores: sc, winners: s.ids.filter((id) => sc[id] === best) };
  },
  render(g, s, env) {
    bg(g, W, H, "#f2e9ff"); const me = env.me && s.boards[env.me] ? env.me : s.ids[0], b = s.boards[me], c = pcolor(env.players, me);
    text(g, env.me && s.boards[env.me] ? "Your puzzle" : `${pname(env.players, me)}'s puzzle`, OX + C * 1.5, 100, 22, INK); rrect(g, OX - 10, OY - 10, C * 3 + 20, C * 3 + 20, 18, "#3a0ca3");
    b.forEach((v, i) => { if (!v) return; const x = OX + (i % 3) * C, y = OY + Math.floor(i / 3) * C; rrect(g, x + 5, y + 5, C - 10, C - 10, 14, v === i + 1 ? "#b9fbc0" : c); text(g, String(v), x + C / 2, y + C / 2 + 2, 52, "#fff", "center", INK); });
    timer(g, s.t, W - 80, 50); text(g, "Tiles in place", 720, 130, 22, INK);
    s.ids.forEach((id, k) => { const y = 160 + k * 70, n = placed(s.boards[id]); rrect(g, 540, y, 360, 56, 14, "#fff", INK, id === env.me ? 4 : 2); text(g, pname(env.players, id).slice(0, 10), 556, y + 28, 18, INK, "left"); for (let j = 0; j < 9; j++) rrect(g, 690 + j * 22, y + 18, 18, 20, 4, j < n ? pcolor(env.players, id) : "#e0e0e0", INK, 1.5); });
  },
  pointer(_s, env, ev) { if (ev.type !== "down" || !env.me) return null; const x = Math.floor((ev.x - OX) / C), y = Math.floor((ev.y - OY) / C); return x >= 0 && y >= 0 && x < 3 && y < 3 ? { i: y * 3 + x } : null; },
};
export default game;
