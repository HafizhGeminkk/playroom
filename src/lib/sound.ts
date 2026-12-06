"use client";
import { getProfile } from "./profile";
let ac: AudioContext | null = null;
// name -> [startHz, endHz, seconds, wave]
const SFX: Record<string, [number, number, number, OscillatorType]> = {
  tick: [440, 440, 0.08, "square"], go: [660, 990, 0.25, "square"], boom: [180, 40, 0.35, "sawtooth"], pass: [520, 780, 0.1, "triangle"],
  shoot: [900, 300, 0.1, "square"], win: [523, 1046, 0.4, "triangle"], kick: [220, 140, 0.07, "triangle"], dash: [300, 600, 0.12, "sawtooth"],
  jump: [330, 660, 0.12, "sine"], drop: [300, 200, 0.08, "sine"], eat: [700, 900, 0.05, "sine"], click: [600, 600, 0.04, "square"], wrong: [200, 120, 0.25, "square"],
};
export function play(name: string) {
  if (typeof window === "undefined" || !getProfile().sound) return;
  const d = SFX[name]; if (!d) return;
  try {
    ac ??= new AudioContext(); if (ac.state === "suspended") void ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = d[3]; o.frequency.setValueAtTime(d[0], t); o.frequency.exponentialRampToValueAtTime(Math.max(20, d[1]), t + d[2]);
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + d[2]);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d[2] + 0.02);
  } catch { /* audio is optional */ }
}
