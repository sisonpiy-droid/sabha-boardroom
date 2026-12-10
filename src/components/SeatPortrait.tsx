"use client";

import React from "react";
import { Boxes, Gem, Landmark, Repeat, Route, ShieldCheck, Sprout, Swords, Users, Zap } from "lucide-react";
import type { AdvisorSeat } from "@/lib/types";

const EMBLEM = {
  scale: Landmark, demand: Repeat, economics: Boxes, brand: Gem, distribution: Route,
  org: Users, capital: ShieldCheck, speed: Zap, bootstrap: Sprout, contrarian: Swords,
} as const;

interface SeatPortraitProps {
  seat: AdvisorSeat;
  size?: number;
  speaking?: boolean;
  thinking?: boolean;
  dimmed?: boolean;
  selected?: boolean;
}

/**
 * Original generative avatar: a glowing orb with the seat's colour, initials and pillar emblem.
 * Deliberately not a likeness of anyone.
 */
export function SeatPortrait({ seat, size = 84, speaking = false, thinking = false, dimmed = false, selected = false }: SeatPortraitProps) {
  const c = seat.accentColor;
  const Icon = EMBLEM[seat.key as keyof typeof EMBLEM];
  const inner = size - 10;
  return (
    <div
      className={`relative inline-flex select-none items-center justify-center transition-all duration-500 ${speaking || dimmed ? "" : "orb-float"}`}
      style={{
        width: size, height: size,
        opacity: dimmed ? 0.3 : 1,
        transform: speaking ? "scale(1.14)" : selected ? "scale(1.05)" : "scale(1)",
        animationDelay: `${(seat.key.length % 5) * 0.45}s`,
        filter: speaking ? `drop-shadow(0 0 22px ${c}aa)` : `drop-shadow(0 6px 14px ${c}33)`,
      }}
    >
      {/* spinning aura ring */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded-full ${speaking ? "orb-ring" : ""}`}
        style={{ background: `conic-gradient(from 0deg, ${c}, transparent 35%, ${c}88 60%, transparent 85%, ${c})`, opacity: speaking ? 1 : 0.55 }}
      />
      {speaking && <span aria-hidden="true" className="animate-speak-ring absolute inset-[-8px] rounded-full border-2" style={{ borderColor: c }} />}
      {/* body */}
      <span
        className="relative flex items-center justify-center overflow-hidden rounded-full"
        style={{
          width: inner, height: inner,
          background: `radial-gradient(circle at 30% 24%, color-mix(in srgb, ${c} 70%, white) 0%, ${c} 38%, color-mix(in srgb, ${c} 35%, black) 100%)`,
          boxShadow: "inset 0 -10px 18px rgba(0,0,0,0.35), inset 0 3px 8px rgba(255,255,255,0.35)",
        }}
      >
        <span aria-hidden="true" className="absolute -left-1/4 -top-1/3 h-2/3 w-3/4 rounded-full bg-white/25 blur-md" />
        <span className="font-editorial relative font-semibold tracking-tight text-white drop-shadow" style={{ fontSize: size * 0.34 }}>
          {seat.initials}
        </span>
      </span>
      {size >= 52 && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 z-20 flex items-center justify-center rounded-full border-2 border-[#0b0a09]"
          style={{ width: size * 0.34, height: size * 0.34, background: "#15120f" }}
        >
          <Icon size={size * 0.18} color={c} strokeWidth={2.4} />
        </span>
      )}
      {thinking && (
        <span aria-label={`${seat.shortName} deliberating`} className="absolute -top-3 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-black/70 px-2 py-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="think-dot h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c }} />
          ))}
        </span>
      )}
    </div>
  );
}
