import { GameDef, byScore, fx, pick } from "@/sdk/types";
import { bg, pcolor, pname, rrect, text, timer, INK } from "@/sdk/draw";

const W = 960, H = 540, AX = 20, AY = 64, AW = 660, AH = 456, DRAW = 40, SHOW = 4, MAXPTS = 2600;
const WORDS = ["house", "tree", "sun", "cat", "fish", "car", "boat", "pizza", "robot", "guitar", "banana", "rocket", "snake", "umbrella", "bicycle", "glasses", "flower", "cloud", "mountain", "ghost", "crown", "ladder", "spider", "balloon", "candle", "bridge", "castle", "dragon", "elephant", "rainbow", "volcano", "airplane", "butterfly", "camera", "clock", "donut", "hammer", "island", "key", "lamp", "moon", "octopus", "penguin", "snowman", "train", "turtle", "whale", "anchor", "cactus", "drum"];
type S = { ids: string[]; turn: number; n: number; total: number; word: string; used: string[]; pts: number[]; t: number; phase: "draw" | "show"; got: Record<string, boolean>; scores: Record<string, number>; feed: [string, string][] };
function begin(s: S, rng: () => number) { let w = pick(WORDS, rng); for (let k = 0; k < 20 && s.used.includes(w); k++) w = pick(WORDS, rng); s.word = w; s.used.push(w); s.pts = []; s.t = 0; s.phase = "draw"; s.feed = []; for (const id of s.ids) s.got[id] = false; }
const end = (s: S) => { s.phase = "show"; s.t = 0; fx(s, "go"); };
// Pen state lives on the drawing device only; it is not part of the synced game state.
let pen = false, lx = 0, ly = 0;

const game: GameDef<S, any> = {
  meta: {
    id: "draw-and-guess", name: "Draw & Guess", category: "party", minPlayers: 2, maxPlayers: 8,
    description: "One player draws a secret word, everyone else races to type it.",
    modes: ["online"], controls: ["pointer", "text"], difficulty: "easy", minutes: 4,
    howTo: ["The artist sees a secret word and draws it with a finger or mouse.", "Everyone else types guesses. Faster correct guesses score more.", "The artist scores for every player who gets it. Everyone draws."],
    style: "Marker on paper", accent: "#f15bb5",
  },
  W, H,
  init(players, rng) { const ids = players.map((p) => p.id); const s: S = { ids, turn: 0, n: 0, total: ids.length <= 3 ? ids.length * 2 : ids.length, word: "", used: [], pts: [], t: 0, phase: "draw", got: {}, scores: Object.fromEntries(ids.map((id) => [id, 0])), feed: [] }; begin(s, rng); return s; },
  tick(s, _i, dt, rng) {
    s.t += dt;
    if (s.phase === "draw" && s.t >= DRAW) end(s);
    else if (s.phase === "show" && s.t >= SHOW) { s.n++; s.turn = s.n % s.ids.length; if (s.n < s.total) begin(s, rng); }
  },
  action(s, pid, a) {
    if (s.phase !== "draw" || s.n >= s.total) return;
    const artist = s.ids[s.turn];
    if (pid === artist) {
      if (a.clear === true) { s.pts = []; return; }
      if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || (a.d !== 0 && a.d !== 1) || s.pts.length >= MAXPTS) return;
      const x = Math.round(Math.max(0, Math.min(AW, a.x))), y = Math.round(Math.max(0, Math.min(AH, a.y)));
      if (a.d === 0) s.pts.push(-1, -1); s.pts.push(x, y); return;
    }
    if (typeof a.text !== "string" || s.got[pid]) return;
    const guess = a.text.trim().toLowerCase().slice(0, 24); if (!guess) return;
    if (guess === s.word) {
      s.got[pid] = true; s.scores[pid] += 40 + Math.round(60 * (1 - s.t / DRAW)); s.scores[artist] += 25; fx(s, "win");
      s.feed = [...s.feed.slice(-6), [pid, "got it!"]];
      if (s.ids.every((id) => id === artist || s.got[id])) end(s);
    } else { s.feed = [...s.feed.slice(-6), [pid, guess]]; fx(s, "click"); }
  },
  view(s, pid) { const see = s.phase === "show" || pid === s.ids[s.turn] || (!!pid && s.got[pid]); return { ...s, used: undefined, word: see ? s.word : "", hint: s.word.replace(/\S/g, "_ ").trim() }; },
  result: (s) => (s.n >= s.total ? byScore(s.scores) : null),
  render(g, v, env) {
    bg(g, W, H, "#fde4f2"); const artist = v.ids[v.turn], me = env.me === artist;
    text(g, v.phase === "show" ? `It was "${v.word}"` : me ? `Draw: ${v.word}` : v.word ? `Correct: ${v.word}` : `${pname(env.players, artist)} is drawing   ${v.hint}`, AX, 32, 26, INK, "left");
    if (v.phase === "draw") timer(g, DRAW - v.t, AX + AW - 40, 32);
    rrect(g, AX, AY, AW, AH, 14, "#fff");
    g.save(); g.beginPath(); g.rect(AX, AY, AW, AH); g.clip(); g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
    let start = true;
    for (let i = 0; i < v.pts.length; i += 2) { const x = v.pts[i], y = v.pts[i + 1]; if (x < 0) { start = true; continue; } if (start) { g.moveTo(AX + x, AY + y); g.lineTo(AX + x + 0.1, AY + y); start = false; } else g.lineTo(AX + x, AY + y); }
    g.stroke(); g.restore();
    if (me && v.phase === "draw") { rrect(g, AX + 10, AY + AH - 46, 90, 36, 10, "#ffd23f"); text(g, "Clear", AX + 55, AY + AH - 27, 18); }
    text(g, `Round ${Math.min(v.n + 1, v.total)} / ${v.total}`, 820, 32, 18);
    v.ids.forEach((id: string, i: number) => {
      const y = 64 + i * 34; rrect(g, 700, y, 240, 28, 8, v.got[id] ? "#b9fbc0" : "#fff", INK, id === env.me ? 4 : 2);
      g.fillStyle = pcolor(env.players, id); g.beginPath(); g.arc(716, y + 14, 8, 0, 7); g.fill();
      text(g, (id === artist ? "✏ " : "") + pname(env.players, id).slice(0, 10), 730, y + 15, 15, INK, "left"); text(g, String(v.scores[id]), 930, y + 15, 16, INK, "right");
    });
    const fy = 64 + v.ids.length * 34 + 14;
    v.feed.slice(-Math.max(1, Math.floor((H - fy) / 22))).forEach((f: [string, string], i: number) => text(g, `${pname(env.players, f[0]).slice(0, 8)}: ${f[1]}`, 702, fy + i * 22, 14, f[1] === "got it!" ? "#0a8f5b" : "#555", "left"));
  },
  pointer(v, env, ev) {
    if (ev.type === "up") { pen = false; return null; }
    if (v.phase !== "draw" || env.me !== v.ids[v.turn]) return null;
    const x = ev.x - AX, y = ev.y - AY;
    if (ev.type === "down") { if (x > 10 && x < 100 && y > AH - 46 && y < AH - 10) return { clear: true }; if (x < 0 || y < 0 || x > AW || y > AH) return null; pen = true; lx = x; ly = y; return { d: 0, x, y }; }
    if (!pen || Math.hypot(x - lx, y - ly) < 5) return null;
    lx = x; ly = y; return { d: 1, x, y };
  },
};
export default game;
