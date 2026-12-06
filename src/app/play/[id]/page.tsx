"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getGame } from "@/games";
import GameCanvas from "@/components/GameCanvas";
import Results from "@/components/Results";
import TouchPad from "@/components/TouchPad";
import { Match } from "@/sdk/match";
import { AVATARS, SEAT_COLORS } from "@/sdk/colors";
import type { Input, PlayerInfo, Result } from "@/sdk/types";
import { SCHEMES, mergeInput, trackKeys } from "@/lib/keys";
import { getProfile, markPlayed } from "@/lib/profile";
import { useT } from "@/lib/i18n";

/** Local runtime: the whole match runs in this browser tab. */
export default function LocalPlay() {
  const { t } = useT();
  const { id } = useParams<{ id: string }>(), def = getGame(id);
  const [n, setN] = useState(def ? Math.max(def.meta.minPlayers, Math.min(2, def.meta.maxPlayers)) : 2);
  const [names, setNames] = useState<string[]>([]);
  const [players, setPlayers] = useState<PlayerInfo[] | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [touch, setTouch] = useState(false);
  const match = useRef<Match | null>(null), pads = useRef<Record<string, Input>>({});
  useEffect(() => { setNames([getProfile().name, "Player 2", "Player 3", "Player 4", "Player 5", "Player 6", "Player 7", "Player 8"]); setTouch("ontouchstart" in window || navigator.maxTouchPoints > 0); }, []);

  useEffect(() => {
    if (!def || !players) return;
    const m = (match.current = new Match(def, players)), keys = trackKeys(); pads.current = {};
    let raf = 0, last = performance.now(), acc = 0, done = false;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      acc = Math.min(0.25, acc + (now - last) / 1000); last = now;
      players.forEach((p, i) => m.setInput(p.id, mergeInput(SCHEMES[i] ? keys.read(SCHEMES[i]) : { x: 0, y: 0, a: false, b: false }, pads.current[p.id] || { x: 0, y: 0, a: false, b: false })));
      while (acc >= 1 / 60) { m.step(1 / 60); acc -= 1 / 60; }
      if (m.over && !done) { done = true; markPlayed(def.meta.id, true); setTimeout(() => setResult(m.over), 900); }
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); keys.dispose(); };
  }, [def, players]);

  if (!def) return <div className="card p-6 text-center"><h1 className="text-3xl">{t("game.notFound")}</h1><Link href="/games" className="btn mt-4">{t("game.backLibrary")}</Link></div>;
  const m = def.meta;
  if (!m.modes.includes("local")) return <div className="card p-6 text-center"><h1 className="text-3xl">{t("play.notLocalTitle", { name: m.name })}</h1><Link href={`/games/${m.id}`} className="btn mt-4">{t("play.onlineInstructions")}</Link></div>;
  const gamepad = m.controls.includes("gamepad");
  const begin = () => { setResult(null); setPlayers(Array.from({ length: n }, (_, i) => ({ id: `local${i}`, name: (names[i] || `Player ${i + 1}`).slice(0, 14), color: SEAT_COLORS[i], avatar: AVATARS[i] }))); };

  if (!players) return (
    <div className="card mx-auto max-w-lg p-5">
      <Link href={`/games/${m.id}`} className="text-sm font-bold underline">← {m.name}</Link>
      <h1 className="mt-1 text-3xl">{t("play.who")}</h1>
      {m.minPlayers !== m.maxPlayers && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("play.numberPlayers")}>
          {Array.from({ length: m.maxPlayers - m.minPlayers + 1 }, (_, i) => m.minPlayers + i).map((k) => <button key={k} data-testid={`count-${k}`} className={`btn btn-sm ${n === k ? "!bg-ink !text-paper" : ""}`} onClick={() => setN(k)}>{t(k === 1 ? "play.playerOne" : "play.playerOther", { count: k })}</button>)}
        </div>
      )}
      <div className="mt-4 space-y-2">
        {Array.from({ length: n }, (_, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-[3px] border-ink text-lg" style={{ background: SEAT_COLORS[i] }}>{AVATARS[i]}</span>
            <div className="flex-1">
              <input className="field !py-1.5" aria-label={t("play.playerName", { number: i + 1 })} maxLength={14} value={names[i] || ""} onChange={(e) => setNames((a) => a.map((x, k) => (k === i ? e.target.value : x)))} />
              <p className="mt-0.5 text-xs text-ink/60">{gamepad ? (SCHEMES[i] ? t("play.keyboard", { keys: SCHEMES[i].label, extra: m.noStick ? t("play.firstButtonOnly") : "" }) : t("play.touchPad")) : t("play.takeTurns")}</p>
            </div>
          </div>
        ))}
      </div>
      {gamepad && <p className="mt-3 text-sm text-ink/70">{t("play.touchscreenPads")}</p>}
      <button className="btn btn-primary mt-4 w-full" onClick={begin} data-testid="start-local">{t("play.start", { name: m.name })}</button>
    </div>
  );
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-2xl">{m.name}</h1>
        <div className="flex gap-2"><button className="btn btn-sm" onClick={begin}>{t("play.restart")}</button><button className="btn btn-sm" onClick={() => setPlayers(null)}>{t("play.exit")}</button></div>
      </div>
      <div className="stage relative">
        <GameCanvas def={def} players={players} getView={() => match.current?.view(null)} getMe={() => (def.turn && match.current ? def.turn(match.current.state) : null)} onAction={(a, me) => { if (me) match.current?.act(me, a); }} />
        {result && <div className="absolute inset-0 grid place-items-center overflow-auto bg-ink/60 p-3"><Results result={result} players={players}><button className="btn btn-primary" data-testid="rematch" onClick={begin}>{t("play.rematch")}</button><button className="btn" onClick={() => setPlayers(null)}>{t("play.changePlayers")}</button><Link href="/games" className="btn">{t("play.moreGames")}</Link></Results></div>}
      </div>
      {gamepad && touch && <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">{players.map((p) => <div key={p.id} className="card p-2"><TouchPad meta={m} color={p.color} label={p.name} onInput={(i) => (pads.current[p.id] = i)} /></div>)}</div>}
      {gamepad && !touch && <p className="mt-3 text-sm text-ink/70">{players.map((p, i) => `${p.name}: ${SCHEMES[i]?.label}`).join("   |   ")}</p>}
    </div>
  );
}
