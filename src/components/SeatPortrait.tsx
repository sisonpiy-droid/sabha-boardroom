"use client";

import React from "react";
import { Boxes, Gem, Landmark, Repeat, Route, ShieldCheck, Sprout, Swords, Users, Zap } from "lucide-react";
import type { AdvisorSeat } from "@/lib/types";

const EMBLEM = { scale: Landmark, demand: Repeat, economics: Boxes, brand: Gem, distribution: Route, org: Users, capital: ShieldCheck, speed: Zap, bootstrap: Sprout, contrarian: Swords } as const;

interface SeatPortraitProps {
  seat: AdvisorSeat;
  size?: number;
  speaking?: boolean;
  thinking?: boolean;
  dimmed?: boolean;
  selected?: boolean;
}

/**
 * Custom original editorial SVG portrait for each Sabha advisor archetype.
 * Pure vector geometry — zero third-party images or celebrity likenesses.
 */
export function SeatPortrait({
  seat,
  size = 84,
  speaking = false,
  thinking = false,
  dimmed = false,
  selected = false,
}: SeatPortraitProps) {
  const v = seat.portraitVariant;
  const uid = `seat-${seat.key}`;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none transition-transform duration-300 ${speaking || dimmed ? "" : "animate-idle"}`}
      style={{
        width: size,
        height: size,
        opacity: dimmed ? 0.36 : 1,
        animationDelay: `${(seat.key.length % 5) * 0.4}s`,
        transform: speaking ? "translateY(-4px) scale(1.06)" : selected ? "scale(1.03)" : "scale(1)",
      }}
    >
      {/* Active speaking acoustic pulse halo */}
      {speaking && (
        <span
          aria-hidden="true"
          className="animate-speak-ring absolute inset-[-6px] rounded-full border-2"
          style={{ borderColor: seat.accentColor }}
        />
      )}

      {/* Pillar emblem */}
      {size >= 56 && (() => {
        const Icon = EMBLEM[seat.key as keyof typeof EMBLEM];
        return (
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 z-20 flex items-center justify-center rounded-full border-2 border-white shadow-md"
            style={{ width: size * 0.32, height: size * 0.32, backgroundColor: seat.accentColor }}
          >
            <Icon size={size * 0.17} color="#fff" strokeWidth={2.2} />
          </span>
        );
      })()}

      {/* Thinking dots badge */}
      {thinking && (
        <span
          aria-label={`${seat.shortName} deliberating`}
          className="absolute -top-2 right-0 z-20 inline-flex items-center gap-1 rounded-full border border-[#3a342e] bg-[#1d1a17] px-2 py-1 shadow-md"
        >
          <span className="think-dot h-1.5 w-1.5 rounded-full" style={{ backgroundColor: seat.accentColor }} />
          <span className="think-dot h-1.5 w-1.5 rounded-full" style={{ backgroundColor: seat.accentColor }} />
          <span className="think-dot h-1.5 w-1.5 rounded-full" style={{ backgroundColor: seat.accentColor }} />
        </span>
      )}

      {/* Live audio equalizer indicator while speaking */}
      {speaking && (
        <span
          aria-hidden="true"
          className="absolute -top-2 right-0 z-20 inline-flex h-5 items-end gap-[2px] rounded-full border px-1.5 py-1 shadow-md"
          style={{ backgroundColor: "#1a1714", borderColor: seat.accentColor }}
        >
          <span className="eq-bar h-2.5 w-[2.5px] rounded-full" style={{ backgroundColor: seat.accentColor }} />
          <span className="eq-bar h-3 w-[2.5px] rounded-full" style={{ backgroundColor: seat.accentColor }} />
          <span className="eq-bar h-2 w-[2.5px] rounded-full" style={{ backgroundColor: seat.accentColor }} />
        </span>
      )}

      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        className="overflow-visible rounded-full"
        role="img"
        aria-label={`${seat.name}, ${seat.pillar}`}
      >
        <defs>
          <clipPath id={`${uid}-clip`}>
            <circle cx="60" cy="60" r="54" />
          </clipPath>
          <radialGradient id={`${uid}-bg`} cx="50%" cy="32%" r="68%">
            <stop offset="0%" stopColor={seat.accentColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#1b1815" stopOpacity="0.98" />
          </radialGradient>
        </defs>

        {/* Outer brass/accent ring */}
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="#1b1815"
          stroke={speaking || selected ? seat.accentColor : "#463f38"}
          strokeWidth={speaking ? 2.8 : selected ? 2.2 : 1.5}
        />

        <g clipPath={`url(#${uid}-clip)`}>
          {/* Portrait backdrop */}
          <rect x="0" y="0" width="120" height="120" fill={`url(#${uid}-bg)`} />

          {/* Subtle geometric architectural halo line */}
          <circle cx="60" cy="54" r="36" fill="none" stroke={seat.accentColor} strokeOpacity="0.22" strokeWidth="1" />

          {/* Hair back layer for bun / bob / swept styles */}
          {v.hairStyle === "bun" && (
            <g fill={v.hairColor}>
              <circle cx="60" cy="24" r="12" />
              <ellipse cx="60" cy="46" rx="23" ry="20" />
            </g>
          )}
          {v.hairStyle === "bob" && (
            <path d="M35 48 C34 30, 86 30, 85 48 L88 74 C82 77, 78 75, 76 68 L44 68 C42 75, 38 77, 32 74 Z" fill={v.hairColor} />
          )}
          {v.hairStyle === "swept" && (
            <path d="M36 47 C36 28, 84 28, 84 47 L86 70 C78 73, 42 73, 34 70 Z" fill={v.hairColor} />
          )}

          {/* Shoulders & tailored executive jacket */}
          <path d="M18 118 C22 88, 36 80, 60 80 C84 80, 98 88, 102 118 Z" fill={v.jacketColor} />
          {/* Crisp inner collar / kurta / shirt lapel */}
          <path d="M47 81 L60 99 L73 81 Z" fill="#f3efe6" />
          {/* Pocket accent / tie / stole */}
          <path d="M57 90 L63 90 L65 112 L55 112 Z" fill={v.tieOrAccent} opacity="0.9" />
          <path d="M43 82 L53 102 L46 105 L36 88 Z" fill="#000000" fillOpacity="0.16" />
          <path d="M77 82 L67 102 L74 105 L84 88 Z" fill="#000000" fillOpacity="0.16" />

          {/* Neck */}
          <rect x="52" y="68" width="16" height="16" rx="6" fill={v.skinTone} />
          <path d="M52 72 Q60 77 68 72 L68 76 Q60 81 52 76 Z" fill="#000000" fillOpacity="0.12" />

          {/* Ears */}
          <ellipse cx="40" cy="54" rx="3.4" ry="5.5" fill={v.skinTone} />
          <ellipse cx="80" cy="54" rx="3.4" ry="5.5" fill={v.skinTone} />

          {/* Head */}
          <rect x="41" y="31" width="38" height="43" rx="18" fill={v.skinTone} />

          {/* Hair front crown */}
          {v.hairStyle === "silver-crop" && (
            <path d="M40 46 C40 31, 49 26, 60 26 C71 26, 80 31, 80 46 C75 38, 67 35, 60 35 C52 35, 45 38, 40 46 Z" fill="#6b6761" />
          )}
          {v.hairStyle === "parted" && (
            <path d="M40 47 C40 31, 50 26, 61 26 C72 26, 80 32, 80 46 C73 39, 64 36, 54 37 C48 38, 43 41, 40 47 Z" fill={v.hairColor} />
          )}
          {v.hairStyle === "short-fade" && (
            <path d="M41 44 C41 31, 50 26, 60 26 C70 26, 79 31, 79 44 C74 37, 68 35, 60 35 C52 35, 46 37, 41 44 Z" fill={v.hairColor} />
          )}
          {v.hairStyle === "wavy" && (
            <path d="M39 48 C39 30, 49 25, 60 25 C72 25, 81 31, 81 47 C74 39, 66 36, 57 38 C50 39, 44 42, 39 48 Z" fill={v.hairColor} />
          )}
          {(v.hairStyle === "bun" || v.hairStyle === "bob" || v.hairStyle === "swept") && (
            <path d="M40 47 C41 31, 50 27, 60 27 C70 27, 79 31, 80 47 C73 39, 66 36, 58 37 C50 38, 45 41, 40 47 Z" fill={v.hairColor} />
          )}

          {/* Eyebrows */}
          <path d="M47 47 Q52 45 56 47" stroke="#231e1a" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <path d="M64 47 Q68 45 73 47" stroke="#231e1a" strokeWidth="1.8" strokeLinecap="round" fill="none" />

          {/* Eyes */}
          <circle cx="52" cy="52" r="2.1" fill="#1c1816" />
          <circle cx="68" cy="52" r="2.1" fill="#1c1816" />
          <circle cx="52.7" cy="51.3" r="0.6" fill="#ffffff" />
          <circle cx="68.7" cy="51.3" r="0.6" fill="#ffffff" />

          {/* Glasses */}
          {v.glasses === "round" && (
            <g stroke="#2a2521" strokeWidth="1.6" fill="none">
              <circle cx="52" cy="52.5" r="6.2" />
              <circle cx="68" cy="52.5" r="6.2" />
              <line x1="58.2" y1="52.5" x2="61.8" y2="52.5" />
            </g>
          )}
          {v.glasses === "rectangular" && (
            <g stroke="#2a2521" strokeWidth="1.6" fill="none">
              <rect x="45.5" y="48.5" width="12.5" height="8" rx="2" />
              <rect x="62" y="48.5" width="12.5" height="8" rx="2" />
              <line x1="58" y1="52" x2="62" y2="52" />
            </g>
          )}
          {v.glasses === "rimless" && (
            <g stroke="#b89552" strokeWidth="1.1" fill="rgba(255,255,255,0.06)">
              <rect x="46" y="49" width="12" height="7" rx="3" />
              <rect x="62" y="49" width="12" height="7" rx="3" />
              <line x1="58" y1="52" x2="62" y2="52" />
            </g>
          )}

          {/* Nose line */}
          <path d="M60 53 L59 59 Q60 60.5 62 59.5" stroke="#8c5a38" strokeWidth="1.3" strokeLinecap="round" fill="none" />

          {/* Facial hair variants */}
          {v.beard === "trimmed" && (
            <path d="M44 60 C44 71, 52 75, 60 75 C68 75, 76 71, 76 60 C72 67, 67 69, 60 69 C53 69, 48 67, 44 60 Z" fill={v.hairColor} fillOpacity="0.82" />
          )}
          {v.beard === "stubble" && (
            <path d="M45 62 C46 71, 53 74, 60 74 C67 74, 74 71, 75 62 C71 68, 66 70, 60 70 C54 70, 49 68, 45 62 Z" fill={v.hairColor} fillOpacity="0.34" />
          )}
          {v.beard === "mustache" && (
            <path d="M53 63.5 Q60 61 67 63.5 Q63 65 60 64.2 Q57 65 53 63.5 Z" fill={v.hairColor} />
          )}

          {/* Mouth — shifts subtly open when actively speaking */}
          {speaking ? (
            <ellipse cx="60" cy="65.2" rx="4.2" ry="2.4" fill="#5e2a23" />
          ) : (
            <path d="M55 64.8 Q60 67.3 65 64.8" stroke="#6e3a2b" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          )}
        </g>
      </svg>
    </div>
  );
}
