import { describe, expect, it } from "vitest";
import { lerpView, SnapshotBuffer } from "@/lib/interp";

describe("lerpView", () => {
  it("interpolates nested x and y values", () => {
    expect(lerpView(
      { players: [{ pos: { x: 0, y: 20 }, score: 1 }] },
      { players: [{ pos: { x: 100, y: 60 }, score: 2 }] },
      0.5,
    )).toEqual({ players: [{ pos: { x: 50, y: 40 }, score: 2 }] });
  });

  it("does not interpolate large position jumps", () => {
    expect(lerpView({ x: 0 }, { x: 161 }, 0.5)).toEqual({ x: 161 });
  });

  it("returns the new array when lengths differ", () => {
    const b = [{ x: 10 }];
    expect(lerpView([{ x: 0 }, { x: 1 }], b, 0.5)).toBe(b);
  });

  it("returns an object when its id changes", () => {
    const b = { id: "new", x: 20 };
    expect(lerpView({ id: "old", x: 0 }, b, 0.5)).toBe(b);
  });

  it("takes non-position numbers from the newer view", () => {
    expect(lerpView({ score: 2 }, { score: 9 }, 0.5)).toEqual({ score: 9 });
  });

  it("does not mutate either input", () => {
    const a = { pos: { x: 0 } }, b = { pos: { x: 10 } };
    lerpView(a, b, 0.5);
    expect(a).toEqual({ pos: { x: 0 } });
    expect(b).toEqual({ pos: { x: 10 } });
  });
});

describe("SnapshotBuffer", () => {
  it("samples between snapshots using their arrival times", () => {
    const buffer = new SnapshotBuffer();
    buffer.push({ x: 0 }, 0);
    buffer.push({ x: 10 }, 50);
    expect(buffer.sample(100)).toEqual({ x: 4 });
    expect(buffer.latest()).toEqual({ x: 10 });
  });

  it("uses the oldest view before the buffer and newest after it", () => {
    const buffer = new SnapshotBuffer(), oldest = { x: 0 }, newest = { x: 10 };
    buffer.push(oldest, 0);
    buffer.push(newest, 50);
    expect(buffer.sample(0)).toBe(oldest);
    expect(buffer.sample(1000)).toBe(newest);
  });

  it("clears snapshots and timing history", () => {
    const buffer = new SnapshotBuffer();
    buffer.push({ x: 1 }, 0);
    buffer.clear();
    expect(buffer.latest()).toBeUndefined();
    expect(buffer.sample(100)).toBeUndefined();
  });
});
