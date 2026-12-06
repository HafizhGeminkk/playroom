import { describe, expect, it } from "vitest";
import { GAMES } from "@/games";
import { BOTS } from "./bots";
import { fuzz } from "./helpers";

describe("registry", () => {
  it("has unique ids and honest metadata", () => {
    expect(new Set(GAMES.map((g) => g.meta.id)).size).toBe(GAMES.length);
    for (const g of GAMES) {
      const m = g.meta;
      expect(m.minPlayers).toBeGreaterThanOrEqual(1); expect(m.maxPlayers).toBeGreaterThanOrEqual(m.minPlayers);
      expect(m.modes.length).toBeGreaterThan(0); expect(m.howTo.length).toBeGreaterThan(1);
      if (m.controls.includes("gamepad")) expect(g.tick, m.id).toBeTypeOf("function");
      if (m.controls.includes("pointer")) { expect(g.pointer, m.id).toBeTypeOf("function"); expect(g.action, m.id).toBeTypeOf("function"); }
      if (m.controls.includes("text")) expect(g.action, m.id).toBeTypeOf("function");
      // phone pads only send gamepad input
      if (m.modes.includes("phone")) expect(m.controls, m.id).toEqual(["gamepad"]);
      // local hot-seat needs to know whose turn it is; hidden-information games must not be local
      if (m.modes.includes("local") && !m.controls.includes("gamepad")) { expect(g.turn, m.id).toBeTypeOf("function"); expect(g.view, m.id).toBeUndefined(); }
    }
  });
});

describe.each(GAMES.map((g) => [g.meta.id, g] as const))("%s", (_id, def) => {
  for (const n of new Set([def.meta.minPlayers, def.meta.maxPlayers])) {
    it(`plays a full match to a valid result with ${n} player(s)`, () => {
      for (const seed of [1, 2, 3]) {
        const { m, players, secs } = fuzz(def, n, seed * 7919 + n, BOTS[def.meta.id]);
        expect(m.over, `${def.meta.id} did not finish (ran ${secs}s)`).not.toBeNull();
        expect(Object.keys(m.over!.scores).sort()).toEqual(players.map((p) => p.id).sort());
        expect(m.over!.winners.length).toBeGreaterThan(0);
        for (const w of m.over!.winners) expect(players.some((p) => p.id === w)).toBe(true);
        // state survives a JSON round trip (required for network sync)
        expect(JSON.parse(JSON.stringify(m.state))).toEqual(JSON.parse(JSON.stringify(m.state)));
      }
    });
  }
  it("ignores malformed and out-of-turn actions", () => {
    const { m } = fuzz(def, def.meta.minPlayers, 5, undefined, 1);
    const before = JSON.stringify(m.state);
    for (const a of [null, 5, "x", [], {}, { i: -1 }, { i: 1e9 }, { c: "a", r: {} }, { k: "h", i: 2.5 }, { text: 5 }, { type: "nope" }]) m.act("intruder", a as any);
    expect(JSON.stringify(m.state)).toBe(before);
    for (const p of m.players) for (const a of [{}, { i: -1 }, { i: 1e9 }, { c: "a", r: {} }, { k: "h", i: 2.5 }, { text: 5 }, { type: "nope" }, { i: null }]) expect(() => m.act(p.id, a)).not.toThrow();
  });
});
