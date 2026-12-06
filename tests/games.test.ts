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

describe("hidden information never reaches other players", () => {
  const leak = (def: any, n: number, secret: (s: any) => string[], viewer: (s: any) => (string | null)[]) => {
    const { m } = fuzz(def, n, 11, undefined, 3);
    for (const pid of viewer(m.state)) { const json = JSON.stringify(m.view(pid)); for (const x of secret(m.state)) expect(json.includes(x), `${def.meta.id} leaked to ${pid}`).toBe(false); }
  };
  const get = (id: string) => GAMES.find((g) => g.meta.id === id)!;
  it("draw-and-guess hides the word from guessers and spectators", () => leak(get("draw-and-guess"), 3, (s) => [`"${s.word}"`], (s) => [null, ...s.ids.filter((x: string) => x !== s.ids[s.turn])]));
  it("word-scramble hides the answer", () => leak(get("word-scramble"), 2, (s) => [`"${s.words[s.i]}"`], (s) => [null, ...s.ids]));
  it("sea-battle hides the enemy fleet", () => {
    const { m } = fuzz(get("sea-battle"), 2, 11, undefined, 0.1);
    expect(m.view("p0").ships[1]).toBeNull(); expect(m.view("p1").ships[0]).toBeNull(); expect(m.view(null).ships).toEqual([null, null]); expect(m.view("p0").ships[0]).toEqual(m.state.ships[0]);
  });
  it("quiz-show hides the answer index while asking", () => { const { m } = fuzz(get("quiz-show"), 2, 11, undefined, 0.1); if (m.state.phase === "ask") expect(m.view("p0").ans).toBe(-1); });
  it("letter-hunt hides the word", () => leak(get("letter-hunt"), 2, (s) => [s.words[s.i], JSON.stringify(s.words[s.i].split(""))], (s) => (s.phase === "ask" ? [null, ...s.ids] : [])));
  it("mine-hunt never sends mine positions", () => { const { m } = fuzz(get("mine-hunt"), 2, 11, undefined, 0.05); expect(m.view("p0").mines).toBeUndefined(); expect(m.view(null).mines).toBeUndefined(); });
});
