import { PlayerInfo } from "./types";
type G = CanvasRenderingContext2D;
export const INK = "#1b1b1f";
export const FONT = '"Lilita One", "DM Sans", system-ui, sans-serif';

export function bg(g: G, w: number, h: number, color: string) { g.fillStyle = color; g.fillRect(0, 0, w, h); }
export function text(g: G, s: string, x: number, y: number, size = 24, color = INK, align: CanvasTextAlign = "center", outline?: string) {
  g.font = `${size}px ${FONT}`; g.textAlign = align; g.textBaseline = "middle";
  if (outline) { g.lineWidth = Math.max(3, size / 6); g.strokeStyle = outline; g.lineJoin = "round"; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
}
export function rrect(g: G, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke: string | null = INK, lw = 3) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}
export function circle(g: G, x: number, y: number, r: number, fill?: string, stroke: string | null = INK, lw = 3) {
  g.beginPath(); g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}
/** The PLAYROOM mascot body: an outlined blob with eyes looking along (dx,dy). */
export function blob(g: G, x: number, y: number, r: number, color: string, dx = 0, dy = 0, dead = false) {
  circle(g, x, y, r, dead ? "#9a9aa3" : color);
  const ex = dx * r * 0.25, ey = dy * r * 0.25, er = r * 0.26;
  for (const sx of [-1, 1]) {
    if (dead) { text(g, "x", x + sx * r * 0.36, y - r * 0.1, r * 0.7, INK); continue; }
    circle(g, x + sx * r * 0.36 + ex, y - r * 0.12 + ey, er, "#fff", INK, 2);
    circle(g, x + sx * r * 0.36 + ex * 1.6, y - r * 0.12 + ey * 1.6, er * 0.45, INK, null);
  }
}
export function label(g: G, name: string, x: number, y: number, color = INK) { text(g, name.slice(0, 10), x, y, 14, color, "center", "#fff"); }
/** Score chips along the top. */
export function hud(g: G, players: PlayerInfo[], scores: Record<string, number | string>, w: number, me?: string | null, y = 8) {
  const cw = Math.min(150, (w - 16) / players.length - 6);
  const total = players.length * (cw + 6) - 6; let x = (w - total) / 2;
  for (const p of players) {
    rrect(g, x, y, cw, 30, 10, p.color, INK, p.id === me ? 4 : 2);
    text(g, `${p.name.slice(0, 8)}  ${scores[p.id] ?? 0}`, x + cw / 2, y + 16, 16, "#fff", "center", INK);
    x += cw + 6;
  }
}
export function timer(g: G, secs: number, x: number, y: number) {
  const s = Math.max(0, Math.ceil(secs));
  rrect(g, x - 34, y - 16, 68, 32, 10, s <= 5 ? "#ff5a5f" : "#fff");
  text(g, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, x, y + 1, 18, s <= 5 ? "#fff" : INK);
}
export function banner(g: G, s: string, w: number, h: number, sub?: string) {
  g.fillStyle = "rgba(27,27,31,.55)"; g.fillRect(0, h / 2 - 60, w, 120);
  text(g, s, w / 2, h / 2 - (sub ? 12 : 0), 48, "#fff", "center", INK);
  if (sub) text(g, sub, w / 2, h / 2 + 32, 20, "#ffe66d", "center", INK);
}
export const pcolor = (players: PlayerInfo[], id: string) => players.find((p) => p.id === id)?.color || "#888";
export const pname = (players: PlayerInfo[], id: string) => players.find((p) => p.id === id)?.name || "?";
/** Word-wrapped text; returns the y of the line after the last one. */
export function wrap(g: G, s: string, x: number, y: number, maxW: number, size = 24, color = INK, align: CanvasTextAlign = "center") {
  g.font = `${size}px ${FONT}`; let line = "";
  for (const w of s.split(" ")) { const t = line ? line + " " + w : w; if (line && g.measureText(t).width > maxW) { text(g, line, x, y, size, color, align); y += size * 1.25; line = w; } else line = t; }
  if (line) { text(g, line, x, y, size, color, align); y += size * 1.25; }
  return y;
}
