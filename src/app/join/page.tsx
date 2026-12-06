"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/lib/i18n";

export default function Join() {
  const { t, err: translateError } = useT();
  const router = useRouter(), [code, setCode] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/room/${code}`).then((x) => x.json());
      if (!r.exists) { setErr(t("room.notFound")); return; }
      router.push(`/${r.screen ? "pad" : "room"}/${code}`);
    } catch { setErr(translateError(t("join.couldNotReach"))); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm p-5 text-center">
      <h1 className="text-3xl">{t("join.title")}</h1>
      <p className="text-sm font-semibold text-ink/70">{t("join.instructions")}</p>
      <input className="field display mt-4 text-center !text-4xl uppercase tracking-[0.3em]" aria-label={t("join.roomCode")} autoFocus autoComplete="off" autoCapitalize="characters" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))} data-testid="code-input" />
      {err && <p role="alert" className="mt-2 font-bold text-coral" data-testid="join-error">{err}</p>}
      <button className="btn btn-primary mt-4 w-full" disabled={code.length !== 4 || busy} data-testid="join-submit">{busy ? t("join.checking") : t("join.join")}</button>
    </form>
  );
}
