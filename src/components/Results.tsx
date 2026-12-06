"use client";
import type { PlayerInfo, Result } from "@/sdk/types";
import { useT } from "@/lib/i18n";

export default function Results({ result, players, me, children }: { result: Result; players: PlayerInfo[]; me?: string | null; children?: React.ReactNode }) {
  const { lang, t } = useT();
  const order = players.slice().sort((a, b) => (result.winners.includes(b.id) ? 1 : 0) - (result.winners.includes(a.id) ? 1 : 0) || (result.scores[b.id] ?? 0) - (result.scores[a.id] ?? 0));
  const winners = players.filter((p) => result.winners.includes(p.id));
  const title = players.length === 1 ? t("results.runComplete") : winners.length === players.length ? t("results.draw") : winners.length > 1 ? `${winners.map((w) => w.name).join(" & ")} ${lang === "id" ? "menang!" : "win!"}` : t("results.wins", { name: winners[0]?.name ?? t("results.nobody") });
  return (
    <div className="card pop mx-auto max-w-md p-5 text-center" data-testid="results">
      <div className="text-5xl">{players.length === 1 ? "🏁" : "🏆"}</div>
      <h2 className="mt-1 text-3xl" data-testid="results-title">{title}</h2>
      <ol className="mt-4 space-y-2 text-left">
        {order.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 rounded-xl border-2 border-ink px-3 py-2" style={{ background: result.winners.includes(p.id) ? "#fff3bf" : "#fff" }}>
            <span className="display w-6 text-lg">{i + 1}</span>
            <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink text-lg" style={{ background: p.color }}>{p.avatar}</span>
            <span className="flex-1 truncate font-bold">{p.name}{p.id === me ? t("results.you") : ""}</span>
            <span className="display text-xl">{result.scores[p.id] ?? 0}</span>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  );
}
