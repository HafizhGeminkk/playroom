"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getGame } from "@/games";
import GameCanvas from "@/components/GameCanvas";
import TouchPad from "@/components/TouchPad";
import { AVATARS } from "@/sdk/colors";
import { setProfile, useProfile } from "@/lib/profile";
import { call, getSocket, hello } from "@/lib/socket";
import { useRoom } from "@/lib/useRoom";
import type { Input } from "@/sdk/types";
import { useT } from "@/lib/i18n";

/** Phone controller. The phone joins the big screen's room as a player and only sends input. */
function Pad({ code }: { code: string }) {
  const { t, err: translateError } = useT();
  const { room, me, error, online, view } = useRoom(code);
  const last = useRef("");
  const def = room ? getGame(room.gameId) : undefined, self = room?.players.find((p) => p.id === me);
  useEffect(() => { let lock: any; (navigator as any).wakeLock?.request("screen").then((l: any) => (lock = l)).catch(() => {}); return () => lock?.release?.(); }, []);
  if (error) return <div className="p-6 text-center" role="alert"><h1 className="text-3xl">{t("room.roomHeading", { code })}</h1><p className="mt-2 font-bold" data-testid="room-error">{translateError(error)}</p><Link href="/join" className="btn mt-4">{t("room.enterAnother")}</Link></div>;
  if (!room || !def || !self) return <p className="p-8 text-center font-bold">{t("room.connecting", { code })}</p>;
  const m = def.meta, inMatch = room.matchIds.includes(self.id);
  const points = room.series?.points ?? {}, total = points[self.id] ?? 0;
  const rank = 1 + Object.values(points).filter((score) => score > total).length;
  const send = (i: Input) => { const j = JSON.stringify(i); if (j !== last.current) { last.current = j; getSocket().emit("game:input", i); } };
  return (
    <div className="flex min-h-dvh flex-col p-3" style={{ background: self.color + "33" }}>
      <div className="flex items-center gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-full border-[3px] border-ink text-xl" style={{ background: self.color }}>{self.avatar}</span>
        <div className="flex-1 leading-tight"><p className="display text-lg" data-testid="pad-name">{self.name}</p><p className="text-xs font-bold text-ink/60">{t("room.roomHeading", { code })} · {m.name}</p></div>
        {!online && <span className="chip bg-coral !text-white">{t("room.reconnecting")}</span>}
      </div>
      <div className="flex flex-1 flex-col justify-center gap-4">
        {room.phase === "lobby" && (
          <div className="card p-5 text-center">
            <h1 className="text-3xl">{t("pad.youAreIn")}</h1>
            <p className="mt-1 font-semibold text-ink/70">{t("pad.lookAtScreen", { name: m.name })}</p>
            <button className={`btn mt-4 w-full !py-4 !text-2xl ${self.ready ? "" : "btn-mint"}`} data-testid="ready" onClick={() => call("room:ready", { ready: !self.ready })}>{self.ready ? t("pad.readyUndo") : t("room.imReady")}</button>
          </div>
        )}
        {room.phase === "playing" && !inMatch && <div className="card p-5 text-center font-bold">{t("pad.nextMatch")}</div>}
        {room.phase === "playing" && inMatch && (m.controls.includes("gamepad")
          ? <div className="card p-4" data-testid="pad-controls"><TouchPad meta={m} color={self.color} onInput={send} big /></div>
          : <div className="stage"><GameCanvas def={def} players={room.matchIds.map((id) => room.players.find((p) => p.id === id)!).filter(Boolean)} getView={() => view.current} getMe={() => me} onAction={(a) => getSocket().emit("game:action", a)} /></div>)}
        {room.phase === "results" && room.result && (
          <div className="card pop p-5 text-center" data-testid="pad-result">
            <div className="text-5xl">{room.result.winners.includes(self.id) ? "🏆" : "👏"}</div>
            <h1 className="text-3xl">{!inMatch ? t("pad.matchOver") : room.result.winners.includes(self.id) ? t("pad.youWon") : t("pad.goodGame")}</h1>
            {inMatch && <p className="display text-xl">{t("pad.score", { score: room.result.scores[self.id] ?? 0 })}</p>}
            {room.series && <p className="mt-2 rounded-lg border-2 border-ink bg-sun px-2 py-1 text-sm font-bold" data-testid="pad-series-score">{t("series.padScore", { gained: room.series.gained[self.id] ?? 0, total, rank })}</p>}
            <p className="mt-1 text-sm font-semibold text-ink/70">{t("pad.screenPicks")}</p>
          </div>
        )}
      </div>
      <p className="pb-1 text-center text-xs text-ink/50">{t("pad.rotate")}</p>
    </div>
  );
}
export default function PadPage() {
  const { t } = useT();
  const code = useParams<{ code: string }>().code.toUpperCase(), p = useProfile();
  const [go, setGo] = useState(false), [name, setName] = useState<string | null>(null);
  if (!p) return null;
  if (go) return <Pad code={code} />;
  return (
    <div className="mx-auto max-w-sm p-4">
      <div className="card p-5">
        <p className="chip">{t("room.roomHeading", { code })}</p>
        <h1 className="mt-2 text-3xl">{t("pad.joinAsController")}</h1>
        <label className="mt-3 block text-sm font-bold">{t("pad.yourName")}<input className="field mt-1" maxLength={14} value={name ?? p.name} onChange={(e) => setName(e.target.value)} data-testid="pad-name-input" /></label>
        <div className="mt-3 grid grid-cols-6 gap-1.5" role="group" aria-label={t("pad.avatar")}>{AVATARS.map((a) => <button key={a} aria-pressed={p.avatar === a} aria-label={`${t("pad.avatar")} ${a}`} className={`rounded-xl border-[3px] py-1 text-2xl ${p.avatar === a ? "border-ink bg-sun" : "border-transparent"}`} onClick={() => setProfile({ avatar: a })}>{a}</button>)}</div>
        <button className="btn btn-primary mt-4 w-full" data-testid="pad-join" onClick={async () => { setProfile({ name: (name ?? p.name).trim().slice(0, 14) || p.name }); await hello(true); setGo(true); }}>{t("pad.connect")}</button>
      </div>
    </div>
  );
}
