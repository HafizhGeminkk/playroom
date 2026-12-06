export interface ServerProfile { id: string; name: string; avatar: string; matches: number; wins: number; games: Record<string, { plays: number; wins: number; best: number }>; history: { ts: number; gameId: string; players: { id: string; name: string; score: number; won: boolean }[] }[] }
/** Achievements are derived from server-recorded matches, so they cannot be faked from the browser. */
export const ACHIEVEMENTS: { id: string; icon: string; name: string; how: string; test: (p: ServerProfile) => boolean }[] = [
  { id: "first", icon: "🎈", name: "Party Starter", how: "Finish your first online match", test: (p) => p.matches >= 1 },
  { id: "win1", icon: "🥇", name: "First Blood", how: "Win a match", test: (p) => p.wins >= 1 },
  { id: "win10", icon: "🔥", name: "On Fire", how: "Win 10 matches", test: (p) => p.wins >= 10 },
  { id: "play25", icon: "🎮", name: "Regular", how: "Finish 25 matches", test: (p) => p.matches >= 25 },
  { id: "variety5", icon: "🧭", name: "Explorer", how: "Play 5 different games", test: (p) => Object.keys(p.games).length >= 5 },
  { id: "variety12", icon: "🗺️", name: "Completionist", how: "Play 12 different games", test: (p) => Object.keys(p.games).length >= 12 },
  { id: "master", icon: "👑", name: "Specialist", how: "Win the same game 5 times", test: (p) => Object.values(p.games).some((g) => g.wins >= 5) },
];
