import fs from "node:fs";
import path from "node:path";

/** Persistence interface. The default implementation is a JSON file; docs/supabase-schema.sql maps the same
 *  shape to PostgreSQL so a Supabase-backed Store can be dropped in without touching the rest of the server. */
export interface GameStat { plays: number; wins: number; best: number }
export interface Profile { id: string; name: string; avatar: string; matches: number; wins: number; games: Record<string, GameStat>; history: MatchRow[] }
export interface MatchRow { ts: number; gameId: string; players: { id: string; name: string; score: number; won: boolean }[] }
export interface LeaderRow { id: string; name: string; avatar: string; wins: number; matches: number }
export interface Store {
  recordMatch(row: MatchRow, avatars: Record<string, string>): void;
  profile(id: string): Profile | null;
  leaderboard(opts: { gameId?: string; since?: number; limit?: number }): LeaderRow[];
}

export class FileStore implements Store {
  private db: { profiles: Record<string, Profile>; matches: MatchRow[] } = { profiles: {}, matches: [] };
  private timer: NodeJS.Timeout | null = null;
  constructor(private file: string | null) {
    if (file && fs.existsSync(file)) { try { this.db = JSON.parse(fs.readFileSync(file, "utf8")); } catch { /* start fresh on a corrupt file */ } }
  }
  private save() {
    if (!this.file || this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      fs.mkdirSync(path.dirname(this.file!), { recursive: true });
      fs.writeFile(this.file! + ".tmp", JSON.stringify(this.db), () => fs.rename(this.file! + ".tmp", this.file!, () => {}));
    }, 500);
  }
  recordMatch(row: MatchRow, avatars: Record<string, string>) {
    this.db.matches.push(row); if (this.db.matches.length > 5000) this.db.matches.splice(0, this.db.matches.length - 5000);
    for (const p of row.players) {
      const pr = (this.db.profiles[p.id] ??= { id: p.id, name: p.name, avatar: "", matches: 0, wins: 0, games: {}, history: [] });
      pr.name = p.name; pr.avatar = avatars[p.id] || pr.avatar; pr.matches++; if (p.won) pr.wins++;
      const g = (pr.games[row.gameId] ??= { plays: 0, wins: 0, best: 0 }); g.plays++; if (p.won) g.wins++; g.best = Math.max(g.best, p.score);
      pr.history.unshift(row); pr.history.length = Math.min(pr.history.length, 20);
    }
    this.save();
  }
  profile(id: string) { return this.db.profiles[id] || null; }
  leaderboard({ gameId, since, limit = 50 }: { gameId?: string; since?: number; limit?: number }) {
    const agg: Record<string, LeaderRow> = {};
    for (const m of this.db.matches) {
      if ((gameId && m.gameId !== gameId) || (since && m.ts < since)) continue;
      for (const p of m.players) { const r = (agg[p.id] ??= { id: p.id, name: p.name, avatar: this.db.profiles[p.id]?.avatar || "", wins: 0, matches: 0 }); r.name = p.name; r.matches++; if (p.won) r.wins++; }
    }
    return Object.values(agg).sort((a, b) => b.wins - a.wins || a.matches - b.matches).slice(0, limit);
  }
}
