"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Join() {
  const router = useRouter(), [code, setCode] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/room/${code}`).then((x) => x.json());
      if (!r.exists) { setErr("Room not found. Check the code."); return; }
      router.push(`/${r.screen ? "pad" : "room"}/${code}`);
    } catch { setErr("Could not reach the server."); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm p-5 text-center">
      <h1 className="text-3xl">Join a party</h1>
      <p className="text-sm font-semibold text-ink/70">Type the 4-letter code from your friend&apos;s screen.</p>
      <input className="field display mt-4 text-center !text-4xl uppercase tracking-[0.3em]" aria-label="Room code" autoFocus autoComplete="off" autoCapitalize="characters" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))} data-testid="code-input" />
      {err && <p role="alert" className="mt-2 font-bold text-coral" data-testid="join-error">{err}</p>}
      <button className="btn btn-primary mt-4 w-full" disabled={code.length !== 4 || busy} data-testid="join-submit">{busy ? "Checking…" : "Join"}</button>
    </form>
  );
}
