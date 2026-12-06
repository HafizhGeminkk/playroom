"use client";

import { useEffect, useMemo, useState } from "react";
import { getGame } from "@/games";
import { useT, ordinal } from "@/lib/i18n";
import { play } from "@/lib/sound";
import TrophyIcon from "@/components/TrophyIcon";
import type { RoomSeries } from "@/lib/useRoom";
import type { PlayerInfo } from "@/sdk/types";

interface Props {
  series: RoomSeries;
  players: PlayerInfo[];
  me: string | null;
  isHost: boolean;
  onNext: () => void;
  onLobby: () => void;
  lastGame: boolean;
}

const COLORS = ["#ff5a5f", "#ffd23f", "#3a86ff", "#06d6a0", "#9b5de5", "#f15bb5"];

function Confetti() {
  return <div className="series-confetti" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} className="series-confetti-piece" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i % 12) * 0.16}s`, backgroundColor: COLORS[i % COLORS.length] }} />)}</div>;
}

export default function SeriesResults({ series, players, me, isHost, onNext, onLobby, lastGame }: Props) {
  const { lang, t } = useT();
  const [stage, setStage] = useState<"winner" | "standings" | "champion">("winner");
  const [barsReady, setBarsReady] = useState(false);

  useEffect(() => {
    play("win");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setStage("standings"), reduced ? 0 : 2200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (stage !== "standings") return;
    const frame = window.requestAnimationFrame(() => setBarsReady(true));
    if (!lastGame) return () => window.cancelAnimationFrame(frame);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setStage("champion"), reduced ? 0 : 2800);
    return () => { window.cancelAnimationFrame(frame); window.clearTimeout(timer); };
  }, [stage, lastGame]);

  const ordered = useMemo(() => players.slice().sort((a, b) => (series.points[b.id] ?? 0) - (series.points[a.id] ?? 0) || a.name.localeCompare(b.name)), [players, series.points]);
  const rankedIds = Object.keys(series.ranks);
  const winners = ordered.filter((p) => series.ranks[p.id] === 1);
  const winnerNames = winners.map((p) => p.name).join(" & ");
  const winnerTitle = rankedIds.length > 1 && winners.length === rankedIds.length ? t("series.draw") : winners.length > 1 ? t("series.winners", { name: winnerNames }) : t("series.winner", { name: winnerNames || t("results.nobody") });
  const maxTotal = Math.max(1, ...ordered.map((p) => series.points[p.id] ?? 0));
  const topScore = series.points[ordered[0]?.id] ?? 0;
  const champions = ordered.filter((p) => (series.points[p.id] ?? 0) === topScore);
  const podium = ordered.map((p, i) => ({ player: p, rank: i > 0 && (series.points[p.id] ?? 0) === (series.points[ordered[i - 1].id] ?? 0) ? 1 + ordered.slice(0, i).findIndex((x) => (series.points[x.id] ?? 0) === (series.points[p.id] ?? 0)) : i + 1 }))
    .filter(({ rank }) => rank <= 3);
  const championTitle = champions.length > 1 ? t("series.champions", { name: champions.map((p) => p.name).join(" & ") }) : t("series.champion", { name: champions[0]?.name ?? t("results.nobody") });

  if (stage === "winner") return (
    <section className="card relative w-full max-w-lg overflow-hidden p-5 text-center" data-testid="series-winner">
      <Confetti />
      <div className="relative z-10">
        <TrophyIcon className="mx-auto h-16 w-16" />
        <h2 className="mt-2 text-3xl">{winnerTitle}</h2>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          {winners.map((p, i) => <div key={p.id} className="series-winner-player" style={{ animationDelay: `${i * 0.12}s` }}><span className="mx-auto grid h-16 w-16 place-items-center rounded-full border-[3px] border-ink text-3xl shadow-[3px_3px_0_#1b1b1f]" style={{ background: p.color }}>{p.avatar}</span><span className="mt-1 block font-bold">{p.name}</span></div>)}
        </div>
      </div>
    </section>
  );

  if (stage === "champion") return (
    <section className="card relative w-full max-w-lg overflow-hidden p-5 text-center" data-testid="series-champion">
      <Confetti />
      <div className="relative z-10">
        <h2 className="text-3xl">{championTitle}</h2>
        <h3 className="mt-4 font-bold">{t("series.podium")}</h3>
        <ol className="mt-2 space-y-2 text-left">
          {podium.map(({ player, rank }) => <li key={player.id} className="flex items-center gap-3 rounded-xl border-[3px] border-ink bg-white px-3 py-2 shadow-[3px_3px_0_#1b1b1f]">
            <span className="chip bg-sun">{lang === "id" ? t("series.place", { rank }) : ordinal(rank, lang)}</span>
            <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink text-lg" style={{ background: player.color }}>{player.avatar}</span>
            <span className="flex-1 truncate font-bold">{player.name}</span><span className="display text-xl">{series.points[player.id] ?? 0}</span>
          </li>)}
        </ol>
        {isHost ? <button className="btn btn-primary mt-5" data-testid="series-new" onClick={onLobby}>{t("series.newTournament")}</button> : <p className="mt-4 font-bold">{t("room.waitingHost")}</p>}
      </div>
    </section>
  );

  return (
    <section className="card w-full max-w-2xl p-4 sm:p-5" data-testid="series-standings">
      <h2 className="text-center text-2xl">{t("series.gameOf", { k: series.i + 1, n: series.games.length })}</h2>
      <ol className="mt-3 space-y-2">
        {ordered.map((p) => {
          const total = series.points[p.id] ?? 0, gained = series.gained[p.id] ?? 0, previous = total - gained;
          const rank = series.ranks[p.id];
          return <li key={p.id} className="flex items-center gap-2 rounded-xl border-[3px] border-ink bg-white p-2 shadow-[3px_3px_0_#1b1b1f]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink text-lg" style={{ background: p.color }}>{p.avatar}</span>
            <span className="w-20 truncate font-bold sm:w-28">{p.name}{p.id === me ? t("results.you") : ""}</span>
            <span className="chip shrink-0">{rank ? lang === "id" ? t("series.place", { rank }) : ordinal(rank, lang) : "—"}</span>
            <span className="relative h-5 min-w-8 flex-1 overflow-hidden rounded-md border-[2px] border-ink bg-paper">
              <span className="series-score-bar absolute inset-y-0 left-0" style={{ width: `${((barsReady ? total : previous) / maxTotal) * 100}%`, backgroundColor: p.color }} />
            </span>
            <span className="series-gain chip shrink-0 bg-mint" data-testid={`series-gain-${p.name}`}>+{gained}</span>
            <span className="display w-8 text-right" data-testid={`series-total-${p.name}`}>{total}</span>
          </li>;
        })}
      </ol>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {lastGame ? <p className="font-bold">{t("series.finalStandings")}</p> : isHost ? <>
          <button className="btn btn-primary" data-testid="series-next" onClick={onNext}>{t("series.next", { name: getGame(series.games[series.i + 1])?.meta.name ?? series.games[series.i + 1] })}</button>
          <button className="btn" onClick={onLobby}>{t("room.backLobby")}</button>
        </> : <p className="font-bold">{t("room.waitingHost")}</p>}
      </div>
    </section>
  );
}
