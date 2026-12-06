"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GAME_MAP } from "@/games";
import { AVATARS } from "@/sdk/colors";
import { ACHIEVEMENTS, ServerProfile } from "@/lib/achievements";
import { setProfile, useProfile } from "@/lib/profile";
import { hello } from "@/lib/socket";

export default function ProfilePage() {
  const p = useProfile(), [name, setName] = useState<string | null>(null), [sp, setSp] = useState<ServerProfile | null>(null), [state, setState] = useState<"loading" | "ok" | "error">("loading"), [saved, setSaved] = useState(false);
  useEffect(() => { hello().then((id) => fetch(`/api/profile/${id}`)).then((r) => r.json()).then((d) => { setSp(d.profile); setState("ok"); }).catch(() => setState("error")); }, []);
  if (!p) return null;
  const save = async (e: React.FormEvent) => { e.preventDefault(); setProfile({ name: (name ?? p.name).trim().slice(0, 14) || p.name }); setName(null); await hello(true); setSaved(true); setTimeout(() => setSaved(false), 1500); };
  const games = Object.entries(sp?.games || {}).sort((a, b) => b[1].plays - a[1].plays);
  const stat = (k: string, v: string | number) => <div className="rounded-xl border-2 border-ink px-3 py-2 text-center"><div className="display text-2xl">{v}</div><div className="text-xs font-bold text-ink/60">{k}</div></div>;
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_1.4fr]">
      <div className="space-y-5">
        <form onSubmit={save} className="card p-5">
          <div className="flex items-center gap-3"><span className="grid h-16 w-16 place-items-center rounded-full border-[3px] border-ink bg-sun text-4xl">{p.avatar}</span><h1 className="text-3xl" data-testid="profile-name">{p.name}</h1></div>
          <label className="mt-4 block text-sm font-bold">Username<input className="field mt-1" maxLength={14} value={name ?? p.name} onChange={(e) => setName(e.target.value)} data-testid="name-input" /></label>
          <div className="mt-3 grid grid-cols-6 gap-1.5" role="group" aria-label="Avatar">{AVATARS.map((a) => <button type="button" key={a} aria-pressed={p.avatar === a} aria-label={`Avatar ${a}`} className={`rounded-xl border-[3px] py-1 text-2xl ${p.avatar === a ? "border-ink bg-sun" : "border-transparent hover:border-ink/30"}`} onClick={() => { setProfile({ avatar: a }); void hello(true); }}>{a}</button>)}</div>
          <button className="btn btn-primary mt-4 w-full" data-testid="save-profile">{saved ? "Saved ✓" : "Save"}</button>
          <p className="mt-2 text-xs text-ink/60">No account needed. Your profile lives in this browser; clearing site data starts a new one.</p>
        </form>
        <div className="card p-5">
          <h2 className="text-xl">Favourites</h2>
          {p.favs.length ? <div className="mt-2 flex flex-wrap gap-2">{p.favs.filter((id) => GAME_MAP[id]).map((id) => <Link key={id} href={`/games/${id}`} className="chip !text-sm">★ {GAME_MAP[id].meta.name}</Link>)}</div> : <p className="text-sm text-ink/60">Tap the ☆ on any game page.</p>}
        </div>
      </div>
      <div className="space-y-5">
        <div className="card p-5">
          <h2 className="text-xl">Online statistics</h2>
          {state === "loading" && <p className="text-sm text-ink/60">Loading…</p>}
          {state === "error" && <p role="alert" className="font-bold text-coral">Could not load statistics.</p>}
          {state === "ok" && <>
            <div className="mt-2 grid grid-cols-3 gap-2">{stat("Matches", sp?.matches ?? 0)}{stat("Wins", sp?.wins ?? 0)}{stat("Win rate", sp?.matches ? Math.round((sp.wins / sp.matches) * 100) + "%" : "–")}</div>
            <p className="mt-2 text-xs text-ink/60">Only matches played in online or phone-controller rooms count, because the server scores those. Same-device games are just for fun.</p>
            {games.length > 0 && <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-xs text-ink/60"><th>Game</th><th>Plays</th><th>Wins</th><th>Best</th></tr></thead><tbody>{games.map(([id, g]) => <tr key={id} className="border-t border-ink/15"><td className="py-1 font-bold">{GAME_MAP[id]?.meta.name ?? id}</td><td>{g.plays}</td><td>{g.wins}</td><td>{g.best}</td></tr>)}</tbody></table>}
          </>}
        </div>
        <div className="card p-5">
          <h2 className="text-xl">Achievements</h2>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{ACHIEVEMENTS.map((a) => { const on = !!sp && a.test(sp); return <div key={a.id} className={`rounded-xl border-2 border-ink p-2 ${on ? "bg-sun" : "opacity-50"}`} data-on={on}><div className="text-2xl">{a.icon}</div><div className="display leading-tight">{a.name}</div><div className="text-xs">{a.how}</div></div>; })}</div>
        </div>
        <div className="card p-5">
          <h2 className="text-xl">Match history</h2>
          {sp?.history.length ? <ul className="mt-2 space-y-1 text-sm">{sp.history.map((h, i) => { const mine = h.players.find((x) => x.id === sp.id); return <li key={i} className="flex items-center gap-2 border-t border-ink/15 py-1"><span className={`chip ${mine?.won ? "bg-mint" : ""}`}>{mine?.won ? "Win" : "Loss"}</span><b className="flex-1 truncate">{GAME_MAP[h.gameId]?.meta.name ?? h.gameId}</b><span className="text-ink/60">vs {h.players.filter((x) => x.id !== sp.id).map((x) => x.name).join(", ") || "nobody"}</span><span className="text-xs text-ink/50">{new Date(h.ts).toLocaleDateString()}</span></li>; })}</ul> : <p className="text-sm text-ink/60">No online matches yet. <Link href="/" className="underline">Start a party</Link>.</p>}
        </div>
      </div>
    </div>
  );
}
