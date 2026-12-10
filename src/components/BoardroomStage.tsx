"use client";

import React from "react";
import { FastForward, Pause, Play, RotateCcw, AlertTriangle, ShieldAlert } from "lucide-react";
import { ADVISOR_SEATS, SEAT_BY_KEY } from "@/lib/seats";
import type {
  CouncilSetup,
  CruxSynthesis,
  Round1Card,
  Round2Card,
  Round3Card,
  SeatKey,
} from "@/lib/types";
import { SeatPortrait } from "./SeatPortrait";

export interface ActiveSpeechItem {
  round: 1 | 2 | 3;
  seat: SeatKey;
  headline: string;
  body: string;
  tag: string;
  subline?: string;
  disagreeWith?: SeatKey | null;
  concedeTo?: SeatKey | null;
}

interface BoardroomStageProps {
  setup: CouncilSetup | null;
  phaseLabel: string;
  currentRound: 0 | 1 | 2 | 3;
  activeSpeech: ActiveSpeechItem | null;
  thinkingSeats: SeatKey[];
  round1: Partial<Record<SeatKey, Round1Card>>;
  round2: Partial<Record<SeatKey, Round2Card>>;
  round3: Partial<Record<SeatKey, Round3Card>>;
  cruxes: CruxSynthesis | null;
  showCruxOverlay: boolean;
  isStreaming: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  speed: 1 | 1.6 | 2.5;
  queueRemaining: number;
  hasVerdict: boolean;
  onSelectSeat: (seat: SeatKey) => void;
  onSpeedChange: (speed: 1 | 1.6 | 2.5) => void;
  onTogglePause: () => void;
  onSkipToEnd: () => void;
  onReplay: () => void;
  children?: React.ReactNode;
}

// Percentage coordinates along the far rim of an elliptical boardroom table (x%, y%)
function seatCoords(n: number): Array<{ x: number; y: number; scale: number }> {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const d = (2 * t - 1) ** 2;
    return { x: 9 + 82 * t, y: 13.5 + 28.5 * d, scale: Math.min(0.98, 0.86 + 0.12 * d - Math.max(0, n - 7) * 0.02) };
  });
}

const DESKTOP_SEAT_COORDS = seatCoords(ADVISOR_SEATS.length);

export function BoardroomStage({
  setup,
  phaseLabel,
  currentRound,
  activeSpeech,
  thinkingSeats,
  round1,
  round2,
  round3,
  cruxes,
  showCruxOverlay,
  isStreaming,
  isPlaying,
  isPaused,
  speed,
  queueRemaining,
  hasVerdict,
  onSelectSeat,
  onSpeedChange,
  onTogglePause,
  onSkipToEnd,
  onReplay,
  children,
}: BoardroomStageProps) {
  const activeSeatKeys: SeatKey[] = [...(setup?.activeSeats ?? ADVISOR_SEATS.map((s) => s.key)), "contrarian"];
  const speakingIdx = activeSpeech ? ADVISOR_SEATS.findIndex((s) => s.key === activeSpeech.seat) : -1;
  const spotCoord = speakingIdx >= 0 ? DESKTOP_SEAT_COORDS[speakingIdx] : { x: 50, y: 38 };

  const getSeatLatestMeta = (key: SeatKey) => {
    const r3 = round3[key];
    const r2 = round2[key];
    const r1 = round1[key];
    const weight = setup?.weights[key]?.weight;
    const ruin = r3?.ruinRisk ?? r2?.ruinRisk ?? r1?.ruinRisk ?? "none";
    const vote = r3?.vote;
    const stance = r2?.stance ?? r1?.stance;
    const topOptId = r2?.recommendedOptionId ?? r1?.recommendedOptionId;
    const topScore =
      topOptId && (r3?.optionScores[topOptId] ?? r2?.optionScores[topOptId] ?? r1?.optionScores[topOptId]);
    const delta = r2?.scoreDelta;
    return { weight, ruin, vote, stance, topOptId, topScore, delta, hasSpoken: Boolean(r1 || r2 || r3) };
  };

  // Compute curved SVG disagreement/concession arcs between seats on desktop stage (viewBox 1000x560)
  const renderArc = (fromKey: SeatKey, toKey: SeatKey, kind: "disagree" | "concede") => {
    const fi = ADVISOR_SEATS.findIndex((s) => s.key === fromKey);
    const ti = ADVISOR_SEATS.findIndex((s) => s.key === toKey);
    if (fi < 0 || ti < 0 || fi === ti) return null;
    const a = DESKTOP_SEAT_COORDS[fi];
    const b = DESKTOP_SEAT_COORDS[ti];
    const x1 = a.x * 10;
    const y1 = a.y * 5.6;
    const x2 = b.x * 10;
    const y2 = b.y * 5.6;
    const mx = (x1 + x2) / 2;
    const my = Math.min(y1, y2) + 88;
    const stroke = kind === "disagree" ? "#e05a47" : "#3da67d";
    return (
      <g key={`${kind}-${fromKey}-${toKey}`}>
        <path
          d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
          fill="none"
          stroke={stroke}
          strokeWidth={kind === "disagree" ? 2.5 : 1.75}
          strokeOpacity={kind === "disagree" ? 0.92 : 0.65}
          className={kind === "disagree" ? "animate-arc-flow" : ""}
        />
        <circle cx={x2} cy={y2} r={kind === "disagree" ? 4.5 : 3.5} fill={stroke} />
      </g>
    );
  };

  const speakingAdvisor = activeSpeech ? SEAT_BY_KEY[activeSpeech.seat] : null;

  return (
    <section
      aria-label="Sabha live boardroom stage"
      className="relative overflow-hidden rounded-2xl border border-[#2d2823] bg-[#171513] text-[#f6f3ec] shadow-[0_18px_50px_-24px_rgba(25,23,20,0.65)]"
    >
      {/* Top thin chamber telemetry bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2b2621] bg-[#1c1916] px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isStreaming || isPlaying ? "bg-[#c25934] animate-pulse" : hasVerdict ? "bg-[#3da67d]" : "bg-[#b89552]"
            }`}
          />
          <span className="truncate text-xs font-medium tracking-wide text-[#e8e3d9]">
            {phaseLabel || "Boardroom ready — submit a decision to convene the council"}
          </span>
        </div>

        {/* Round stepper pills */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium">
          {[
            { id: 1, label: "R1 Openings" },
            { id: 2, label: "R2 Debate" },
            { id: 3, label: "R3 Vote" },
          ].map((step) => {
            const active = currentRound === step.id;
            const done = currentRound > step.id || hasVerdict;
            return (
              <span
                key={step.id}
                className={`rounded-full px-2.5 py-0.5 transition-colors ${
                  active
                    ? "bg-[#c25934] text-white"
                    : done
                      ? "bg-[#2c2722] text-[#d6cebf]"
                      : "bg-[#211e1a] text-[#7c756b]"
                }`}
              >
                {step.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* DESKTOP PERSPECTIVE BOARDROOM STAGE */}
      <div className="relative hidden md:block" style={{ minHeight: setup ? 590 : 570 }}>
        {/* Architectural wall ambiance + dynamic radial speaker spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(460px 320px at ${spotCoord.x}% ${spotCoord.y}%, rgba(194, 89, 52, ${
              activeSpeech ? 0.22 : 0.08
            }), transparent 72%), radial-gradient(760px 420px at 50% 0%, rgba(184, 149, 82, 0.08), transparent 70%)`,
          }}
        />

        {/* Perspective Walnut Elliptical Boardroom Table */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-[50%] border border-[#4c3f31] shadow-[inset_0_2px_28px_rgba(0,0,0,0.65),0_20px_50px_rgba(0,0,0,0.5)]"
          style={{
            top: "33%",
            width: "88%",
            height: "62%",
            background:
              "radial-gradient(ellipse at 50% 35%, #2f2720 0%, #231d17 55%, #1a1612 100%)",
          }}
        >
          {/* Inner brass inlay ring */}
          <div
            className="absolute inset-5 rounded-[50%] border border-[#b89552]/20"
          />
          {/* Subtle etched geometric Sabha emblem on table surface */}
          <svg
            viewBox="0 0 100 100"
            className="absolute left-1/2 top-[22%] h-14 w-14 -translate-x-1/2 opacity-[0.12]"
          >
            <circle cx="50" cy="50" r="42" fill="none" stroke="#b89552" strokeWidth="1.5" />
            <polygon points="50,12 82,50 50,88 18,50" fill="none" stroke="#b89552" strokeWidth="1.2" />
            <circle cx="50" cy="50" r="9" fill="none" stroke="#b89552" strokeWidth="1.5" />
          </svg>
        </div>

        {/* SVG Tension / Disagreement / Concession Arcs Overlay */}
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        >
          {activeSpeech?.disagreeWith && renderArc(activeSpeech.seat, activeSpeech.disagreeWith, "disagree")}
          {activeSpeech?.concedeTo && renderArc(activeSpeech.seat, activeSpeech.concedeTo, "concede")}
        </svg>

        {/* 7 Positioned Advisor Seats Around the Table Rim */}
        {ADVISOR_SEATS.map((seat, idx) => {
          const pos = DESKTOP_SEAT_COORDS[idx];
          const isInCouncil = activeSeatKeys.includes(seat.key);
          const isSpeaking = activeSpeech?.seat === seat.key;
          const isTargeted = activeSpeech?.disagreeWith === seat.key;
          const isThinking = thinkingSeats.includes(seat.key);
          const meta = getSeatLatestMeta(seat.key);

          return (
            <div
              key={seat.key}
              className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                zIndex: isSpeaking ? 35 : 20 + Math.abs(3 - idx),
              }}
            >
              <button
                type="button"
                onClick={() => onSelectSeat(seat.key)}
                className="group flex flex-col items-center focus:outline-none"
                title={`Inspect ${seat.name} (${seat.pillar})`}
              >
                <SeatPortrait
                  seat={seat}
                  size={Math.round(78 * pos.scale)}
                  speaking={isSpeaking}
                  thinking={isThinking}
                  dimmed={setup ? !isInCouncil : false}
                  selected={isTargeted}
                />

                {/* Brass-rimmed Nameplate */}
                <div
                  className={`mt-1.5 w-[114px] rounded-lg border px-2 py-1 text-center transition-all ${
                    isSpeaking
                      ? "border-[#c25934] bg-[#261f1a] shadow-lg"
                      : isTargeted
                        ? "border-[#e05a47]/80 bg-[#2a1d1a]"
                        : "border-[#352f29] bg-[#1c1916]/95 group-hover:border-[#63594d]"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span className="truncate text-[11px] font-semibold text-[#f3efe6]">{seat.shortName}</span>
                    {meta.ruin === "likely" && (
                      <AlertTriangle className="h-3 w-3 shrink-0 text-[#e05a47]" aria-label="Ruin risk likely" />
                    )}
                  </div>
                  <div className="truncate text-[9.5px] text-[#9e968a]">{seat.pillar}</div>

                  {/* Weight pips + live score badge */}
                  {setup && isInCouncil && (
                    <div className="mt-1 flex items-center justify-center gap-1.5">
                      <span className="inline-flex gap-[2px]" title={`Weight ${meta.weight ?? 1}/3`}>
                        {[1, 2, 3].map((n) => (
                          <span
                            key={n}
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: n <= (meta.weight ?? 1) ? seat.accentColor : "#3a342e",
                            }}
                          />
                        ))}
                      </span>
                      {typeof meta.topScore === "number" && (
                        <span className="font-mono-num rounded bg-[#2b2621] px-1 py-[1px] text-[9.5px] font-medium text-[#e6dfd3]">
                          {meta.topOptId}:{meta.topScore.toFixed(1)}
                        </span>
                      )}
                      {meta.vote && (
                        <span
                          className={`rounded px-1 py-[1px] text-[8.5px] font-semibold uppercase ${
                            meta.vote === "Endorse"
                              ? "bg-[#267358]/30 text-[#7dd3ae]"
                              : meta.vote === "Dissent"
                                ? "bg-[#b83b2e]/30 text-[#f59c90]"
                                : "bg-[#b89552]/25 text-[#e6c989]"
                          }`}
                        >
                          {meta.vote === "Endorse with Amendment" ? "Amend" : meta.vote}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </button>
            </div>
          );
        })}

        {/* Center Stage Focus Area: Composer (when idle) OR Live Speech / Crux Telemetry (during council) */}
        <div
          className="relative z-30 mx-auto flex flex-col items-center justify-end px-6 pb-7"
          style={{ paddingTop: setup ? 295 : 265 }}
        >
          {children ? (
            <div className="w-full max-w-xl">{children}</div>
          ) : showCruxOverlay && cruxes ? (
            <div className="animate-settle w-full max-w-xl rounded-xl border border-[#4a3e31] bg-[#1e1b17]/95 p-4 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b89552]">
                  Chair Fault-Line Synthesis
                </span>
                {cruxes.unanimousTriggered && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#c25934]/60 bg-[#c25934]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#f1a084]">
                    <ShieldAlert className="h-3 w-3" /> Anti-Groupthink Challenge Active
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#ece7dd]">{cruxes.note}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {cruxes.cruxes.slice(0, 2).map((c) => (
                  <div key={c.id} className="rounded-lg border border-[#342e28] bg-[#171513] p-2.5">
                    <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[#c25934]">
                      {c.dimension}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#d7d0c4]">{c.question}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : activeSpeech && speakingAdvisor ? (
            <div
              key={`${activeSpeech.round}-${activeSpeech.seat}`}
              className="animate-settle w-full max-w-xl rounded-xl border bg-[#1d1a17]/95 p-4 shadow-2xl"
              style={{ borderColor: `${speakingAdvisor.accentColor}88` }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: speakingAdvisor.accentColor }}
                  />
                  <span className="text-sm font-semibold text-[#f6f3ec]">{speakingAdvisor.name}</span>
                  <span className="text-xs text-[#a59d90]">· {speakingAdvisor.pillar}</span>
                </div>
                <span className="rounded-full border border-[#3a342e] bg-[#25211d] px-2.5 py-0.5 text-[11px] font-medium text-[#e0d8ca]">
                  {activeSpeech.tag}
                </span>
              </div>
              <p className="font-editorial mt-2 text-lg leading-snug text-[#faf8f3]">{activeSpeech.headline}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#cfc8bb]">{activeSpeech.body}</p>
              {activeSpeech.subline && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#2f2a24] pt-2 text-[11px] text-[#a59d90]">
                  <span>{activeSpeech.subline}</span>
                  <button
                    type="button"
                    onClick={() => onSelectSeat(activeSpeech.seat)}
                    className="font-medium text-[#e39375] underline-offset-2 hover:underline"
                  >
                    Inspect full card &amp; consult
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full max-w-xl rounded-xl border border-[#322c26] bg-[#1d1a17]/90 px-5 py-4 text-center">
              <p className="font-editorial text-lg text-[#f6f3ec]">
                {hasVerdict
                  ? "Deliberation complete. Review the executive resolution below or click any advisor seat to interrogate their card."
                  : "Convening the council seats around the table..."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* MOBILE STAGE LAYOUT (< 768px — zero overlap, zero horizontal overflow at 390px) */}
      <div className="block p-4 md:hidden">
        <div className="flex gap-2.5 overflow-x-auto pb-2">
          {ADVISOR_SEATS.map((seat) => {
            const isInCouncil = activeSeatKeys.includes(seat.key);
            const isSpeaking = activeSpeech?.seat === seat.key;
            const meta = getSeatLatestMeta(seat.key);
            return (
              <button
                key={seat.key}
                type="button"
                onClick={() => onSelectSeat(seat.key)}
                className={`flex w-[86px] shrink-0 flex-col items-center rounded-xl border p-2 text-center transition-colors ${
                  isSpeaking
                    ? "border-[#c25934] bg-[#261f1a]"
                    : "border-[#2e2924] bg-[#1c1916]"
                }`}
              >
                <SeatPortrait
                  seat={seat}
                  size={52}
                  speaking={isSpeaking}
                  thinking={thinkingSeats.includes(seat.key)}
                  dimmed={setup ? !isInCouncil : false}
                />
                <span className="mt-1.5 w-full truncate text-[11px] font-semibold text-[#f3efe6]">
                  {seat.shortName}
                </span>
                {typeof meta.topScore === "number" ? (
                  <span className="font-mono-num text-[10px] text-[#c7bfb2]">
                    {meta.topOptId}:{meta.topScore.toFixed(1)}
                  </span>
                ) : (
                  <span className="w-full truncate text-[9.5px] text-[#8f877b]">{seat.pillar.split(" ")[0]}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          {children ? (
            children
          ) : activeSpeech && speakingAdvisor ? (
            <div className="rounded-xl border border-[#3a342e] bg-[#1e1b17] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#f6f3ec]">{speakingAdvisor.name}</span>
                <span className="rounded-full bg-[#2a2520] px-2 py-0.5 text-[10px] text-[#d6cebf]">
                  {activeSpeech.tag}
                </span>
              </div>
              <p className="font-editorial mt-1.5 text-base leading-snug text-[#faf8f3]">{activeSpeech.headline}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#cfc8bb]">{activeSpeech.body}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#2f2a24] bg-[#1c1916] p-3.5 text-center text-xs text-[#cfc8bb]">
              {hasVerdict
                ? "Verdict issued below. Tap any advisor above to open their full dossier."
                : "Council initializing..."}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Playback & Debate Telemetry Bar (shown whenever a session is running or complete) */}
      {(isPlaying || hasVerdict) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2b2621] bg-[#1c1916] px-4 py-2 text-xs text-[#b7afa2] sm:px-5">
          <div className="flex items-center gap-3">
            {isPlaying ? (
              <span className="font-mono-num text-[11px] text-[#e0d8ca]">
                Live playback · {queueRemaining} turn{queueRemaining === 1 ? "" : "s"} queued
              </span>
            ) : (
              <span className="text-[11px] text-[#a59d90]">
                Click any seat around the table to read their cards or ask a follow-up.
              </span>
            )}
            {activeSpeech?.disagreeWith && (
              <span className="hidden items-center gap-1.5 text-[11px] text-[#e07b6c] sm:inline-flex">
                <span className="h-0.5 w-3 bg-[#e05a47]" /> Rebutting {SEAT_BY_KEY[activeSpeech.disagreeWith].shortName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isPlaying && (
              <>
                <div className="inline-flex overflow-hidden rounded-lg border border-[#342e28] bg-[#171513]">
                  {([1, 1.6, 2.5] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onSpeedChange(sp)}
                      className={`px-2 py-1 font-mono text-[11px] transition-colors ${
                        speed === sp ? "bg-[#c25934] text-white" : "text-[#a59d90] hover:text-white"
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#342e28] bg-[#24201c] px-2.5 py-1 text-[11px] text-[#ece7dd] hover:border-[#574f45]"
                >
                  {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  {isPaused ? "Resume" : "Pause"}
                </button>
                <button
                  type="button"
                  onClick={onSkipToEnd}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#c25934]/50 bg-[#c25934]/15 px-2.5 py-1 text-[11px] font-medium text-[#f4aa8e] hover:bg-[#c25934]/25"
                >
                  <FastForward className="h-3 w-3" /> Skip to Verdict
                </button>
              </>
            )}
            {!isPlaying && hasVerdict && (
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3a342e] bg-[#24201c] px-2.5 py-1 text-[11px] font-medium text-[#ece7dd] hover:border-[#62584d]"
              >
                <RotateCcw className="h-3 w-3" /> Replay Debate
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
