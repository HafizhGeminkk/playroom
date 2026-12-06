"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GAMES } from "@/games";
import { PLANNED } from "@/games/catalog";
import GameCard, { CAT_LABEL, MODE_LABEL } from "@/components/GameCard";
import type { Category, Mode } from "@/sdk/types";

function Library() {
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || ""), [cat, setCat] = useState<Category | "">((sp.get("cat") as Category) || "");
  const [mode, setMode] = useState<Mode | "">(""), [n, setN] = useState(0), [diff, setDiff] = useState(""), [quick, setQuick] = useState(false);
  const list = useMemo(() => GAMES.filter(({ meta: m }) =>
    (!q || (m.name + " " + m.description + " " + m.style).toLowerCase().includes(q.toLowerCase())) && (!cat || m.category === cat) && (!mode || m.modes.includes(mode)) &&
    (!n || (n >= m.minPlayers && n <= m.maxPlayers)) && (!diff || m.difficulty === diff) && (!quick || m.minutes <= 2)), [q, cat, mode, n, diff, quick]);
  const pill = (on: boolean) => `btn btn-sm ${on ? "!bg-ink !text-paper" : ""}`;
  return (
    <>
      <h1 className="text-4xl">Game library</h1>
      <p className="text-ink/70">{GAMES.length} playable now · {PLANNED.length} planned</p>
      <div className="card mt-4 space-y-3 p-3">
        <input className="field" placeholder="Search by name, style or description…" aria-label="Search games" value={q} onChange={(e) => setQ(e.target.value)} data-testid="search" />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
          <button className={pill(!cat)} onClick={() => setCat("")}>All</button>
          {(Object.keys(CAT_LABEL) as Category[]).map((c) => <button key={c} className={pill(cat === c)} onClick={() => setCat(c)}>{CAT_LABEL[c]}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(MODE_LABEL) as Mode[]).map((m) => <button key={m} className={pill(mode === m)} aria-pressed={mode === m} onClick={() => setMode(mode === m ? "" : m)}>{MODE_LABEL[m]}</button>)}
          <span className="mx-1 h-6 w-px bg-ink/20" />
          {[1, 2, 3, 4, 6, 8].map((k) => <button key={k} className={pill(n === k)} aria-pressed={n === k} onClick={() => setN(n === k ? 0 : k)}>{k}P</button>)}
          <span className="mx-1 h-6 w-px bg-ink/20" />
          {["easy", "medium", "hard"].map((d) => <button key={d} className={pill(diff === d)} aria-pressed={diff === d} onClick={() => setDiff(diff === d ? "" : d)}>{d}</button>)}
          <button className={pill(quick)} aria-pressed={quick} onClick={() => setQuick(!quick)}>≤ 2 min</button>
        </div>
      </div>
      <p className="mt-4 text-sm font-bold" data-testid="count">{list.length} game{list.length === 1 ? "" : "s"}</p>
      <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((g) => <GameCard key={g.meta.id} def={g} />)}</div>
      {!list.length && <p className="card mt-4 p-6 text-center font-bold">No games match those filters.</p>}
      <h2 className="mt-10 text-2xl">Planned — not playable yet</h2>
      <p className="text-sm text-ink/70">Ideas on the roadmap. These have no play button until they are finished and tested.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PLANNED.filter((p) => !cat || p.category === cat).map((p) => (
          <div key={p.name} className="rounded-2xl border-[3px] border-dashed border-ink/40 p-3"><div className="flex items-center justify-between"><span className="display text-lg text-ink/70">{p.name}</span><span className="chip border-ink/40 text-ink/60">Planned</span></div><p className="text-sm text-ink/60">{p.idea}</p></div>
        ))}
      </div>
    </>
  );
}
export default function Page() { return <Suspense><Library /></Suspense>; }
