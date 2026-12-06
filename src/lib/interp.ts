type PlainObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is PlainObject {
  if (value === null || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function lerpView(a: unknown, b: unknown, k: number): unknown {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return b;
    return b.map((value, i) => lerpView(a[i], value, k));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    if ("id" in b && a.id !== b.id) return b;
    const result: PlainObject = {};
    for (const key of Object.keys(b)) {
      const av = a[key], bv = b[key];
      if ((key === "x" || key === "y") && typeof av === "number" && typeof bv === "number") {
        result[key] = Math.abs(bv - av) <= 160 ? av + (bv - av) * k : bv;
      } else result[key] = lerpView(av, bv, k);
    }
    return result;
  }
  return b;
}

interface Snapshot { value: unknown; time: number }

export class SnapshotBuffer {
  private snapshots: Snapshot[] = [];
  private intervalEma: number | null = null;

  push(value: unknown, now = performance.now()): void {
    const previous = this.snapshots[this.snapshots.length - 1];
    if (previous && now > previous.time) {
      const interval = now - previous.time;
      this.intervalEma = this.intervalEma === null ? interval : this.intervalEma * 0.9 + interval * 0.1;
    }
    this.snapshots.push({ value, time: now });
    if (this.snapshots.length > 4) this.snapshots.splice(0, this.snapshots.length - 4);
  }

  latest(): unknown {
    return this.snapshots[this.snapshots.length - 1]?.value;
  }

  sample(now = performance.now()): unknown {
    if (this.snapshots.length === 0) return undefined;
    const newest = this.snapshots[this.snapshots.length - 1];
    const delay = Math.max(40, Math.min(120, 1.6 * (this.intervalEma ?? 0)));
    const target = now - delay;
    if (target <= this.snapshots[0].time) return this.snapshots[0].value;
    if (target >= newest.time) return newest.value;

    for (let i = 1; i < this.snapshots.length; i++) {
      const b = this.snapshots[i];
      if (target <= b.time) {
        const a = this.snapshots[i - 1];
        return lerpView(a.value, b.value, (target - a.time) / (b.time - a.time));
      }
    }
    return newest.value;
  }

  clear(): void {
    this.snapshots = [];
    this.intervalEma = null;
  }
}
