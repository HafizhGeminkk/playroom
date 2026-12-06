import { describe, expect, it } from "vitest";
import { placePoints, placements } from "@/sdk/series";

describe("tournament placements", () => {
  it("orders the winner first, then ranks by score", () => {
    expect(placements({ winners: ["b"], scores: { a: 5, b: 20, c: 12, d: 8 } }, ["a", "b", "c", "d"])).toEqual({ b: 1, c: 2, d: 3, a: 4 });
  });

  it("gives ties the same rank and skips the next rank", () => {
    expect(placements({ winners: ["a", "b"], scores: { a: 10, b: 10, c: 7, d: 7 } }, ["a", "b", "c", "d"])).toEqual({ a: 1, b: 1, c: 3, d: 3 });
  });

  it("ranks every player first in an all-winner draw", () => {
    expect(placements({ winners: ["a", "b", "c"], scores: { a: 3, b: 3, c: 3 } }, ["a", "b", "c"])).toEqual({ a: 1, b: 1, c: 1 });
  });

  it("ranks a solo player first", () => {
    expect(placements({ winners: [], scores: {} }, ["solo"])).toEqual({ solo: 1 });
  });

  it("treats absent scores as zero and ties them", () => {
    expect(placements({ winners: ["a"], scores: { a: 2, b: 0 } }, ["a", "b", "c"])).toEqual({ a: 1, b: 2, c: 2 });
  });

  it("awards placement points through ninth and one point thereafter", () => {
    expect(Array.from({ length: 10 }, (_, i) => placePoints(i + 1))).toEqual([10, 7, 5, 4, 3, 2, 1, 1, 1, 1]);
  });
});
