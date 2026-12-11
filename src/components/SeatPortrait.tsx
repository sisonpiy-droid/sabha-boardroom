"use client";

import React from "react";
import { Boxes, Gem, Landmark, Repeat, Route, ShieldCheck, Sprout, Swords, Users, Zap } from "lucide-react";
import type { AdvisorSeat } from "@/lib/types";

const EMBLEM = {
  scale: Landmark, demand: Repeat, economics: Boxes, brand: Gem, distribution: Route,
  org: Users, capital: ShieldCheck, speed: Zap, bootstrap: Sprout, contrarian: Swords,
} as const;

// Hair silhouettes on a 100x100 canvas; head is a circle at (50,44) r16.
const HAIR: Record<AdvisorSeat["portraitVariant"]["hairStyle"], string> = {
  parted: "M33 42 Q33 24 50 24 Q67 24 67 42 Q60 33 46 34 Q38 35 33 42Z",
  bun: "M32 46 Q30 24 50 24 Q70 24 68 46 Q64 32 50 32 Q36 32 32 46Z M44 18 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0Z",
  "short-fade": "M34 40 Q35 26 50 26 Q65 26 66 40 Q58 33 50 33 Q42 33 34 40Z",
  bob: "M30 58 Q26 24 50 23 Q74 24 70 58 Q66 40 62 36 Q50 30 38 36 Q34 40 30 58Z",
  swept: "M32 42 Q34 22 54 24 Q70 26 67 42 Q58 30 44 36 Q36 38 32 42Z",
  "silver-crop": "M34 40 Q36 27 50 27 Q64 27 66 40 Q58 34 50 34 Q42 34 34 40Z",
  wavy: "M31 48 Q27 22 50 22 Q73 22 69 48 Q66 34 50 33 Q34 34 31 48Z",
};

const PHOTO = new Set(["scale", "demand", "economics", "distribution", "capital", "bootstrap", "contrarian"]);

interface SeatPortraitProps {
  seat: AdvisorSeat;
  size?: number;
  speaking?: boolean;
  thinking?: boolean;
  dimmed?: boolean;
  selected?: boolean;
}

/**
 * Illustrated portrait of the seat (supplied artwork) with a generic faceless fallback.
 */
export function SeatPortrait({ seat, size = 84, speaking = false, thinking = false, dimmed = false, selected = false }: SeatPortraitProps) {
  const c = seat.accentColor;
  const v = seat.portraitVariant;
  const Icon = EMBLEM[seat.key as keyof typeof EMBLEM];
  const r = size / 2;
  return (
    <div
      className="relative inline-block select-none transition-all duration-300"
      style={{ width: size, height: size, opacity: dimmed ? 0.35 : 1, transform: speaking ? "translateY(-4px) scale(1.06)" : selected ? "scale(1.04)" : "none" }}
    >
      {speaking && <span aria-hidden="true" className="animate-speak-ring absolute inset-[-5px] border-2" style={{ borderColor: c, borderRadius: r + 5 }} />}
      {PHOTO.has(seat.key) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/seats/${seat.key}.webp`} alt={`${seat.name}, illustrated portrait`} width={size} height={size} draggable={false} className="block h-full w-full object-cover" style={{ borderRadius: r, boxShadow: speaking ? `0 10px 28px -8px ${c}` : "0 1px 3px rgba(0,0,0,0.25)", outline: `2px solid ${speaking ? c : "rgba(255,255,255,0.18)"}`, outlineOffset: -2 }} />
      ) : (
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`${seat.name}, illustrated`} style={{ borderRadius: r, boxShadow: speaking ? `0 10px 28px -8px ${c}` : "0 1px 2px rgba(0,0,0,0.12)", display: "block" }}>
        <defs>
          <linearGradient id={`bg-${seat.key}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c} stopOpacity="0.95" />
            <stop offset="1" stopColor={c} stopOpacity="0.62" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#bg-${seat.key})`} />
        <circle cx="82" cy="18" r="26" fill="#fff" opacity="0.1" />
        {/* shoulders + garment */}
        <path d="M14 100 Q16 68 50 64 Q84 68 86 100Z" fill={v.jacketColor} />
        <path d="M42 64 L50 80 L58 64Z" fill={v.tieOrAccent} opacity="0.95" />
        {/* neck + head */}
        <rect x="44" y="54" width="12" height="13" rx="4" fill={v.skinTone} />
        <circle cx="50" cy="44" r="16" fill={v.skinTone} />
        {v.beard !== "none" && <path d="M36 48 Q38 66 50 66 Q62 66 64 48 Q58 56 50 56 Q42 56 36 48Z" fill={v.hairColor} opacity={v.beard === "stubble" ? 0.45 : 0.9} />}
        <path d={HAIR[v.hairStyle]} fill={v.hairColor} />
        {v.glasses !== "none" && (
          <g fill="none" stroke="#161210" strokeWidth="1.6" opacity="0.85">
            <rect x="36" y="41" width="12" height="9" rx={v.glasses === "round" ? 5 : 2} />
            <rect x="52" y="41" width="12" height="9" rx={v.glasses === "round" ? 5 : 2} />
            <path d="M48 45 H52" />
          </g>
        )}
      </svg>
      )}
      {size >= 52 && (
        <span aria-hidden="true" className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border-2 border-white bg-[#14110f]" style={{ width: size * 0.32, height: size * 0.32 }}>
          <Icon size={size * 0.17} color="#fff" strokeWidth={2.4} />
        </span>
      )}
      {thinking && (
        <span aria-label={`${seat.shortName} deliberating`} className="absolute -top-3 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/80 px-2 py-1">
          {[0, 1, 2].map((i) => <span key={i} className="think-dot h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c }} />)}
        </span>
      )}
    </div>
  );
}
