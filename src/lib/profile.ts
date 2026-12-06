"use client";
import { useEffect, useState } from "react";
import { AVATARS } from "@/sdk/colors";
import type { Lang } from "@/lib/i18n";

export interface LocalProfile { token: string; name: string; avatar: string; sound: boolean; lang: Lang; recent: string[]; favs: string[]; local: Record<string, { plays: number }> }
const KEY = "playroom.profile.v1";
const ADJ = ["Swift", "Lucky", "Cosmic", "Fuzzy", "Turbo", "Sneaky", "Jolly", "Mighty"], NOUN = ["Otter", "Comet", "Noodle", "Panda", "Pixel", "Mango", "Yeti", "Falcon"];
const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
let cache: LocalProfile | null = null;
const subs = new Set<() => void>();

export function getProfile(): LocalProfile {
  if (cache) return cache;
  let p: Partial<LocalProfile> = {};
  try { p = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { /* ignore */ }
  const bytes = new Uint8Array(16); crypto.getRandomValues(bytes);
  cache = { token: p.token || Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""), name: p.name || `${rnd(ADJ)}${rnd(NOUN)}`, avatar: p.avatar || rnd(AVATARS), sound: p.sound ?? true, lang: p.lang || (typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("id") ? "id" : "en"), recent: p.recent || [], favs: p.favs || [], local: p.local || {} };
  localStorage.setItem(KEY, JSON.stringify(cache));
  return cache;
}
export function setProfile(patch: Partial<LocalProfile>) {
  cache = { ...getProfile(), ...patch }; localStorage.setItem(KEY, JSON.stringify(cache)); subs.forEach((f) => f());
}
export function markPlayed(gameId: string, local = false) {
  const p = getProfile();
  setProfile({ recent: [gameId, ...p.recent.filter((g) => g !== gameId)].slice(0, 8), local: local ? { ...p.local, [gameId]: { plays: (p.local[gameId]?.plays || 0) + 1 } } : p.local });
}
export function toggleFav(gameId: string) { const p = getProfile(); setProfile({ favs: p.favs.includes(gameId) ? p.favs.filter((g) => g !== gameId) : [...p.favs, gameId] }); }
/** null during SSR / before hydration. */
export function useProfile(): LocalProfile | null {
  const [p, set] = useState<LocalProfile | null>(null);
  useEffect(() => { const f = () => set(getProfile()); f(); subs.add(f); return () => { subs.delete(f); }; }, []);
  return p;
}
