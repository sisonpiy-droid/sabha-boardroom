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

  return (
    <section aria-label="Sabha live boardroom stage" className="relative overflow-hidden rounded-3xl border border-black/10 bg-[#14172e] text-[#f4efe6] shadow-[0_30px_70px_-35px_rgba(0,0,0,0.8)]">
      {/* Header: phase, stepper, controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`h-2 w-2 shrink-0 rounded-full ${isStreaming || isPlaying ? "animate-pulse bg-[#ff7a59]" : hasVerdict ? "bg-[#4ad4a0]" : "bg-[#e6c989]"}`} />
          <span className="truncate text-xs font-medium text-[#e9e3d8]">{phaseLabel || "Council ready"}</span>
        </div>
        <div className="flex min-w-[180px] flex-1 flex-col gap-1.5 sm:max-w-xs" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length - 1} aria-valuenow={stepIndex} aria-label="Debate progress">
          <div className="flex gap-1">
            {STEPS.map((st, i) => <span key={st} className={`h-1 flex-1 rounded-full transition-colors ${i < stepIndex ? "bg-[#ffb347]" : i === stepIndex ? "animate-pulse bg-[#ff7a59]" : "bg-white/10"}`} />)}
          </div>
          <span className="text-[10.5px] uppercase tracking-[0.14em] text-white/50">{stepIndex + 1}/{STEPS.length} · {STEPS[stepIndex]}</span>
        </div>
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

      <div className="grid md:grid-cols-[264px_1fr]">
      {/* Panel rail */}
      <aside aria-label="The panel" className="flex gap-2 overflow-x-auto border-b border-white/[0.07] p-3 md:flex-col md:overflow-visible md:border-b-0 md:border-r">
        {ADVISOR_SEATS.map((seat) => {
          const inRoom = council.includes(seat.key);
          const speaking = activeSpeech?.seat === seat.key;
          const m = meta(seat.key);
          return (
            <button key={seat.key} type="button" onClick={() => onSelectSeat(seat.key)} title={`${seat.name}: ${seat.pillar}`}
              className={`flex min-w-[210px] items-center gap-3 rounded-2xl border p-2.5 text-left transition-all md:min-w-0 ${speaking ? "bg-white/[0.09]" : "border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.06]"} ${setup && !inRoom ? "opacity-40" : ""}`}
              style={speaking ? { borderColor: seat.accentColor, boxShadow: `0 0 0 1px ${seat.accentColor}55, 0 12px 30px -16px ${seat.accentColor}` } : undefined}>
              <SeatPortrait seat={seat} size={60} speaking={speaking} thinking={thinkingSeats.includes(seat.key)} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
                  <span className="truncate">{seat.name}</span>
                  {m.ruin === "likely" && <AlertTriangle className="h-3 w-3 shrink-0 text-[#ff6b57]" aria-label="Ruin risk likely" />}
                </span>
                <span className="block truncate text-[11px] text-white/45">{seat.pillar}</span>
                <span className="mt-1.5 flex items-center gap-1.5">
                  {speaking ? (
                    <span className="flex h-3.5 items-end gap-[2px]" aria-label="Speaking">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="eq-bar w-[3px] rounded-full" style={{ background: seat.accentColor, animationDelay: `${i * 0.12}s` }} />)}</span>
                  ) : typeof m.score === "number" ? (
                    <span className="font-mono-num rounded bg-white/10 px-1.5 py-[1px] text-[10px] text-white/80">{m.top} {m.score.toFixed(1)}</span>
                  ) : <span className="text-[10px] text-white/30">waiting</span>}
                  {m.vote && <span className={`rounded px-1.5 py-[1px] text-[9.5px] font-semibold uppercase ${m.vote === "Dissent" ? "bg-[#ff6b57]/20 text-[#ff8b7a]" : m.vote === "Endorse" ? "bg-[#4ad4a0]/20 text-[#6fe0b3]" : "bg-[#ffb347]/20 text-[#ffb347]"}`}>{m.vote === "Endorse with Amendment" ? "Amend" : m.vote}</span>}
                </span>
              </span>
            </button>
          );
        })}
      </aside>
      <div className="flex flex-col justify-center py-5">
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
      </div>
      </div>
    </section>
  );
}

/** Live scoreboard: weighted option scores from every card played so far. */
export function LiveTally({ setup, round1, round2, round3 }: Pick<BoardroomStageProps, "setup" | "round1" | "round2" | "round3">) {
  if (!setup) return null;
  const rows = setup.options.map((o) => {
    let sum = 0, w = 0;
    for (const k of setup.activeSeats) {
      const sc = (round3[k] ?? round2[k] ?? round1[k])?.optionScores?.[o.id];
      if (typeof sc === "number") { const wt = setup.weights[k]?.weight ?? 1; sum += sc * wt; w += wt; }
    }
    return { o, score: w ? sum / w : null };
  });
  const best = Math.max(...rows.map((r) => r.score ?? 0));
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">Live tally</p>
      <div className="mt-3 space-y-3">
        {rows.map(({ o, score }) => (
          <div key={o.id}>
            <div className="flex items-baseline justify-between gap-2 text-[12.5px] text-white/80">
              <span className="truncate"><strong className="mr-1.5 font-mono text-[#ffb347]">{o.id}</strong>{o.label}</span>
              <span className="font-mono-num text-white/60">{score === null ? "·" : score.toFixed(1)}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(score ?? 0) * 10}%`, background: score !== null && score === best ? "#ffb347" : "rgba(255,255,255,0.35)" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
