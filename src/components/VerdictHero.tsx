"use client";

import React, { useState } from "react";
import { Check, Copy, Download, RotateCcw, Swords, TriangleAlert } from "lucide-react";
import { SEAT_BY_KEY } from "@/lib/seats";
import type { SeatKey, VerdictBand, VerdictPayload } from "@/lib/types";
import { SeatPortrait } from "./SeatPortrait";

const BAND: Record<VerdictBand, { color: string; label: string }> = {
  GO: { color: "#4ad4a0", label: "GO" },
  "GO WITH CONDITIONS": { color: "#f2c14e", label: "GO, WITH CONDITIONS" },
  RESHAPE: { color: "#ff9a5c", label: "RESHAPE" },
  WAIT: { color: "#9aa4b2", label: "WAIT" },
  "DO NOT PROCEED": { color: "#ff6b57", label: "DO NOT PROCEED" },
};

const label = "text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45";

interface Props {
  verdict: VerdictPayload;
  onDownloadPdf: () => void;
  onNewDecision: () => void;
  onInspectSeat?: (k: SeatKey) => void;
}

export function VerdictHero({ verdict: v, onDownloadPdf, onNewDecision, onInspectSeat }: Props) {
  const b = BAND[v.band];
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const text = `Sabha verdict: ${b.label}. Option ${v.recommendedOptionId}: ${v.recommendedOptionLabel}.\n${v.call}\nStrongest objection: ${v.contrarian?.strongestObjection ?? "n/a"}\n(AI simulation, not financial advice.)`;
    navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); });
  };
  const sorted = [...v.optionScores].sort((a, z) => a.optionId.localeCompare(z.optionId));
  const why = v.carryingArguments.slice(0, 3);
  const steps = v.nextSteps.slice(0, 4);
  const watch = v.minorityDissent;
  const watchSeat = watch ? SEAT_BY_KEY[watch.seat] : null;
  const co = SEAT_BY_KEY.contrarian;

  return (
    <section aria-label="Verdict" className="rise-in relative overflow-hidden rounded-3xl border border-white/10 bg-[#14172e] p-6 text-[#f4efe6] shadow-[0_30px_70px_-35px_rgba(0,0,0,0.8)] sm:p-9">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-28 h-80 w-80 rounded-full blur-3xl" style={{ background: `${b.color}22` }} />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <p className={label}>Boardroom ruling</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onDownloadPdf} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black hover:bg-[#f1b390]"><Download className="h-3.5 w-3.5" />PDF</button>
          <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-white/85 hover:bg-white/10">{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? "Copied" : "Copy"}</button>
          <button type="button" onClick={onNewDecision} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-white/85 hover:bg-white/10"><RotateCcw className="h-3.5 w-3.5" />New</button>
        </div>
      </div>

      <div className="relative mt-6 grid items-end gap-6 lg:grid-cols-[1fr_auto]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold tracking-[0.08em]" style={{ borderColor: `${b.color}66`, background: `${b.color}14`, color: b.color }}>
            <span className="h-2 w-2 rounded-full" style={{ background: b.color }} />{b.label}
          </span>
          <h2 className="font-editorial mt-4 max-w-3xl text-3xl leading-tight text-white sm:text-[2.7rem]">Back option {v.recommendedOptionId}: {v.recommendedOptionLabel}</h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/60">{v.call}</p>
        </div>
        <div className="flex items-baseline gap-2 lg:flex-col lg:items-end lg:gap-0">
          <span className="font-editorial text-6xl leading-none text-white">{(sorted.find((o) => o.optionId === v.recommendedOptionId)?.score ?? 0).toFixed(1)}</span>
          <span className="text-xs text-white/45">out of 10 · confidence {v.councilConfidence.toFixed(0)}/10</span>
        </div>
      </div>

      <div className="relative mt-8 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className={label}>How the options ranked</p>
          <div className="mt-4 space-y-4">
            {sorted.map((o) => {
              const win = o.optionId === v.recommendedOptionId;
              return (
                <div key={o.optionId}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px] text-white/80">
                    <span className="truncate"><strong className="mr-1.5 font-mono" style={{ color: win ? b.color : "rgba(255,255,255,0.5)" }}>{o.optionId}</strong>{o.label}</span>
                    <span className="font-mono-num text-white/60">{o.score.toFixed(1)}</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${o.score * 10}%`, background: win ? b.color : "rgba(255,255,255,0.3)" }} /></div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-white/40">{v.votes.endorse} endorse · {v.votes.amend} amend · {v.votes.dissent} dissent{v.overrides.length > 0 ? ` · ${v.overrides.length} guardrail override${v.overrides.length > 1 ? "s" : ""}` : ""}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <p className={label}>Reasons it won</p>
          <ul className="mt-4 space-y-4">
            {why.map((w, i) => (
              <li key={i} className="flex gap-3">
                <button type="button" onClick={() => onInspectSeat?.(w.seat)} aria-label={SEAT_BY_KEY[w.seat].name} className="shrink-0"><SeatPortrait seat={SEAT_BY_KEY[w.seat]} size={34} /></button>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold" style={{ color: SEAT_BY_KEY[w.seat].accentColor }}>{SEAT_BY_KEY[w.seat].shortName}</div>
                  <p className="text-[13px] leading-relaxed text-white/75">{w.point}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          {watch && watchSeat && (
            <div className="rounded-2xl border border-[#ffb347]/30 bg-[#ffb347]/[0.06] p-5">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ffb347]"><TriangleAlert className="h-3.5 w-3.5" />Red flag</p>
              <div className="mt-3 flex gap-3">
                <SeatPortrait seat={watchSeat} size={34} />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold" style={{ color: watchSeat.accentColor }}>{watchSeat.shortName}</div>
                  <p className="text-[13px] leading-relaxed text-white/80">{watch.quote}</p>
                  <p className="mt-1 text-xs text-white/45">Changes if: {watch.whatWouldHaveToBeTrue}</p>
                </div>
              </div>
            </div>
          )}
          {v.contrarian && (
            <div className="rounded-2xl border p-5" style={{ borderColor: `${co.accentColor}55`, background: `${co.accentColor}0d` }}>
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: co.accentColor }}><Swords className="h-3.5 w-3.5" />Contrarian&apos;s last word</p>
              <p className="mt-2 text-[13px] leading-relaxed text-white/80">{v.contrarian.strongestObjection}</p>
              <p className="mt-2 text-xs text-white/45">Proven wrong if: {v.contrarian.wouldProveRoomWrong}</p>
            </div>
          )}
        </div>
      </div>

      <div className="relative mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
        <p className={label}>The first 30 days</p>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((st, i) => (
            <li key={i} className="border-t-2 pt-3" style={{ borderColor: i === 0 ? b.color : "rgba(255,255,255,0.15)" }}>
              <div className="font-mono-num text-[11px] text-[#ffb347]">{st.when}</div>
              <p className="mt-1 text-[13px] leading-relaxed text-white/75">{st.action}</p>
            </li>
          ))}
        </ol>
        {v.killCriteria && <p className="mt-4 text-xs leading-relaxed text-white/45"><span className="font-semibold text-white/65">Pull the plug if: </span>{v.killCriteria}</p>}
      </div>
    </section>
  );
}
