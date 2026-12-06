"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GAMES, GAME_MAP } from "@/games";
import GameCard, { CAT_LABEL } from "@/components/GameCard";
import Thumb from "@/components/Thumb";
import { useProfile } from "@/lib/profile";
import { call } from "@/lib/socket";
import { gameText } from "@/games/i18n-id";
import { useT } from "@/lib/i18n";

const FEATURED = ["knockout-arena", "paint-party", "light-trails"];
const TRENDING = ["bomb-rush", "pocket-football", "draw-and-guess", "mini-racers", "quiz-show", "platform-battle", "four-in-a-row"];
const CAT_ICON = { action: "💥", sports: "🏎️", party: "🎉", strategy: "♟️", physics: "🧲" } as const;

function Row({ title, ids }: { title: string; ids: string[] }) {
  const list = ids.map((id) => GAME_MAP[id]).filter(Boolean);
  if (!list.length) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-2xl">{title}</h2>
      <div className="-mx-3 flex gap-4 overflow-x-auto px-3 pb-3 sm:-mx-5 sm:px-5">{list.map((g) => <GameCard key={g.meta.id} def={g} wide />)}</div>
    </section>
  );
}
export default function Home() {
  const router = useRouter(), p = useProfile(), { lang, t, err: translateError } = useT();
  const [busy, setBusy] = useState(""), [err, setErr] = useState(""), [q, setQ] = useState("");
  const go = async (kind: string, ev: string, data: unknown) => {
    setBusy(kind); setErr("");
    const r = await call(ev, data); setBusy("");
    if (r.ok && r.code) router.push(`/room/${r.code}`); else setErr(translateError(r.error || t("home.couldNotCreate")));
  };
  const hero = GAME_MAP[FEATURED[0]], heroText = gameText(hero.meta, lang);
  const recommended = GAMES.filter((g) => !p?.recent.includes(g.meta.id) && !FEATURED.includes(g.meta.id)).slice(3, 10).map((g) => g.meta.id);
  return (
    <>
      <section className="grid gap-5 md:grid-cols-[1.1fr_1fr]">
        <div className="card bg-sun p-5 sm:p-7">
          <p className="chip !text-sm">{t("home.playable", { count: GAMES.length })}</p>
          <h1 className="mt-3 text-4xl leading-[1.05] sm:text-6xl">{t("home.title1")}<br />{t("home.title2")}<br /><span className="text-coral">{t("home.title3")}</span></h1>
          <p className="mt-3 max-w-md font-semibold text-ink/80">{t("home.intro")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className="btn btn-primary" data-testid="quick-play" disabled={!!busy} onClick={() => go("quick", "room:quick", {})}>{busy === "quick" ? t("home.finding") : t("home.quickPlay")}</button>
            <button className="btn" data-testid="create-party" disabled={!!busy} onClick={() => go("party", "room:create", {})}>{t("home.createParty")}</button>
            <Link className="btn" href="/join" data-testid="join-party">{t("home.joinParty")}</Link>
            <button className="btn btn-mint" data-testid="create-screen" disabled={!!busy} onClick={() => go("screen", "room:create", { screen: true })}>{t("home.phoneControllers")}</button>
          </div>
          {err && <p role="alert" className="mt-3 font-bold text-coral">{err}</p>}
        </div>
        <Link href={`/games/${hero.meta.id}`} className="card relative block overflow-hidden">
          <Thumb def={hero} className="h-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 border-t-[3px] border-ink bg-white p-3">
            <span className="chip bg-coral !text-white">{t("home.featured")}</span>
            <h2 className="mt-1 text-2xl">{hero.meta.name}</h2>
            <p className="text-sm text-ink/70">{heroText.description}</p>
          </div>
        </Link>
      </section>

      <form className="mt-6 flex gap-2" role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/games?q=${encodeURIComponent(q)}`); }}>
        <input className="field" placeholder={t("home.searchPlaceholder")} aria-label={t("home.searchAria")} value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-sun">{t("home.search")}</button>
      </form>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {(Object.keys(CAT_LABEL) as (keyof typeof CAT_LABEL)[]).map((c) => (
          <Link key={c} href={`/games?cat=${c}`} className="card flex items-center gap-2 p-3 transition-transform hover:-translate-y-1">
            <span className="text-2xl">{CAT_ICON[c]}</span>
            <span><span className="display block leading-tight">{t(`category.${c}`)}</span><span className="text-xs text-ink/60">{t("home.gameCount", { count: GAMES.filter((g) => g.meta.category === c).length })}</span></span>
          </Link>
        ))}
      </section>

      {p && p.recent.length > 0 && <Row title={t("home.recent")} ids={p.recent} />}
      <Row title={t("home.featured")} ids={FEATURED} />
      <Row title={t("home.trending")} ids={TRENDING} />
      <Row title={t("home.recommended")} ids={recommended} />
      <div className="mt-8 text-center"><Link href="/games" className="btn btn-sun">{t("home.browse", { count: GAMES.length })}</Link></div>
    </>
  );
}
