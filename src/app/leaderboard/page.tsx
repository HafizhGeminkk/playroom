"use client";
import { useEffect, useState } from "react";
import { GAMES } from "@/games";
import { getMyId, hello } from "@/lib/socket";

interface Row { id: string; name: string; avatar: string; wins: number; matches: number }
export default function Leaderboard() {
  const [period, setPeriod] = useState<"all" | "week">("all"), [game, setGame] = useState(""), [rows, setRows] = useState<Row[] | null>(null), [err, setErr] = useState(false), [me, setMe] = useState(getMyId());
  useEffect(() => { void hello().then(setMe).catch(() => {}); }, []);
  useEffect(() => {
    let dead = false; setRows(null); setErr(false);
    fetch(`/api/leaderboard?period=${period}${game ? `&game=${game}` : ""}`).then((r) => r.json()).then((d) => { if (!dead) setRows(d.rows || []); }).catch(() => { if (!dead) setErr(true); });
    return () => { dead = true; };
  }, [period, game]);
  const online = GAMES.filter((g) => g.meta.modes.includes("online") || g.meta.modes.includes("phone"));
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl">Leaderboard</h1>
      <p className="text-sm text-ink/70">Ranked by wins in server-scored matches with two or more players.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {(["all", "week"] as const).map((x) => <button key={x} data-testid={`period-${x}`} aria-pressed={period === x} className={`btn btn-sm ${period === x ? "!bg-ink !text-paper" : ""}`} onClick={() => setPeriod(x)}>{x === "all" ? "All time" : "This week"}</button>)}
        <select className="field !w-auto !py-1.5" aria-label="Game" value={game} onChange={(e) => setGame(e.target.value)} data-testid="lb-game"><option value="">All games</option>{online.map((g) => <option key={g.meta.id} value={g.meta.id}>{g.meta.name}</option>)}</select>
      </div>
      <div className="card mt-4 overflow-hidden">
        {err && <p role="alert" className="p-5 font-bold text-coral">Could not load the leaderboard.</p>}
        {!rows && !err && <p className="p-5 text-ink/60">Loading…</p>}
        {rows && rows.length === 0 && <p className="p-5 font-bold" data-testid="lb-empty">No matches recorded here yet. Be the first!</p>}
        {rows && rows.length > 0 && <table className="w-full" data-testid="lb-table"><thead className="bg-ink text-left text-sm text-paper"><tr><th className="px-3 py-2">#</th><th>Player</th><th>Wins</th><th>Matches</th><th className="pr-3">Win rate</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.id} className={`border-t-2 border-ink/10 ${r.id === me ? "bg-sun/50" : ""}`}><td className="display px-3 py-2 text-lg">{["🥇", "🥈", "🥉"][i] ?? i + 1}</td><td className="font-bold">{r.avatar} {r.name}{r.id === me ? " (you)" : ""}</td><td className="display text-lg">{r.wins}</td><td>{r.matches}</td><td className="pr-3">{Math.round((r.wins / Math.max(1, r.matches)) * 100)}%</td></tr>)}</tbody></table>}
      </div>
    </div>
  );
}
