"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GAMES } from "@/games";
import { PLANNED } from "@/games/catalog";
import GameCard, { CAT_LABEL, MODE_LABEL } from "@/components/GameCard";
import type { Category, Mode } from "@/sdk/types";
import { gameText, GAME_ID } from "@/games/i18n-id";
import { useT } from "@/lib/i18n";

function Library() {
  const sp = useSearchParams();
  const { lang, t } = useT();
  const [q, setQ] = useState(sp.get("q") || ""), [cat, setCat] = useState<Category | "">((sp.get("cat") as Category) || "");
  const [mode, setMode] = useState<Mode | "">(""), [n, setN] = useState(0), [diff, setDiff] = useState(""), [quick, setQuick] = useState(false);
  const list = useMemo(() => GAMES.filter(({ meta: m }) =>
    (!q || (m.name + " " + m.description + " " + m.style + " " + m.howTo.join(" ") + " " + gameText(m, "id").description + " " + gameText(m, "id").style + " " + gameText(m, "id").howTo.join(" ")).toLowerCase().includes(q.toLowerCase())) && (!cat || m.category === cat) && (!mode || m.modes.includes(mode)) &&
    (!n || (n >= m.minPlayers && n <= m.maxPlayers)) && (!diff || m.difficulty === diff) && (!quick || m.minutes <= 2)), [q, cat, mode, n, diff, quick]);
  const pill = (on: boolean) => `btn btn-sm ${on ? "!bg-ink !text-paper" : ""}`;
  return (
    <>
      <h1 className="text-4xl">{t("library.title")}</h1>
      <p className="text-ink/70">{t("library.summary", { playable: GAMES.length, planned: PLANNED.length })}</p>
      <div className="card mt-4 space-y-3 p-3">
        <input className="field" placeholder={t("library.searchPlaceholder")} aria-label={t("home.searchAria")} value={q} onChange={(e) => setQ(e.target.value)} data-testid="search" />
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("library.category")}>
          <button className={pill(!cat)} onClick={() => setCat("")}>{t("library.all")}</button>
          {(Object.keys(CAT_LABEL) as Category[]).map((c) => <button key={c} className={pill(cat === c)} onClick={() => setCat(c)}>{t(`category.${c}`)}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(MODE_LABEL) as Mode[]).map((m) => <button key={m} className={pill(mode === m)} aria-pressed={mode === m} onClick={() => setMode(mode === m ? "" : m)}>{t(`mode.${m}`)}</button>)}
          <span className="mx-1 h-6 w-px bg-ink/20" />
          {[1, 2, 3, 4, 6, 8].map((k) => <button key={k} className={pill(n === k)} aria-pressed={n === k} onClick={() => setN(n === k ? 0 : k)}>{k}P</button>)}
          <span className="mx-1 h-6 w-px bg-ink/20" />
          {(["easy", "medium", "hard"] as const).map((d) => <button key={d} className={pill(diff === d)} aria-pressed={diff === d} onClick={() => setDiff(diff === d ? "" : d)}>{t(`library.${d}`)}</button>)}
          <button className={pill(quick)} aria-pressed={quick} onClick={() => setQuick(!quick)}>{t("library.quick")}</button>
        </div>
      </div>
      <p className="mt-4 text-sm font-bold" data-testid="count">{list.length === 1 ? t("library.countOne") : t("library.countOther", { count: list.length })}</p>
      <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((g) => <GameCard key={g.meta.id} def={g} />)}</div>
      {!list.length && <p className="card mt-4 p-6 text-center font-bold">{t("library.noMatches")}</p>}
      <h2 className="mt-10 text-2xl">{t("library.planned")}</h2>
      <p className="text-sm text-ink/70">{t("library.plannedText")}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PLANNED.filter((p) => !cat || p.category === cat).map((p) => (
          <div key={p.name} className="rounded-2xl border-[3px] border-dashed border-ink/40 p-3"><div className="flex items-center justify-between"><span className="display text-lg text-ink/70">{p.name}</span><span className="chip border-ink/40 text-ink/60">{t("library.plannedBadge")}</span></div><p className="text-sm text-ink/60">{lang === "id" ? GAME_ID[p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")]?.description || p.idea : p.idea}</p></div>
        ))}
      </div>
    </>
  );
}
export default function Page() { return <Suspense><Library /></Suspense>; }
