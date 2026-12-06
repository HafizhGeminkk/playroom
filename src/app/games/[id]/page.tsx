"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { getGame } from "@/games";
import Thumb from "@/components/Thumb";
import { players } from "@/components/GameCard";
import { toggleFav, useProfile } from "@/lib/profile";
import { call } from "@/lib/socket";
import { gameText } from "@/games/i18n-id";
import { useT } from "@/lib/i18n";

export default function GamePage() {
  const { id } = useParams<{ id: string }>(), def = getGame(id), router = useRouter(), p = useProfile(), { lang, t, err: translateError } = useT();
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  if (!def) return <div className="card p-6 text-center"><h1 className="text-3xl">{t("game.notFound")}</h1><Link href="/games" className="btn mt-4">{t("game.backLibrary")}</Link></div>;
  const m = def.meta, text = gameText(m, lang);
  const room = async (ev: string, data: object) => { setBusy(true); setErr(""); const r = await call(ev, { gameId: m.id, ...data }); setBusy(false); if (r.ok && r.code) router.push(`/room/${r.code}`); else setErr(translateError(r.error || t("game.couldNotCreate"))); };
  return (
    <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
      <div>
        <div className="stage"><Thumb def={def} /></div>
        <div className="card mt-5 p-4">
          <h2 className="text-xl">{t("game.howTo")}</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 font-semibold text-ink/80">{text.howTo.map((h) => <li key={h}>{h}</li>)}</ol>
        </div>
      </div>
      <div className="card h-fit p-5">
        <div className="flex items-start justify-between gap-2">
          <div><span className="chip" style={{ background: m.accent, color: "#fff" }}>{t(`category.${m.category}`)}</span><h1 className="mt-2 text-4xl leading-none">{m.name}</h1></div>
          <button className="btn btn-sm" aria-pressed={!!p?.favs.includes(m.id)} aria-label={t("game.favourite")} onClick={() => toggleFav(m.id)}>{p?.favs.includes(m.id) ? "★" : "☆"}</button>
        </div>
        <p className="mt-2 font-semibold text-ink/80">{text.description}</p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          {[[t("game.players"), players(m)], [t("game.length"), `~${m.minutes} ${t("game.minutesUnit")}`], [t("game.difficulty"), t(`game.${m.difficulty}`)], [t("game.style"), text.style]].map(([k, v]) => <div key={k} className="rounded-xl border-2 border-ink px-3 py-1.5"><dt className="text-xs text-ink/60">{k}</dt><dd className="font-bold capitalize">{v}</dd></div>)}
        </dl>
        <div className="mt-4 space-y-2">
          {m.modes.includes("local") && <Link href={`/play/${m.id}`} className="btn btn-primary w-full" data-testid="play-local">{t("game.playLocal")}</Link>}
          {m.modes.includes("online") && <button className="btn btn-sun w-full" disabled={busy} data-testid="play-online" onClick={() => room("room:create", {})}>{t("game.createOnline")}</button>}
          {m.modes.includes("online") && <button className="btn w-full" disabled={busy} data-testid="play-quick" onClick={() => room("room:quick", {})}>{t("game.quickOnline")}</button>}
          {m.modes.includes("phone") && <button className="btn btn-mint w-full" disabled={busy} data-testid="play-phone" onClick={() => room("room:create", { screen: true })}>{t("game.phoneMode")}</button>}
        </div>
        {!m.modes.includes("local") && <p className="mt-3 text-sm text-ink/60">{t("game.needsOwnDevice")}</p>}
        {err && <p role="alert" className="mt-3 font-bold text-coral">{err}</p>}
      </div>
    </div>
  );
}
