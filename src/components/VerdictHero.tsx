"use client";

import React, { useState } from "react";
import { Check, Copy, Download, RotateCcw, Swords } from "lucide-react";
import { SEAT_BY_KEY } from "@/lib/seats";
import type { VerdictBand, VerdictPayload } from "@/lib/types";

const BAND: Record<VerdictBand, { color: string; label: string }> = {
  GO: { color: "#4ad4a0", label: "Go" },
  "GO WITH CONDITIONS": { color: "#f2c14e", label: "Go, with conditions" },
  RESHAPE: { color: "#ff9a5c", label: "Reshape it" },
  WAIT: { color: "#9aa4b2", label: "Wait" },
  "DO NOT PROCEED": { color: "#ff6b57", label: "Do not proceed" },
};

function Gauge({ value, color }: { value: number; color: string }) {
  const r = 52, c = 2 * Math.PI * r, pct = Math.max(0, Math.min(10, value)) / 10;
  return (
    <svg viewBox="0 0 128 128" className="h-32 w-32 shrink-0 -rotate-90" aria-label={`Score ${value.toFixed(1)} out of 10`}>
      <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="10" />
      <circle cx="64" cy="64" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} style={{ filter: `drop-shadow(0 0 8px ${color}88)`, transition: "stroke-dasharray 1.2s ease" }} />
      <text x="64" y="64" transform="rotate(90 64 64)" textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize="30" fontWeight="600" fontFamily="var(--font-serif)">{value.toFixed(1)}</text>
    </svg>
  );
}

export function VerdictHero({ verdict: v, onDownloadPdf, onNewDecision }: { verdict: VerdictPayload; onDownloadPdf: () => void; onNewDecision: () => void }) {
  const b = BAND[v.band];
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const text = `Sabha verdict: ${b.label}. Option ${v.recommendedOptionId}: ${v.recommendedOptionLabel}.\n${v.call}\nStrongest objection: ${v.contrarian?.strongestObjection ?? "n/a"}\n(AI simulation, not financial advice.)`;
    navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); });
  };
  const top = v.optionScores.find((o) => o.optionId === v.recommendedOptionId);
  const sorted = [...v.optionScores].sort((a, z) => z.score - a.score);
  return (
    <section aria-label="Verdict" className="rise-in relative overflow-hidden rounded-3xl border border-black/10 bg-[#14110f] p-6 text-[#f4efe6] shadow-[0_30px_70px_-35px_rgba(20,17,15,0.7)] sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full blur-3xl" style={{ background: `${b.color}22` }} />
      <div className="relative flex flex-wrap items-center gap-6 lg:flex-nowrap">
        <Gauge value={top?.score ?? 0} color={b.color} />
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: b.color, borderColor: `${b.color}66`, background: `${b.color}14` }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: b.color }} />{b.label}
          </span>
          <h2 className="font-editorial mt-3 text-3xl leading-tight text-white sm:text-4xl">Option {v.recommendedOptionId}: {v.recommendedOptionLabel}</h2>
          <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-white/70">{v.call}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-white/[0.07] px-3 py-1 text-white/80">Room confidence {v.councilConfidence.toFixed(1)}/10</span>
            <span className="rounded-full bg-[#4ad4a0]/12 px-3 py-1 text-[#6fe0b3]">{v.votes.endorse} endorse</span>
            <span className="rounded-full bg-[#f2c14e]/12 px-3 py-1 text-[#f2c14e]">{v.votes.amend} amend</span>
            <span className="rounded-full bg-[#ff6b57]/12 px-3 py-1 text-[#ff8b7a]">{v.votes.dissent} dissent</span>
            {v.overrides.length > 0 && <span className="rounded-full bg-[#ff7a59]/15 px-3 py-1 text-[#ffae96]">{v.overrides.length} guardrail override{v.overrides.length > 1 ? "s" : ""}</span>}
          </div>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2 lg:w-44">
          <button type="button" onClick={onDownloadPdf} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-[#f1b390]"><Download className="h-4 w-4" />Download PDF</button>
          <button type="button" onClick={copy} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white/85 hover:bg-white/10">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy summary"}</button>
          <button type="button" onClick={onNewDecision} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white/85 hover:bg-white/10"><RotateCcw className="h-4 w-4" />New decision</button>
        </div>
      </div>

      <div className="relative mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">How the options scored</p>
          <div className="mt-3 space-y-2.5">
            {sorted.map((o) => (
              <div key={o.optionId}>
                <div className="flex items-baseline justify-between gap-3 text-xs text-white/80">
                  <span className="truncate"><strong className="font-mono text-[#ffae96]">{o.optionId}</strong> {o.label}</span>
                  <span className="font-mono-num text-white/60">{o.score.toFixed(1)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${o.score * 10}%`, background: o.optionId === v.recommendedOptionId ? b.color : "rgba(255,255,255,0.35)" }} /></div>
              </div>
            ))}
          </div>
        </div>
        {v.contrarian && (
          <div className="rounded-2xl border p-4" style={{ borderColor: `${SEAT_BY_KEY.contrarian.accentColor}55`, background: `${SEAT_BY_KEY.contrarian.accentColor}0d` }}>
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: SEAT_BY_KEY.contrarian.accentColor }}><Swords className="h-3.5 w-3.5" />The Contrarian's last word</p>
            <p className="mt-2 text-sm leading-relaxed text-white/85">{v.contrarian.strongestObjection}</p>
            <p className="mt-2 text-xs text-white/55">Would prove the room wrong: {v.contrarian.wouldProveRoomWrong}</p>
          </div>
        )}
      </div>
    </section>
  );
}
