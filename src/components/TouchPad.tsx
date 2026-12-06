"use client";
import { useRef, useState } from "react";
import type { GameMeta, Input } from "@/sdk/types";
import { gameText } from "@/games/i18n-id";
import { useT } from "@/lib/i18n";

/** On-screen controller: a thumb stick plus up to two buttons. Calls onInput on every change. */
export default function TouchPad({ meta, color, label, onInput, big }: { meta: GameMeta; color: string; label?: string; onInput: (i: Input) => void; big?: boolean }) {
  const { lang, t } = useT(), buttons = gameText(meta, lang).buttons;
  const st = useRef<Input>({ x: 0, y: 0, a: false, b: false });
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [held, setHeld] = useState({ a: false, b: false });
  const push = (patch: Partial<Input>) => { st.current = { ...st.current, ...patch }; onInput(st.current); };
  const size = big ? 170 : 104, R = size / 2;
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(); let x = (e.clientX - r.left - R) / (R * 0.6), y = (e.clientY - r.top - R) / (R * 0.6);
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const dead = (v: number) => (Math.abs(v) < 0.25 ? 0 : Math.round(v * 10) / 10);
    setKnob({ x, y }); push({ x: dead(x), y: dead(y) });
  };
  const end = () => { setKnob({ x: 0, y: 0 }); push({ x: 0, y: 0 }); };
  const btn = (k: "a" | "b", text: string) => (
    <button key={k} aria-label={`${label || ""} ${text}`} data-testid={`pad-${k}`}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setHeld((h) => ({ ...h, [k]: true })); push({ [k]: true }); if (navigator.vibrate) navigator.vibrate(10); }}
      onPointerUp={() => { setHeld((h) => ({ ...h, [k]: false })); push({ [k]: false }); }} onPointerCancel={() => { setHeld((h) => ({ ...h, [k]: false })); push({ [k]: false }); }}
      onContextMenu={(e) => e.preventDefault()}
      className="display touch-none select-none rounded-full border-[3px] border-ink text-white"
      style={{ width: meta.noStick ? size * 1.25 : size * 0.72, height: meta.noStick ? size * 1.25 : size * 0.72, background: color, fontSize: big ? 22 : 15, boxShadow: held[k] ? "1px 1px 0 #1b1b1f" : "4px 4px 0 #1b1b1f", transform: held[k] ? "translate(3px,3px)" : undefined }}>
      {text}
    </button>
  );
  return (
    <div className="flex items-center justify-between gap-3 touch-none select-none" data-testid="touchpad">
      {!meta.noStick && (
        <div onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === "touch") move(e); }} onPointerUp={end} onPointerCancel={end}
          className="relative shrink-0 touch-none rounded-full border-[3px] border-ink bg-white" style={{ width: size, height: size }} aria-label={label ? `${label} ${t("touchpad.stick")}` : t("touchpad.stick")} data-testid="pad-stick">
          <div className="pointer-events-none absolute rounded-full border-[3px] border-ink" style={{ width: size * 0.45, height: size * 0.45, left: R - size * 0.225 + knob.x * R * 0.5 - 3, top: R - size * 0.225 + knob.y * R * 0.5 - 3, background: color }} />
        </div>
      )}
      {label && <span className="display truncate text-sm">{label}</span>}
      <div className={`flex items-center gap-2 ${meta.noStick ? "mx-auto" : ""}`}>
        {buttons?.b && btn("b", buttons.b)}
        {buttons?.a && btn("a", buttons.a)}
      </div>
    </div>
  );
}
