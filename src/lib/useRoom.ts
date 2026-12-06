"use client";
import { useEffect, useRef, useState } from "react";
import { call, getSocket, hello } from "./socket";
import { SnapshotBuffer } from "./interp";
import type { Result } from "@/sdk/types";

export interface RoomPlayer { id: string; name: string; avatar: string; color: string; ready: boolean; connected: boolean; screen: boolean }
export interface SeriesRosterEntry { name: string; avatar: string; color: string }
export interface RoomSeries { games: string[]; i: number; points: Record<string, number>; gained: Record<string, number>; ranks: Record<string, number>; scored: number; roster: Record<string, SeriesRosterEntry> }
export interface RoomState { code: string; hostId: string; isPublic: boolean; screen: boolean; gameId: string; phase: "lobby" | "playing" | "results"; rotation: boolean; players: RoomPlayer[]; matchIds: string[]; result: Result | null; series: RoomSeries | null }
export interface ChatMsg { id: string; name: string; text: string; ts: number }

/** Joins a room (and re-joins after reconnects), and exposes its live state. */
export function useRoom(code: string) {
  const [room, setRoom] = useState<RoomState | null>(null), [me, setMe] = useState<string | null>(null);
  const [error, setError] = useState(""), [online, setOnline] = useState(true);
  const [chat, setChat] = useState<ChatMsg[]>([]), [reacts, setReacts] = useState<{ k: number; id: string; emoji: string }[]>([]);
  const view = useRef<any>(null);
  const snapshots = useRef(new SnapshotBuffer());
  useEffect(() => {
    const s = getSocket(); let dead = false, closed = false;
    const join = async () => { const id = await hello(); if (dead || closed) return; setMe(id); const r = await call("room:join", { code }); if (!dead && !r.ok) setError(r.error || "Could not join."); };
    const onState = (r: RoomState) => { if (r.phase === "lobby") { view.current = null; snapshots.current.clear(); } setRoom(r); };
    const onGame = (v: any) => { view.current = v; snapshots.current.push(v); };
    const onChat = (m: ChatMsg) => setChat((c) => [...c.slice(-40), m]);
    const onReact = (m: { id: string; emoji: string }) => { const k = Math.random(); setReacts((r) => [...r, { ...m, k }]); setTimeout(() => setReacts((r) => r.filter((x) => x.k !== k)), 1800); };
    const onClosed = (msg: string) => { closed = true; setError(msg); setRoom(null); };
    const onConnect = () => { setOnline(true); if (!closed) void join(); };
    const onDisc = () => setOnline(false);
    s.on("room:state", onState); s.on("game:state", onGame); s.on("room:chat", onChat); s.on("room:react", onReact); s.on("room:closed", onClosed); s.on("connect", onConnect); s.on("disconnect", onDisc);
    if (s.connected) void join();
    return () => { dead = true; s.off("room:state", onState); s.off("game:state", onGame); s.off("room:chat", onChat); s.off("room:react", onReact); s.off("room:closed", onClosed); s.off("connect", onConnect); s.off("disconnect", onDisc); if (!closed) s.emit("room:leave"); };
  }, [code]);
  return { room, me, error, online, chat, reacts, view, smoothView: () => snapshots.current.sample() };
}
