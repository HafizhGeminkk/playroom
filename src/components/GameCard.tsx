"use client";
import Link from "next/link";
import type { GameDef } from "@/sdk/types";
import Thumb from "./Thumb";

export const MODE_LABEL = { local: "Same device", online: "Online", phone: "Phone pads" } as const;
export const CAT_LABEL = { action: "Action & Arcade", sports: "Racing & Sports", party: "Social & Party", strategy: "Strategy & Board", physics: "Physics & Skill" } as const;
export const players = (m: GameDef["meta"]) => (m.minPlayers === m.maxPlayers ? `${m.minPlayers}` : `${m.minPlayers}–${m.maxPlayers}`);

export default function GameCard({ def, wide }: { def: GameDef; wide?: boolean }) {
  const m = def.meta;
  return (
    <Link href={`/games/${m.id}`} data-testid={`card-${m.id}`} className={`card group block overflow-hidden transition-transform hover:-translate-y-1 ${wide ? "w-64 shrink-0 sm:w-72" : ""}`}>
      <div className="border-b-[3px] border-ink"><Thumb def={def} /></div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg leading-tight">{m.name}</h3>
          <span className="chip shrink-0" title="Players">👥 {players(m)}</span>
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-ink/70">{m.description}</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {m.modes.map((x) => <span key={x} className="chip" style={{ background: x === "online" ? "#d7f5ff" : x === "phone" ? "#ffe8d6" : "#e9ffd9" }}>{MODE_LABEL[x]}</span>)}
          <span className="chip">⏱ {m.minutes} min</span>
        </div>
      </div>
    </Link>
  );
}
