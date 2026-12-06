import type { TranslationKey } from "@/lib/i18n";

export interface ServerProfile { id: string; name: string; avatar: string; matches: number; wins: number; games: Record<string, { plays: number; wins: number; best: number }>; history: { ts: number; gameId: string; players: { id: string; name: string; score: number; won: boolean }[] }[] }
/** Achievements are derived from server-recorded matches, so they cannot be faked from the browser. */
export const ACHIEVEMENTS: { id: string; icon: string; name: TranslationKey; how: TranslationKey; test: (p: ServerProfile) => boolean }[] = [
  { id: "first", icon: "🎈", name: "achievement.first.name", how: "achievement.first.how", test: (p) => p.matches >= 1 },
  { id: "win1", icon: "🥇", name: "achievement.win1.name", how: "achievement.win1.how", test: (p) => p.wins >= 1 },
  { id: "win10", icon: "🔥", name: "achievement.win10.name", how: "achievement.win10.how", test: (p) => p.wins >= 10 },
  { id: "play25", icon: "🎮", name: "achievement.play25.name", how: "achievement.play25.how", test: (p) => p.matches >= 25 },
  { id: "variety5", icon: "🧭", name: "achievement.variety5.name", how: "achievement.variety5.how", test: (p) => Object.keys(p.games).length >= 5 },
  { id: "variety12", icon: "🗺️", name: "achievement.variety12.name", how: "achievement.variety12.how", test: (p) => Object.keys(p.games).length >= 12 },
  { id: "master", icon: "👑", name: "achievement.master.name", how: "achievement.master.how", test: (p) => Object.values(p.games).some((g) => g.wins >= 5) },
];
