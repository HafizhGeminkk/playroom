import { GameDef, Input, NO_INPUT, PlayerInfo, Result, Rng, mulberry32 } from "./types";

/** Shared game lifecycle used by the local runtime (browser) and the online runtime (server). */
export class Match {
  state: any;
  rng: Rng;
  inputs: Record<string, Input> = {};
  over: Result | null = null;
  constructor(public def: GameDef, public players: PlayerInfo[], seed = (Math.random() * 2 ** 31) | 0) {
    this.rng = mulberry32(seed);
    this.state = def.init(players, this.rng);
    for (const p of players) this.inputs[p.id] = { ...NO_INPUT };
  }
  setInput(pid: string, i: Partial<Input>) {
    if (!(pid in this.inputs)) return;
    const n = (v: unknown) => (typeof v === "number" && isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);
    this.inputs[pid] = { x: n(i.x), y: n(i.y), a: !!i.a, b: !!i.b };
  }
  step(dt: number) {
    if (this.over) return;
    this.def.tick?.(this.state, this.inputs, dt, this.rng);
    this.over = this.def.result(this.state);
  }
  act(pid: string, a: unknown) {
    if (this.over || !this.def.action || !(pid in this.inputs)) return;
    if (a === null || typeof a !== "object") return;
    this.def.action(this.state, pid, a, this.rng);
    this.over = this.def.result(this.state);
  }
  view(pid: string | null) {
    return this.def.view ? this.def.view(this.state, pid) : this.state;
  }
}
