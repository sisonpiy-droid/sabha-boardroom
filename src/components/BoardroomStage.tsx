"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, FastForward, Pause, Play, RotateCcw, ShieldAlert, SkipForward } from "lucide-react";
import { ADVISOR_SEATS, SEAT_BY_KEY } from "@/lib/seats";
import type { CouncilSetup, CruxSynthesis, Round1Card, Round2Card, Round3Card, SeatKey } from "@/lib/types";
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
  /** Dwell time of this turn at 1x; the text types out over ~70% of it. */
  durationMs?: number;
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
  onNext?: () => void;
  onReplay: () => void;
}

/** Seats sit on an arc across the top of the table: ends low, middle high. */
function arcCoords(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const d = (2 * t - 1) ** 2;
    return { x: 8 + 84 * t, y: 16 + 46 * d };
  });
}
const COORDS = arcCoords(ADVISOR_SEATS.length);

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(max-width: 640px)");
    const f = () => setNarrow(q.matches);
    f();
    q.addEventListener("change", f);
    return () => q.removeEventListener("change", f);
  }, []);
  return narrow;
}

/** Reveals words one by one over `ms`, pausing when paused. Resets when `resetKey` changes. */
function useReveal(total: number, ms: number, paused: boolean, resetKey: string) {
  const [n, setN] = useState(0);
  useEffect(() => setN(0), [resetKey]);
  useEffect(() => {
    if (paused || n >= total) return;
    const t = setTimeout(() => setN((v) => v + 1), Math.max(22, ms / Math.max(1, total)));
    return () => clearTimeout(t);
  }, [n, paused, total, ms]);
  return n;
}

const STEPS = ["Framing", "Pitches", "Pressure points", "Cross-fire", "Ballot", "Ruling"] as const;

export function BoardroomStage(props: BoardroomStageProps) {
  const {
    setup, phaseLabel, currentRound, activeSpeech, thinkingSeats, round1, round2, round3, cruxes, showCruxOverlay,
    isStreaming, isPlaying, isPaused, speed, queueRemaining, hasVerdict,
    onSelectSeat, onSpeedChange, onTogglePause, onSkipToEnd, onNext, onReplay,
  } = props;
  const narrow = useNarrow();
  const council: SeatKey[] = [...(setup?.activeSeats ?? []), "contrarian"];
  const speaker = activeSpeech ? SEAT_BY_KEY[activeSpeech.seat] : null;

  const hWords = useMemo(() => (activeSpeech?.headline ?? "").split(/\s+/).filter(Boolean), [activeSpeech]);
  const bWords = useMemo(() => (activeSpeech?.body ?? "").split(/\s+/).filter(Boolean), [activeSpeech]);
  const turnMs = (activeSpeech?.durationMs ?? 5000) / speed;
  const shown = useReveal(hWords.length + bWords.length, turnMs * 0.72, isPaused, `${activeSpeech?.round}-${activeSpeech?.seat}-${activeSpeech?.headline.length}`);
  const headShown = hWords.slice(0, shown).join(" ");
  const bodyShown = bWords.slice(0, Math.max(0, shown - hWords.length)).join(" ");
  const typing = shown < hWords.length + bWords.length;

  const stepIndex = hasVerdict ? 5 : showCruxOverlay ? 2 : ([0, 1, 3, 4] as const)[currentRound];

  const meta = (key: SeatKey) => {
    const r3 = round3[key], r2 = round2[key], r1 = round1[key];
    const top = r2?.recommendedOptionId ?? r1?.recommendedOptionId;
    const score = top ? (r3?.optionScores[top] ?? r2?.optionScores[top] ?? r1?.optionScores[top]) : undefined;
    return { top, score, vote: r3?.vote, ruin: r3?.ruinRisk ?? r2?.ruinRisk ?? r1?.ruinRisk ?? "none", weight: setup?.weights[key]?.weight };
  };

  const arc = (from: SeatKey, to: SeatKey, kind: "disagree" | "concede") => {
    const fi = ADVISOR_SEATS.findIndex((s) => s.key === from), ti = ADVISOR_SEATS.findIndex((s) => s.key === to);
    if (fi < 0 || ti < 0 || fi === ti) return null;
    const a = COORDS[fi], b = COORDS[ti];
    const x1 = a.x * 10, y1 = a.y * 3.4, x2 = b.x * 10, y2 = b.y * 3.4;
    const color = kind === "disagree" ? "#ff6b57" : "#4ad4a0";
    return (
      <g key={`${kind}-${from}-${to}`}>
        <path d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.max(y1, y2) + 90} ${x2} ${y2}`} fill="none" stroke={color} strokeWidth={kind === "disagree" ? 2.5 : 1.8} strokeOpacity={0.9} className={kind === "disagree" ? "animate-arc-flow" : ""} />
        <circle cx={x2} cy={y2} r={5} fill={color} />
      </g>
    );
  };

  return (
    <section aria-label="Sabha live boardroom stage" className="relative overflow-hidden rounded-3xl border border-black/10 bg-[#14172e] text-[#f4efe6] shadow-[0_30px_70px_-35px_rgba(0,0,0,0.8)]">
      {/* Header: phase, stepper, controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`h-2 w-2 shrink-0 rounded-full ${isStreaming || isPlaying ? "animate-pulse bg-[#ff7a59]" : hasVerdict ? "bg-[#4ad4a0]" : "bg-[#e6c989]"}`} />
          <span className="truncate text-xs font-medium text-[#e9e3d8]">{phaseLabel || "Council ready"}</span>
        </div>
        <ol className="flex items-center gap-1 text-[11px] font-medium" aria-label="Debate progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-1">
              <span className={`rounded-full px-2.5 py-1 transition-colors ${i === stepIndex ? "bg-[#ff7a59] text-[#1b0e08]" : i < stepIndex ? "bg-white/10 text-white/80" : "bg-white/[0.04] text-white/35"}`}>{s}</span>
              {i < STEPS.length - 1 && <span className={`h-px w-3 ${i < stepIndex ? "bg-white/40" : "bg-white/10"}`} />}
            </li>
          ))}
        </ol>
        <div className="flex items-center gap-1.5">
          {isPlaying ? (
            <>
              <span className="hidden text-[10px] text-white/30 lg:inline">Space pause · → next · End verdict</span>
              <div className="inline-flex overflow-hidden rounded-lg border border-white/10 bg-black/30">
                {([1, 1.6, 2.5] as const).map((sp) => (
                  <button key={sp} type="button" onClick={() => onSpeedChange(sp)} className={`px-2 py-1 font-mono text-[11px] ${speed === sp ? "bg-white text-black" : "text-white/55 hover:text-white"}`}>{sp}x</button>
                ))}
              </div>
              <button type="button" onClick={onTogglePause} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] hover:bg-white/10">
                {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}{isPaused ? "Resume" : "Pause"}
              </button>
              {onNext && (
                <button type="button" onClick={onNext} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] hover:bg-white/10" aria-label="Next speaker">
                  <SkipForward className="h-3 w-3" />Next
                </button>
              )}
              <button type="button" onClick={onSkipToEnd} className="inline-flex items-center gap-1 rounded-lg bg-[#ff7a59] px-2.5 py-1 text-[11px] font-semibold text-[#1b0e08] hover:bg-[#ff8d70]">
                <FastForward className="h-3 w-3" />Verdict
              </button>
            </>
          ) : hasVerdict ? (
            <button type="button" onClick={onReplay} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] hover:bg-white/10">
              <RotateCcw className="h-3 w-3" />Replay
            </button>
          ) : null}
        </div>
      </div>

      {/* Table arc */}
      <div className="relative h-[290px] sm:h-[400px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{ background: `radial-gradient(420px 220px at ${activeSpeech ? COORDS[Math.max(0, ADVISOR_SEATS.findIndex((s) => s.key === activeSpeech.seat))].x : 50}% 40%, ${(speaker?.accentColor ?? "#e6c989")}30, transparent 70%)` }} />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[34%] h-[78%] w-[92%] -translate-x-1/2 rounded-[50%] border border-white/[0.07]"
          style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(255,255,255,0.05), rgba(255,255,255,0.01) 60%, transparent)" }}>
          <div className="absolute inset-6 rounded-[50%] border border-[#e6c989]/15" />
        </div>
        <svg viewBox="0 0 1000 340" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full">
          {activeSpeech?.disagreeWith && arc(activeSpeech.seat, activeSpeech.disagreeWith, "disagree")}
          {activeSpeech?.concedeTo && arc(activeSpeech.seat, activeSpeech.concedeTo, "concede")}
        </svg>
        {ADVISOR_SEATS.map((seat, i) => {
          const pos = COORDS[i];
          const inRoom = council.includes(seat.key);
          const speaking = activeSpeech?.seat === seat.key;
          const m = meta(seat.key);
          return (
            <button key={seat.key} type="button" onClick={() => onSelectSeat(seat.key)} title={`${seat.name}: ${seat.pillar}`}
              className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center focus:outline-none"
              style={{ left: `${pos.x}%`, top: `${pos.y}%`, zIndex: speaking ? 40 : 20 }}>
              <SeatPortrait seat={seat} size={narrow ? 56 : 124} speaking={speaking} thinking={thinkingSeats.includes(seat.key)} dimmed={setup ? !inRoom : false} selected={activeSpeech?.disagreeWith === seat.key} />
              <span className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:text-[11px] ${speaking ? "bg-white text-black" : "bg-black/50 text-white/85"}`}>
                {seat.shortName}
                {m.ruin === "likely" && <AlertTriangle className="ml-1 inline h-3 w-3 text-[#ff6b57]" aria-label="Ruin risk likely" />}
              </span>
              {!narrow && typeof m.score === "number" && (
                <span className="mt-0.5 font-mono-num text-[10px] text-white/55">
                  {m.top}:{m.score.toFixed(1)}
                  {m.vote && <span className={m.vote === "Dissent" ? " text-[#ff8b7a]" : m.vote === "Endorse" ? " text-[#6fe0b3]" : " text-[#e6c989]"}> · {m.vote === "Endorse with Amendment" ? "Amend" : m.vote}</span>}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Now speaking */}
      <div className="px-4 pb-5 sm:px-6" aria-live="polite">
        {showCruxOverlay && cruxes ? (
          <div className="rise-in rounded-2xl border border-[#e6c989]/25 bg-black/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e6c989]">The Chair maps the fault lines</span>
              {cruxes.unanimousTriggered && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ff7a59]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#ffae96]"><ShieldAlert className="h-3 w-3" />Too much agreement: devil's advocate forced</span>
              )}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-white/85">{cruxes.note}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {cruxes.cruxes.slice(0, 2).map((c) => (
                <div key={c.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[#ff9e80]">{c.dimension}</div>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">{c.question}</p>
                </div>
              ))}
            </div>
          </div>
        ) : activeSpeech && speaker ? (
          <div key={`${activeSpeech.round}-${activeSpeech.seat}`} className="rise-in relative overflow-hidden rounded-2xl border bg-black/40 p-5 sm:p-6" style={{ borderColor: `${speaker.accentColor}66` }}>
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl" style={{ background: `${speaker.accentColor}33` }} />
            <div className="relative flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: speaker.accentColor, boxShadow: `0 0 12px ${speaker.accentColor}` }} />
                <span className="text-sm font-semibold">{speaker.name}</span>
                <span className="text-xs text-white/50">{speaker.pillar}</span>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/80">{activeSpeech.tag}</span>
            </div>
            <p className={`font-editorial relative mt-3 min-h-[2.6em] text-2xl leading-tight text-white sm:text-[1.85rem] ${typing && shown <= hWords.length ? "caret" : ""}`}>{headShown}</p>
            <p className={`relative mt-3 min-h-[3.2em] text-[15px] leading-relaxed text-white/80 ${typing && shown > hWords.length ? "caret" : ""}`}>{bodyShown}</p>
            {activeSpeech.subline && (
              <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11.5px] text-white/55">
                <span>{activeSpeech.subline}</span>
                <button type="button" onClick={() => onSelectSeat(activeSpeech.seat)} className="font-medium text-[#ffae96] underline-offset-2 hover:underline">Full card and consult</button>
              </div>
            )}
            <div className="relative mt-3 h-[3px] overflow-hidden rounded-full bg-white/10">
              <div key={`${activeSpeech.round}-${activeSpeech.seat}-${speed}`} className="turn-fill h-full rounded-full" style={{ background: speaker.accentColor, ["--turn-ms" as string]: `${turnMs}ms`, animationPlayState: isPaused ? "paused" : "running" }} />
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-black/30 px-5 py-6 text-center">
            <p className="font-editorial text-xl text-white/90">
              {hasVerdict ? "The room has spoken. Open the resolution below, or tap any seat to question them." : "The council is taking its seats…"}
            </p>
            {isPlaying && <p className="mt-1 text-xs text-white/45">{queueRemaining} turns to go</p>}
          </div>
        )}
      </div>
    </section>
  );
}
