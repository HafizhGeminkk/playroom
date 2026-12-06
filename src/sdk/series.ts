import type { Result } from "@/sdk/types";

export const SERIES_LENGTHS = [3, 5, 7, 9] as const;
export const PLACE_POINTS = [10, 7, 5, 4, 3, 2, 1, 1, 1];

export function placements(result: Result, ids: string[]): Record<string, number> {
  const winners = new Set(result.winners);
  const ordered = ids.map((id) => ({
    id,
    winner: winners.has(id),
    score: result.scores[id] ?? 0,
  })).sort((a, b) => Number(b.winner) - Number(a.winner) || b.score - a.score);

  const ranks: Record<string, number> = {};
  let rank = 1;
  for (let i = 0; i < ordered.length; i++) {
    if (i > 0 && (ordered[i].winner !== ordered[i - 1].winner || ordered[i].score !== ordered[i - 1].score)) rank = i + 1;
    ranks[ordered[i].id] = rank;
  }
  return ranks;
}

export function placePoints(rank: number): number {
  return PLACE_POINTS[rank - 1] ?? 1;
}
