"use client";
import { io, Socket } from "socket.io-client";
import { getProfile } from "./profile";

let socket: Socket | null = null;
let myId: string | null = null;
let helloP: Promise<string> | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io({ transports: ["websocket", "polling"] });
    // After any (re)connect the server needs to know who we are again.
    socket.on("connect", () => { helloP = null; void hello(); });
  }
  return socket;
}
export function hello(force = false): Promise<string> {
  const s = getSocket();
  if (force) helloP = null;
  helloP ??= new Promise((res) => { const p = getProfile(); s.emit("hello", { token: p.token, name: p.name, avatar: p.avatar }, (r: { id: string }) => { myId = r.id; res(r.id); }); });
  return helloP;
}
export const getMyId = () => myId;
export interface Ack { ok: boolean; error?: string; code?: string }
export async function call(ev: string, data?: unknown): Promise<Ack> {
  await hello();
  return new Promise((res) => {
    const t = setTimeout(() => res({ ok: false, error: "The server did not answer. Check your connection." }), 6000);
    const cb = (r: Ack) => { clearTimeout(t); res(r); };
    if (data === undefined) getSocket().emit(ev, cb); else getSocket().emit(ev, data, cb);
  });
}
