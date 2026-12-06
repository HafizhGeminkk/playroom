import { GameDef, byScore, fx, shuffle } from "@/sdk/types";
import { bg, hud, rrect, text, timer, wrap, INK } from "@/sdk/draw";

const W = 960, H = 540, ROUNDS = 8, ASK = 12, SHOW = 3.5;
/** Original question bank: [question, correct answer, wrong, wrong, wrong]. */
const BANK: string[][] = [
  ["Which planet has the most known moons?", "Saturn", "Mars", "Venus", "Mercury"],
  ["How many sides does a hexagon have?", "6", "5", "7", "8"],
  ["Which ocean is the largest?", "Pacific", "Atlantic", "Indian", "Arctic"],
  ["What gas do plants take in from the air?", "Carbon dioxide", "Oxygen", "Helium", "Nitrogen"],
  ["Which country is home to the kangaroo?", "Australia", "Brazil", "Kenya", "India"],
  ["What is the capital of Japan?", "Tokyo", "Osaka", "Kyoto", "Seoul"],
  ["How many minutes are in two hours?", "120", "100", "90", "140"],
  ["Which instrument has 88 keys?", "Piano", "Guitar", "Violin", "Flute"],
  ["What is frozen water called?", "Ice", "Steam", "Fog", "Dew"],
  ["Which animal is the tallest on land?", "Giraffe", "Elephant", "Camel", "Moose"],
  ["What colour do blue and yellow make?", "Green", "Purple", "Orange", "Brown"],
  ["How many continents are there?", "7", "5", "6", "8"],
  ["Which is the smallest prime number?", "2", "1", "3", "0"],
  ["What is the capital of Australia?", "Canberra", "Sydney", "Melbourne", "Perth"],
  ["Which sport uses a shuttlecock?", "Badminton", "Tennis", "Squash", "Cricket"],
  ["What is the hardest natural material?", "Diamond", "Gold", "Iron", "Quartz"],
  ["How many legs does a spider have?", "8", "6", "10", "12"],
  ["Which organ pumps blood around the body?", "Heart", "Lungs", "Liver", "Kidney"],
  ["Which Indonesian island is Jakarta on?", "Java", "Sumatra", "Bali", "Sulawesi"],
  ["Which language has the most native speakers?", "Mandarin Chinese", "English", "Spanish", "Hindi"],
  ["What do bees make?", "Honey", "Silk", "Wax paper", "Milk"],
  ["How many players are on a football team on the pitch?", "11", "9", "10", "12"],
  ["Which planet is known as the Red Planet?", "Mars", "Jupiter", "Venus", "Neptune"],
  ["What is 9 × 7?", "63", "56", "72", "49"],
  ["Which metal is liquid at room temperature?", "Mercury", "Silver", "Tin", "Zinc"],
  ["What is the longest river in Africa?", "Nile", "Congo", "Niger", "Zambezi"],
  ["How many strings does a standard guitar have?", "6", "4", "5", "7"],
  ["Which bird cannot fly?", "Penguin", "Eagle", "Parrot", "Swallow"],
  ["What is the boiling point of water at sea level?", "100 °C", "90 °C", "80 °C", "120 °C"],
  ["Which shape has three sides?", "Triangle", "Square", "Circle", "Pentagon"],
  ["What is the main ingredient of tempeh?", "Soybeans", "Rice", "Corn", "Peanuts"],
  ["Which continent is the Sahara in?", "Africa", "Asia", "Australia", "South America"],
  ["How many days are in a leap year?", "366", "365", "364", "367"],
  ["What do you call a baby cat?", "Kitten", "Cub", "Pup", "Foal"],
  ["Which is the closest star to Earth?", "The Sun", "Sirius", "Polaris", "Vega"],
  ["What is half of 250?", "125", "115", "135", "150"],
  ["Which sea creature has eight arms?", "Octopus", "Starfish", "Crab", "Jellyfish"],
  ["What is the square root of 144?", "12", "14", "11", "13"],
  ["Which country invented pizza?", "Italy", "France", "Greece", "Spain"],
  ["How many colours are in a rainbow?", "7", "6", "8", "5"],
];
type S = { ids: string[]; order: number[]; q: number; opts: string[]; ans: number; phase: "ask" | "show"; t: number; picks: Record<string, number>; at: Record<string, number>; gain: Record<string, number>; scores: Record<string, number> };
function ask(s: S, rng: () => number) { const b = BANK[s.order[s.q]]; s.opts = shuffle(b.slice(1), rng); s.ans = s.opts.indexOf(b[1]); s.phase = "ask"; s.t = 0; for (const id of s.ids) { s.picks[id] = -1; s.at[id] = 0; s.gain[id] = 0; } }
function reveal(s: S) { s.phase = "show"; s.t = 0; for (const id of s.ids) if (s.picks[id] === s.ans) { s.gain[id] = 50 + Math.round(50 * (1 - s.at[id] / ASK)); s.scores[id] += s.gain[id]; } fx(s, "win"); }
const box = (i: number) => ({ x: 60 + (i % 2) * 430, y: 250 + Math.floor(i / 2) * 120, w: 410, h: 100 });
const COL = ["#ff5a5f", "#3a86ff", "#ffbe0b", "#06d6a0"];

const game: GameDef<S, any> = {
  meta: {
    id: "quiz-show", name: "Quiz Show", category: "party", minPlayers: 1, maxPlayers: 8,
    description: "Eight quick general-knowledge questions. Right answers score, fast right answers score more.",
    modes: ["online"], controls: ["pointer"], difficulty: "easy", minutes: 2,
    howTo: ["Tap one of the four answers before the timer runs out.", "Correct answers score 50–100 depending on speed.", "Most points after 8 questions wins."],
    style: "Game-show panels", accent: "#7b2cbf",
  },
  W, H,
  init(players, rng) { const ids = players.map((p) => p.id); const s: S = { ids, order: shuffle(BANK.map((_, i) => i), rng).slice(0, ROUNDS), q: 0, opts: [], ans: 0, phase: "ask", t: 0, picks: {}, at: {}, gain: {}, scores: Object.fromEntries(ids.map((id) => [id, 0])) }; ask(s, rng); return s; },
  tick(s, _i, dt, rng) {
    s.t += dt;
    if (s.phase === "ask" && s.t >= ASK) reveal(s);
    else if (s.phase === "show" && s.t >= SHOW) { s.q++; if (s.q < ROUNDS) ask(s, rng); }
  },
  action(s, pid, a) {
    if (s.phase !== "ask" || s.q >= ROUNDS || s.picks[pid] !== -1 || !Number.isInteger(a.i) || a.i < 0 || a.i > 3) return;
    s.picks[pid] = a.i; s.at[pid] = s.t; fx(s, "click");
    if (s.ids.every((id) => s.picks[id] !== -1)) reveal(s);
  },
  // Hide the answer and other players' picks until the reveal.
  view(s, pid) {
    const q = BANK[s.order[Math.min(s.q, ROUNDS - 1)]][0];
    if (s.phase === "show") return { ...s, order: undefined, question: q };
    return { ...s, order: undefined, question: q, ans: -1, at: undefined, picks: Object.fromEntries(s.ids.map((id) => [id, id === pid ? s.picks[id] : s.picks[id] === -1 ? -1 : 9])) };
  },
  result: (s) => (s.q >= ROUNDS ? byScore(s.scores) : null),
  render(g, v, env) {
    bg(g, W, H, "#3c096c"); hud(g, env.players, v.scores, W, env.me);
    text(g, `Question ${Math.min(v.q + 1, ROUNDS)} / ${ROUNDS}`, 60, 70, 20, "#e0aaff", "left");
    if (v.phase === "ask") timer(g, ASK - v.t, W - 80, 70);
    wrap(g, v.question, W / 2, 130, 820, 34, "#fff");
    const mine = env.me ? v.picks[env.me] : -1;
    v.opts.forEach((o: string, i: number) => {
      const b = box(i), show = v.phase === "show", right = show && i === v.ans;
      g.globalAlpha = show && !right ? 0.4 : 1;
      rrect(g, b.x, b.y, b.w, b.h, 18, right ? "#06d6a0" : COL[i], mine === i ? "#fff" : INK, mine === i ? 7 : 3);
      text(g, o, b.x + b.w / 2, b.y + b.h / 2, 30, "#fff", "center", INK); g.globalAlpha = 1;
    });
    const done = v.ids.filter((id: string) => v.picks[id] !== -1).length;
    text(g, v.phase === "ask" ? `${done} / ${v.ids.length} answered` : env.me && v.gain[env.me] ? `Correct! +${v.gain[env.me]}` : env.me ? "No points this time" : "", W / 2, 505, 22, "#ffd23f");
  },
  pointer(v, _env, ev) { if (ev.type !== "down") return null; for (let i = 0; i < 4; i++) { const b = box(i); if (ev.x >= b.x && ev.x <= b.x + b.w && ev.y >= b.y && ev.y <= b.y + b.h) return { i }; } return null; },
};
export default game;
