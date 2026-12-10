"use client";

import React from "react";
import { ADVISOR_SEATS } from "@/lib/seats";
import type { SeatKey } from "@/lib/types";
import { SeatPortrait } from "./SeatPortrait";

/** Hero art: the room as a glowing constellation, wired together, with the Contrarian at the centre. */
export function Constellation({ onSelect }: { onSelect: (k: SeatKey) => void }) {
  const builders = ADVISOR_SEATS.filter((s) => s.key !== "contrarian");
  const centre = ADVISOR_SEATS.find((s) => s.key === "contrarian")!;
  const pts = builders.map((_, i) => {
    const a = (i / builders.length) * Math.PI * 2 - Math.PI / 2;
    return { x: 50 + 38 * Math.cos(a), y: 50 + 38 * Math.sin(a) };
  });
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px]" aria-label="The Sabha room">
      <div aria-hidden="true" className="absolute inset-[8%] rounded-full border border-white/[0.07]" />
      <div aria-hidden="true" className="absolute inset-[24%] rounded-full border border-dashed border-white/[0.09]" />
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 h-full w-full">
        {pts.map((p, i) => (
          <line key={i} x1={p.x} y1={p.y} x2="50" y2="50" stroke={builders[i].accentColor} strokeOpacity="0.35" strokeWidth="0.35" />
        ))}
        {pts.map((p, i) => {
          const q = pts[(i + 1) % pts.length];
          return <line key={`e${i}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#fff" strokeOpacity="0.07" strokeWidth="0.25" />;
        })}
      </svg>
      {pts.map((p, i) => (
        <button key={builders[i].key} type="button" onClick={() => onSelect(builders[i].key)} aria-label={builders[i].name}
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-110" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <SeatPortrait seat={builders[i]} size={64} />
        </button>
      ))}
      <button type="button" onClick={() => onSelect("contrarian")} aria-label={centre.name} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-110">
        <SeatPortrait seat={centre} size={92} speaking />
      </button>
    </div>
  );
}
