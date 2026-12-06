"use client";
import { useEffect, useRef } from "react";
import type { GameDef, PlayerInfo } from "@/sdk/types";
import { play } from "@/lib/sound";
import { useT } from "@/lib/i18n";

interface Props { def: GameDef; getView: () => any; getPointerView?: () => any; players: PlayerInfo[]; getMe: () => string | null; onAction?: (a: any, me: string | null) => void }

/** Draws a game view every animation frame, forwards pointer input as game actions and plays queued sound effects. */
export default function GameCanvas({ def, getView, getPointerView = getView, players, getMe, onAction }: Props) {
  const { t } = useT();
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ getView, getPointerView, getMe, onAction, players }); live.current = { getView, getPointerView, getMe, onAction, players };
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext("2d")!; let raf = 0, lastFx = -1; const t0 = performance.now();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const v = live.current.getView(); if (!v) return;
      const scale = Math.min(2, Math.max(0.5, (cv.clientWidth * (window.devicePixelRatio || 1)) / def.W));
      const w = Math.round(def.W * scale), h = Math.round(def.H * scale);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      g.setTransform(scale, 0, 0, scale, 0, 0); g.globalAlpha = 1; g.shadowBlur = 0;
      try { def.render(g, v, { players: live.current.players, me: live.current.getMe(), t: (performance.now() - t0) / 1000 }); } catch (e) { console.error("render", e); }
      const fxN = v.fxN || 0;
      if (lastFx < 0 || fxN < lastFx) lastFx = fxN;
      else if (fxN > lastFx) { for (const [n, name] of v.fx || []) if (n > lastFx) play(name); lastFx = fxN; }
    };
    raf = requestAnimationFrame(frame);
    const ptr = (type: "down" | "move" | "up") => (e: PointerEvent) => {
      const { getPointerView, getMe, onAction, players } = live.current; if (!def.pointer || !onAction) return;
      const v = getPointerView(); if (!v) return;
      const r = cv.getBoundingClientRect(), me = getMe();
      if (type === "down") { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
      const a = def.pointer(v, { players, me, t: 0 }, { type, x: ((e.clientX - r.left) / r.width) * def.W, y: ((e.clientY - r.top) / r.height) * def.H });
      if (a) onAction(a, me);
    };
    const d = ptr("down"), m = ptr("move"), u = ptr("up");
    cv.addEventListener("pointerdown", d); cv.addEventListener("pointermove", m); cv.addEventListener("pointerup", u); cv.addEventListener("pointercancel", u);
    return () => { cancelAnimationFrame(raf); cv.removeEventListener("pointerdown", d); cv.removeEventListener("pointermove", m); cv.removeEventListener("pointerup", u); cv.removeEventListener("pointercancel", u); };
  }, [def]);
  return <canvas ref={ref} data-testid="game-canvas" aria-label={t("game.screen", { name: def.meta.name })} className="block w-full touch-none select-none" style={{ aspectRatio: `${def.W} / ${def.H}` }} />;
}
