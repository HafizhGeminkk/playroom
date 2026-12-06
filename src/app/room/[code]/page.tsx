"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { GAMES, getGame } from "@/games";
import GameCanvas from "@/components/GameCanvas";
import Results from "@/components/Results";
import SeriesResults from "@/components/SeriesResults";
import SeriesSetup from "@/components/SeriesSetup";
import TouchPad from "@/components/TouchPad";
import Thumb from "@/components/Thumb";
import { players as pc } from "@/components/GameCard";
import { SOLO, mergeInput, trackKeys } from "@/lib/keys";
import { markPlayed } from "@/lib/profile";
import { call, getSocket } from "@/lib/socket";
import { useRoom } from "@/lib/useRoom";
import type { Input } from "@/sdk/types";
import type { PlayerInfo } from "@/sdk/types";
import { gameText } from "@/games/i18n-id";
import { useT } from "@/lib/i18n";

const EMOJI = ["👍", "😂", "🔥", "😱", "👏", "💀", "❤️", "🎉"];

export default function RoomPage() {
  const { lang, t, err: translateError } = useT();
  const code = useParams<{ code: string }>().code.toUpperCase();
  const { room, me, error, online, chat, reacts, view, smoothView } = useRoom(code);
  const [qr, setQr] = useState(""), [link, setLink] = useState(""), [msg, setMsg] = useState(""), [note, setNote] = useState(""), [copied, setCopied] = useState(false), [text, setText] = useState(""), [touch, setTouch] = useState(false);
  const [draftLength, setDraftLength] = useState<number | null>(null), [seriesDraft, setSeriesDraft] = useState<string[]>([]);
  const pad = useRef<Input>({ x: 0, y: 0, a: false, b: false });
  const def = room ? getGame(room.gameId) : undefined;
  const isHost = !!room && room.hostId === me, screen = !!room?.screen;
  const seats = useMemo(() => room?.players.filter((p) => !p.screen) || [], [room]);
  const matchPlayers = useMemo(() => (room ? room.matchIds.map((id) => room.players.find((p) => p.id === id)).filter(Boolean).map((p) => ({ id: p!.id, name: p!.name, color: p!.color, avatar: p!.avatar })) : []), [room]);
  const seriesPlayers = useMemo(() => {
    const merged = new Map<string, PlayerInfo>(Object.entries(room?.series?.roster ?? {}).map(([id, p]) => [id, { id, ...p }]));
    for (const p of room?.players ?? []) if (!p.screen) merged.set(p.id, { id: p.id, name: p.name, avatar: p.avatar, color: p.color });
    return [...merged.values()];
  }, [room?.players, room?.series]);
  const playing = room?.phase === "playing", inMatch = !!me && !!room?.matchIds.includes(me);

  useEffect(() => { setTouch("ontouchstart" in window || navigator.maxTouchPoints > 0); }, []);
  useEffect(() => {
    if (!room) return;
    const url = `${location.origin}/${room.screen ? "pad" : "room"}/${code}`; setLink(url);
    QRCode.toDataURL(url, { margin: 1, width: 260, color: { dark: "#1b1b1f", light: "#ffffff" } }).then(setQr).catch(() => setQr(""));
  }, [room?.screen, code]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (playing && room) markPlayed(room.gameId); }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps
  // Keyboard / touch input -> server (only when it changes).
  useEffect(() => {
    if (!playing || !inMatch || !def?.meta.controls.includes("gamepad")) return;
    const keys = trackKeys(), s = getSocket(); let last = "", raf = 0;
    const loop = () => { raf = requestAnimationFrame(loop); const i = mergeInput(keys.read(SOLO), pad.current), j = JSON.stringify(i); if (j !== last) { last = j; s.emit("game:input", i); } };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); keys.dispose(); s.emit("game:input", { x: 0, y: 0, a: false, b: false }); };
  }, [playing, inMatch, def]);

  const act = async (ev: string, data?: unknown) => { const r = await call(ev, data); setNote(r.ok ? "" : translateError(r.error || t("room.noteFailed"))); return r.ok; };
  const saveSeries = async (games: string[]) => {
    if (await act("room:series", { games })) { setDraftLength(null); setSeriesDraft([]); }
  };
  if (error) return <div className="card mx-auto max-w-md p-6 text-center" role="alert"><h1 className="text-3xl">{t("room.roomHeading", { code })}</h1><p className="mt-2 font-bold" data-testid="room-error">{translateError(error)}</p><div className="mt-4 flex justify-center gap-2"><Link className="btn" href="/join">{t("room.enterAnother")}</Link><Link className="btn btn-primary" href="/">{t("nav.home")}</Link></div></div>;
  if (!room || !def) return <div className="card mx-auto max-w-md p-8 text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-ink border-t-transparent" /><p className="mt-3 font-bold">{t("room.joining", { code })}</p></div>;
  const m = def.meta, self = room.players.find((p) => p.id === me);
  const realtime = !!def.tick && m.controls.includes("gamepad");
  const gameInfo = gameText(m, lang);
  const n = seats.filter((p) => p.connected).length;
  const allReady = seats.filter((p) => p.connected).every((p) => p.ready || p.id === room.hostId);
  const startIssue = n < m.minPlayers ? t("room.needPlayers", { count: m.minPlayers - n, plural: lang === "en" && m.minPlayers - n > 1 ? "s" : "" }) : n > m.maxPlayers ? t("room.maxPlayers", { name: m.name, count: m.maxPlayers }) : !allReady ? t("room.waitingReady") : "";
  const mode = screen ? "phone" : "online";

  const reactions = (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">{reacts.map((r) => { const i = room.players.findIndex((p) => p.id === r.id); return <span key={r.k} className="float-up absolute bottom-4 text-4xl" style={{ left: `${10 + ((i + 1) * 17) % 80}%` }}>{r.emoji}</span>; })}</div>
  );
  const social = (
    <div className="card p-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("room.reactions")}>{EMOJI.map((e) => <button key={e} className="btn btn-sm !px-2 text-lg" aria-label={t("room.react", { emoji: e })} onClick={() => getSocket().emit("room:react", { emoji: e })}>{e}</button>)}</div>
      <div className="mt-2 h-28 space-y-0.5 overflow-y-auto rounded-xl border-2 border-ink bg-paper p-2 text-sm" aria-live="polite" data-testid="chat-log">
        {chat.length === 0 && <p className="text-ink/50">{t("room.sayHi")}</p>}
        {chat.map((c) => <p key={c.ts + c.id}><b style={{ color: room.players.find((p) => p.id === c.id)?.color }}>{c.name}:</b> {c.text}</p>)}
      </div>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (msg.trim()) void act("room:chat", { text: msg }); setMsg(""); }}>
        <input className="field !py-1.5" maxLength={140} placeholder={t("room.message")} aria-label={t("room.chatMessage")} value={msg} onChange={(e) => setMsg(e.target.value)} data-testid="chat-input" /><button className="btn btn-sm">{t("room.send")}</button>
      </form>
    </div>
  );

  if (room.phase !== "lobby") return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl">{m.name} <span className="chip align-middle">{t("room.roomHeading", { code })}</span></h1>
        <div className="flex gap-2">{!online && <span className="chip bg-coral !text-white">{t("room.reconnecting")}</span>}{isHost && <button className="btn btn-sm" data-testid="end-match" onClick={() => act("room:lobby")}>{t("room.backLobby")}</button>}</div>
      </div>
      <div className="stage relative">
        <GameCanvas def={def} players={matchPlayers} getView={realtime ? smoothView : () => view.current} getPointerView={() => view.current} getMe={() => (inMatch ? me : null)} onAction={(a) => { if (inMatch) getSocket().emit("game:action", a); }} />
        {reactions}
        {room.phase === "results" && room.result && (
          <div className="absolute inset-0 grid place-items-center overflow-auto bg-ink/60 p-3">
            {room.series
              ? <SeriesResults series={room.series} players={seriesPlayers} me={me} isHost={isHost} onNext={() => void act("room:again", {})} onLobby={() => void act("room:lobby")} lastGame={room.series.i === room.series.games.length - 1} />
              : <Results result={room.result} players={matchPlayers} me={me}>
                {isHost ? <><button className="btn btn-primary" data-testid="rematch" onClick={() => act("room:again", {})}>{t("play.rematch")}</button><button className="btn btn-sun" data-testid="next-game" onClick={() => act("room:again", { next: true })}>{t("room.nextGame")}</button><button className="btn" onClick={() => act("room:lobby")}>{t("room.lobby")}</button></> : <p className="font-bold">{t("room.waitingHost")}</p>}
              </Results>}
          </div>
        )}
      </div>
      {note && <p role="alert" className="mt-2 font-bold text-coral">{note}</p>}
      {playing && !inMatch && <p className="mt-2 font-bold">{screen && isHost ? t("room.bigScreen") : t("room.watching")}</p>}
      {playing && inMatch && m.controls.includes("text") && (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) getSocket().emit("game:action", { text: text.trim().slice(0, 60) }); setText(""); }}>
          <input className="field" autoFocus autoComplete="off" maxLength={60} placeholder={t("room.typeAnswer")} aria-label={t("room.yourAnswer")} value={text} onChange={(e) => setText(e.target.value)} data-testid="answer-input" /><button className="btn btn-primary">{t("room.send")}</button>
        </form>
      )}
      {playing && inMatch && m.controls.includes("gamepad") && (touch ? <div className="card mt-3 p-3"><TouchPad meta={m} color={self?.color || "#888"} onInput={(i) => (pad.current = i)} big /></div> : <p className="mt-2 text-sm text-ink/70">{t("room.controls", { keys: SOLO.label })}</p>)}
      <div className="mt-3">{social}</div>
    </div>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-5">
        <div className="card relative overflow-hidden p-4 text-center">
          {reactions}
          <p className="text-sm font-bold text-ink/60">{screen ? t("room.scanPhone") : t("room.invite")}</p>
          <div className="display my-1 text-6xl tracking-widest" data-testid="room-code">{code}</div>
          {qr && <img src={qr} alt={t("room.qrAlt", { code })} width={170} height={170} className="mx-auto rounded-xl border-[3px] border-ink" data-testid="qr" />}
          <div className="mt-3 flex items-center gap-2"><input readOnly className="field !py-1.5 text-sm" value={link} aria-label={t("room.invitationLink")} data-testid="invite-link" onFocus={(e) => e.currentTarget.select()} /><button className="btn btn-sm" onClick={() => { void navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? t("room.copied") : t("room.copy")}</button></div>
          {!online && <p className="mt-2 font-bold text-coral">{t("room.connectionLost")}</p>}
        </div>
        <div className="card p-4">
          <h2 className="text-xl">{t("room.players")} <span className="text-ink/50">({n}/{m.maxPlayers})</span></h2>
          <ul className="mt-2 space-y-2" data-testid="player-list">
            {room.players.map((p) => (
              <li key={p.id} className={`flex items-center gap-2 rounded-xl border-2 border-ink px-2 py-1.5 ${p.connected ? "" : "opacity-50"}`}>
                <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink text-lg" style={{ background: p.screen ? "#fff" : p.color }}>{p.screen ? "🖥️" : p.avatar}</span>
                <span className="flex-1 truncate font-bold">{p.name}{p.id === me ? t("room.you") : ""}</span>
                {p.id === room.hostId && <span className="chip bg-sun">{t("room.host")}</span>}
                {!p.connected ? <span className="chip">{t("room.reconnecting")}</span> : p.screen ? <span className="chip">{t("room.screen")}</span> : p.id !== room.hostId && <span className={`chip ${p.ready ? "bg-mint" : ""}`}>{p.ready ? t("room.ready") : t("room.notReady")}</span>}
                {isHost && p.id !== me && <button className="btn btn-sm" aria-label={t("room.kickPlayer", { name: p.name })} data-testid={`kick-${p.name}`} onClick={() => act("room:kick", { id: p.id })}>{t("room.kick")}</button>}
              </li>
            ))}
          </ul>
          {note && <p role="alert" className="mt-2 font-bold text-coral" data-testid="room-note">{note}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {!isHost && self && <button className={`btn flex-1 ${self.ready ? "" : "btn-mint"}`} data-testid="ready" onClick={() => act("room:ready", { ready: !self.ready })}>{self.ready ? t("room.notReady") : t("room.imReady")}</button>}
            {isHost && <button className="btn btn-primary flex-1" data-testid="start" disabled={!!startIssue} onClick={() => act("room:start")}>{startIssue || (room.series ? t("series.start", { k: room.series.i + 1, n: room.series.games.length, name: m.name }) : t("room.start", { name: m.name }))}</button>}
          </div>
          {isHost && !screen && <label className="mt-3 flex items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-4 w-4" checked={room.isPublic} onChange={(e) => act("room:set", { isPublic: e.target.checked })} /> {t("room.public")}</label>}
        </div>
        {social}
      </div>
      <div className="card h-fit p-4">
        <div className="flex gap-3">
          <div className="w-40 shrink-0 overflow-hidden rounded-xl border-[3px] border-ink"><Thumb def={def} key={m.id} /></div>
          <div><p className="text-xs font-bold text-ink/60">{t("room.nowUp")}</p><h2 className="text-2xl leading-tight" data-testid="selected-game">{m.name}</h2><p className="text-sm text-ink/70">{gameInfo.description}</p><p className="mt-1 text-xs font-bold">👥 {pc(m)} · ⏱ {m.minutes} {t("game.minutesUnit")}</p></div>
        </div>
        <ol className="mt-3 list-decimal space-y-0.5 pl-5 text-sm font-semibold text-ink/80">{gameInfo.howTo.map((h) => <li key={h}>{h}</li>)}</ol>
        <SeriesSetup
          series={room.series}
          players={seats}
          isHost={isHost}
          mode={mode}
          seatCount={n}
          draftLength={draftLength}
          draft={seriesDraft}
          onLength={setDraftLength}
          onDraft={setSeriesDraft}
          onSave={saveSeries}
          onCancel={() => act("room:series", { games: [] })}
        />
        <h3 className="mt-4 text-lg">{isHost ? t("room.pickGame") : t("room.hostPicks")}</h3>
        <div className="mt-2 grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          {GAMES.filter((g) => g.meta.modes.includes(mode)).map((g) => { const fits = n >= g.meta.minPlayers && n <= g.meta.maxPlayers; return (
            <button key={g.meta.id} disabled={!isHost || !!room.series} data-testid={`pick-${g.meta.id}`} onClick={() => {
              if (draftLength !== null) { if (seriesDraft.length < draftLength) setSeriesDraft((draft) => draft.length < draftLength ? [...draft, g.meta.id] : draft); return; }
              if (!room.series) void act("room:set", { gameId: g.meta.id });
            }} className={`rounded-xl border-[3px] px-2 py-1.5 text-left ${g.meta.id === m.id ? "border-ink bg-sun" : "border-ink/30 bg-white"} ${isHost && !room.series ? "hover:border-ink" : "cursor-default"}`}>
              <span className="display block truncate leading-tight">{g.meta.name}</span><span className={`text-xs ${fits ? "text-ink/60" : "font-bold text-coral"}`}>👥 {pc(g.meta)}</span>
            </button> ); })}
        </div>
      </div>
    </div>
  );
}
