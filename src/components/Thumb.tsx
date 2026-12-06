"use client";
import { useEffect, useRef } from "react";
import { Match } from "@/sdk/match";
import { SEAT_COLORS } from "@/sdk/colors";
import { GameDef, mulberry32 } from "@/sdk/types";

const NAMES = ["Kai", "Mila", "Rex", "Zoe"];
/** Thumbnails are real frames: we simulate a few seconds of the actual game and draw it. */
function renderThumb(def: GameDef, cv: HTMLCanvasElement) {
  const n = Math.min(def.meta.maxPlayers, 4), rng = mulberry32(def.meta.id.length * 977 + 5);
  const players = Array.from({ length: n }, (_, i) => ({ id: `t${i}`, name: NAMES[i], color: SEAT_COLORS[i], avatar: "" }));
  const m = new Match(def, players, 4242);
  for (let f = 0; f < 420 && !m.over; f++) {
    if (f % 15 === 0) for (const p of players) m.setInput(p.id, { x: Math.round(rng() * 2 - 1), y: Math.round(rng() * 2 - 1), a: f > 200 && rng() < 0.3, b: false });
    if (def.pointer && def.action && f % 6 === 0) { const pid = def.turn ? def.turn(m.state) : players[0].id; if (pid) { const a = def.pointer(m.view(pid), { players, me: pid, t: 0 }, { type: "down", x: rng() * def.W, y: rng() * def.H }); if (a) m.act(pid, a); } }
    const snap = JSON.stringify(m.state); m.step(1 / 60);
    if (m.over) { m.state = JSON.parse(snap); break; }
  }
  cv.width = 480; cv.height = Math.round((480 * def.H) / def.W);
  const g = cv.getContext("2d")!; g.setTransform(480 / def.W, 0, 0, 480 / def.W, 0, 0);
  def.render(g, m.view(null), { players, me: null, t: 1 });
}
export default function Thumb({ def, className = "" }: { def: GameDef; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; let done = false;
    const run = () => { if (done) return; done = true; try { renderThumb(def, cv); } catch (e) { console.error("thumb", def.meta.id, e); } };
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); document.fonts.ready.then(run); } }, { rootMargin: "200px" });
    io.observe(cv); return () => io.disconnect();
  }, [def]);
  return <canvas ref={ref} aria-hidden className={`block w-full ${className}`} style={{ aspectRatio: `${def.W} / ${def.H}`, background: def.meta.accent }} />;
}
