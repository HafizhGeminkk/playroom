"use client";

import { GAMES, getGame } from "@/games";
import TrophyIcon from "@/components/TrophyIcon";
import type { RoomPlayer, RoomSeries } from "@/lib/useRoom";
import { useT } from "@/lib/i18n";
import type { Mode } from "@/sdk/types";

interface Props {
  series: RoomSeries | null;
  players: RoomPlayer[];
  isHost: boolean;
  mode: "online" | "phone";
  seatCount: number;
  draftLength: number | null;
  draft: string[];
  onLength: (length: number | null) => void;
  onDraft: (games: string[]) => void;
  onSave: (games: string[]) => void;
  onCancel: () => void;
}

const LENGTHS = [3, 5, 7, 9] as const;

export default function SeriesSetup({ series, players, isHost, mode, seatCount, draftLength, draft, onLength, onDraft, onSave, onCancel }: Props) {
  const { t } = useT();
  if (!series && !isHost) return null;

  if (series) {
    const roster = { ...series.roster, ...Object.fromEntries(players.map((p) => [p.id, { name: p.name, avatar: p.avatar, color: p.color }])) };
    const standings = Object.entries(roster).sort(([a], [b]) => (series.points[b] ?? 0) - (series.points[a] ?? 0) || roster[a].name.localeCompare(roster[b].name));
    return (
      <section className="card p-4" data-testid="series-lobby">
        <div className="flex items-center gap-2"><TrophyIcon className="h-7 w-7 shrink-0" /><h2 className="text-xl">{t("series.title")}</h2></div>
        <ol className="mt-2 space-y-1">
          {series.games.map((id, i) => <li key={`${id}-${i}`} className={`flex items-center gap-2 rounded-lg border-2 border-ink px-2 py-1 ${i === series.i ? "bg-sun" : "bg-white"}`}><span className="font-bold">{t("series.gameOf", { k: i + 1, n: series.games.length })}</span><span className="flex-1 truncate">{getGame(id)?.meta.name ?? id}</span></li>)}
        </ol>
        <h3 className="mt-3 font-bold">{t("series.standings")}</h3>
        <ol className="mt-1 space-y-1">
          {standings.map(([id, p], i) => <li key={id} className="flex items-center gap-2 rounded-lg border-2 border-ink px-2 py-1"><span className="display w-5">{i + 1}</span><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-ink" style={{ background: p.color }}>{p.avatar}</span><span className="flex-1 truncate font-bold">{p.name}</span><span className="display">{series.points[id] ?? 0}</span></li>)}
        </ol>
        {isHost && <button className="btn btn-sm mt-3" data-testid="series-cancel" onClick={onCancel}>{t("series.cancel")}</button>}
      </section>
    );
  }

  const randomGames = () => {
    if (!draftLength) return;
    const pool = GAMES.filter((g) => g.meta.modes.includes(mode as Mode) && seatCount >= g.meta.minPlayers && seatCount <= g.meta.maxPlayers && !draft.includes(g.meta.id));
    const next = [...draft];
    while (next.length < draftLength && pool.length) {
      const i = Math.floor(Math.random() * pool.length);
      next.push(pool.splice(i, 1)[0].meta.id);
    }
    onDraft(next);
  };

  return (
    <section className="card p-4" data-testid="series-builder">
      <div className="flex items-center gap-2"><TrophyIcon className="h-7 w-7 shrink-0" /><h2 className="text-xl">{t("series.title")}</h2></div>
      <p className="mt-1 text-sm font-semibold text-ink/70">{t("series.chooseLength")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {LENGTHS.map((length) => <button key={length} className={`btn btn-sm ${draftLength === length ? "bg-sun" : ""}`} data-testid={`series-len-${length}`} aria-pressed={draftLength === length} onClick={() => { onLength(length); onDraft([]); }}>{length}</button>)}
      </div>
      {draftLength !== null && <>
        <p className="mt-3 text-sm font-semibold">{t("series.pickPrompt")}</p>
        <ol className="mt-2 space-y-1">
          {Array.from({ length: draftLength }, (_, i) => {
            const id = draft[i];
            return <li key={i} className="flex items-center gap-2 rounded-lg border-2 border-ink px-2 py-1"><span className="flex-1 truncate">{id ? getGame(id)?.meta.name ?? id : t("series.slot", { k: i + 1 })}</span>{id && <button className="btn btn-sm !px-2" aria-label={t("series.removeGame", { k: i + 1 })} data-testid={`series-remove-${i}`} onClick={() => onDraft(draft.filter((_, j) => j !== i))}>✕</button>}</li>;
          })}
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-sm" data-testid="series-random" onClick={randomGames}>{t("series.random")}</button>
          <button className="btn btn-sm btn-primary" data-testid="series-save" disabled={draft.length !== draftLength} onClick={() => onSave(draft)}>{t("series.save")}</button>
          <button className="btn btn-sm" onClick={() => { onLength(null); onDraft([]); }}>{t("series.closeBuilder")}</button>
        </div>
      </>}
    </section>
  );
}
