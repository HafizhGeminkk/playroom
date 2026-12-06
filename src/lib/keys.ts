"use client";
import type { Input } from "@/sdk/types";
export interface Scheme { up: string[]; down: string[]; left: string[]; right: string[]; a: string[]; b: string[]; label: string }
export const SCHEMES: Scheme[] = [
  { up: ["KeyW"], down: ["KeyS"], left: ["KeyA"], right: ["KeyD"], a: ["Space"], b: ["KeyQ"], label: "W A S D · Space · Q" },
  { up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowLeft"], right: ["ArrowRight"], a: ["Enter"], b: ["ShiftRight"], label: "Arrows · Enter · Right Shift" },
  { up: ["KeyI"], down: ["KeyK"], left: ["KeyJ"], right: ["KeyL"], a: ["KeyO"], b: ["KeyU"], label: "I J K L · O · U" },
  { up: ["Numpad8"], down: ["Numpad5", "Numpad2"], left: ["Numpad4"], right: ["Numpad6"], a: ["Numpad0"], b: ["NumpadEnter"], label: "Numpad 8 4 5 6 · 0 · Enter" },
];
/** Online play: one player per device, so accept both common layouts. */
export const SOLO: Scheme = { up: ["KeyW", "ArrowUp"], down: ["KeyS", "ArrowDown"], left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"], a: ["Space", "Enter", "KeyF"], b: ["ShiftLeft", "ShiftRight", "KeyQ"], label: "WASD or Arrows · Space · Shift" };

export function trackKeys(): { down: Set<string>; read(s: Scheme): Input; dispose(): void } {
  const down = new Set<string>();
  const typing = (e: KeyboardEvent) => { const t = e.target as HTMLElement | null; return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA"); };
  const kd = (e: KeyboardEvent) => { if (typing(e)) return; down.add(e.code); if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault(); };
  const ku = (e: KeyboardEvent) => down.delete(e.code);
  const blur = () => down.clear();
  window.addEventListener("keydown", kd); window.addEventListener("keyup", ku); window.addEventListener("blur", blur);
  const any = (codes: string[]) => codes.some((c) => down.has(c));
  return {
    down,
    read: (s) => ({ x: (any(s.right) ? 1 : 0) - (any(s.left) ? 1 : 0), y: (any(s.down) ? 1 : 0) - (any(s.up) ? 1 : 0), a: any(s.a), b: any(s.b) }),
    dispose() { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("blur", blur); },
  };
}
export const mergeInput = (k: Input, t: Input): Input => ({ x: t.x || k.x, y: t.y || k.y, a: k.a || t.a, b: k.b || t.b });
