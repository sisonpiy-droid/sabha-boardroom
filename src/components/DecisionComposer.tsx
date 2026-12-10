"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, SlidersHorizontal, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { detectDecisionCategory, formatInrLakhs, parseIndianFinancials } from "@/lib/financial-parser";
import { recommendRoom } from "@/lib/roster";
import { ADVISOR_SEATS, FOUNDER_SCENARIOS, SEAT_BY_KEY } from "@/lib/seats";
import type { CouncilMode, SeatKey } from "@/lib/types";

interface DecisionComposerProps {
  prompt: string;
  onPromptChange: (val: string) => void;
  mode: CouncilMode;
  onModeChange: (mode: CouncilMode) => void;
  customWeights: Partial<Record<SeatKey, 1 | 2 | 3>>;
  onWeightChange: (seat: SeatKey, weight: 1 | 2 | 3) => void;
  onResetWeights: () => void;
  room: SeatKey[] | null;
  onRoomChange: (room: SeatKey[] | null) => void;
  isBusy: boolean;
  onSubmit: () => void;
}

export function DecisionComposer({
  prompt,
  onPromptChange,
  mode,
  onModeChange,
  customWeights,
  onWeightChange,
  onResetWeights,
  room,
  onRoomChange,
  isBusy,
  onSubmit,
}: DecisionComposerProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Live deterministic INR extraction preview as the user types
  const liveTelemetry = useMemo(() => {
    if (prompt.trim().length < 18) return null;
    const cat = detectDecisionCategory(prompt);
    const fin = parseIndianFinancials(prompt);
    const chips: Array<{ label: string; value: string }> = [];
    if (fin.monthlyRevenueLakhs !== null) chips.push({ label: "Rev/mo", value: formatInrLakhs(fin.monthlyRevenueLakhs) });
    if (fin.grossMarginPct !== null) chips.push({ label: "Margin", value: `${fin.grossMarginPct}%` });
    if (fin.cashInBankLakhs !== null) chips.push({ label: "Cash", value: formatInrLakhs(fin.cashInBankLakhs) });
    if (fin.runwayMonths !== null) chips.push({ label: "Runway", value: `${fin.runwayMonths} mo` });
    if (fin.creditDays !== null) chips.push({ label: "Credit", value: `${fin.creditDays}d` });
    if (fin.workingCapitalLockupLakhs !== null) {
      chips.push({ label: "Est. WC Lockup", value: formatInrLakhs(fin.workingCapitalLockupLakhs) });
    }
    return { category: cat, chips };
  }, [prompt]);

  const rec = useMemo(() => (prompt.trim().length >= 18 ? recommendRoom(prompt) : null), [prompt]);
  const selected = room ?? rec?.picks.filter((p) => p.recommended).map((p) => p.seat) ?? [];
  const toggle = (k: SeatKey) => {
    const next = selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k];
    onRoomChange(next.length >= 2 ? next : selected);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim().length < 15 || isBusy) return;
    onSubmit();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="glass w-full rounded-3xl p-5 text-left sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-editorial text-2xl font-medium text-white sm:text-3xl">
          What are you deciding?
        </h2>
        <span className="text-[11px] text-white/45">Add ₹ figures and 2–3 options for a sharper verdict · Ctrl+Enter to send</span>
      </div>

      <textarea
        value={prompt}
        onChange={(e) => onPromptChange(e.target.value)}
        onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") handleFormSubmit(e as unknown as React.FormEvent); }}
        rows={5}
        minLength={15}
        required
        placeholder="Example: ₹45L monthly revenue, 42% margin, ₹1.2 Cr cash. Options: (A) expand into 1,000 kirana stores at 45d credit, (B) test 150 stores in one city first, or (C) stay online..."
        className="mt-4 w-full resize-y rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5 text-[15px] leading-relaxed text-white placeholder-white/30 focus:border-[#ff7a59] focus:outline-none focus:ring-2 focus:ring-[#ff7a59]/25"
      />

      {/* Live parsed INR financial telemetry chips */}
      {liveTelemetry && liveTelemetry.chips.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] font-medium uppercase tracking-wide text-[#b89552]">Parsed:</span>
          {liveTelemetry.chips.map((c) => (
            <span
              key={c.label}
              className="font-mono-num rounded-md border border-[#352f29] bg-[#26221d] px-2 py-0.5 text-[11px] text-[#e8e2d6]"
            >
              <span className="text-[#968e82]">{c.label} </span>
              {c.value}
            </span>
          ))}
        </div>
      )}

      {rec && (
        <div className="mt-3 rounded-xl border border-[#342e28] bg-[#161412] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#b89552]">
              Your room · {selected.length} builders + Jensen as the Contrarian
            </span>
            <button type="button" onClick={() => onRoomChange(null)} className="text-[11px] text-[#a59d90] hover:text-white hover:underline">
              Reset to recommended
            </button>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {rec.picks.map((p) => {
              const seat = SEAT_BY_KEY[p.seat];
              const on = selected.includes(p.seat);
              return (
                <button
                  key={p.seat}
                  type="button"
                  onClick={() => toggle(p.seat)}
                  aria-pressed={on}
                  title={p.reason}
                  className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    on ? "border-[#5a4f43] bg-[#26221d]" : "border-[#2d2823] bg-[#1a1714] opacity-70 hover:opacity-100"
                  }`}
                >
                  <span
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: seat.accentColor }}
                  >
                    {seat.initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-[#ece7dd]">
                      {seat.name} <span className="font-mono text-[10px] text-[#b89552]">{p.weight}x</span>
                    </span>
                    <span className="block text-[10.5px] leading-snug text-[#9e968a]">
                      {p.recommended ? "Recommended: " : "Add: "}
                      {p.reason}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Subtle 1-click user-triggered editable scenario helpers */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[10.5px] text-[#8d867b]">
          <Sparkles className="h-3 w-3 text-[#b89552]" /> Editable scenarios:
        </span>
        {FOUNDER_SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => onPromptChange(sc.prompt)}
            className="rounded-full border border-[#352f29] bg-[#24201c] px-2.5 py-1 text-[11px] text-[#d6cebf] transition-colors hover:border-[#b89552]/70 hover:text-white"
          >
            {sc.shortTitle}
          </button>
        ))}
      </div>

      {/* Collapsible custom seat weight overrides */}
      {showAdvanced && (
        <div className="mt-3 rounded-xl border border-[#342e28] bg-[#161412] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#b89552]">
              Custom Seat Weights (1 = light · 3 = decisive)
            </span>
            <button
              type="button"
              onClick={onResetWeights}
              className="text-[11px] text-[#a59d90] hover:text-white hover:underline"
            >
              Auto-weight by Chair
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ADVISOR_SEATS.filter((x) => x.key !== "contrarian").map((seat) => {
              const val = customWeights[seat.key];
              return (
                <div key={seat.key} className="rounded-lg border border-[#2d2823] bg-[#1d1a17] px-2 py-1.5">
                  <div className="truncate text-[11px] font-medium text-[#ece7dd]">{seat.shortName}</div>
                  <div className="mt-1 flex gap-1">
                    {([1, 2, 3] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => onWeightChange(seat.key, w)}
                        className={`flex-1 rounded py-0.5 font-mono text-[10.5px] transition-colors ${
                          val === w
                            ? "bg-[#c25934] font-semibold text-white"
                            : "bg-[#2a2520] text-[#9e968a] hover:text-white"
                        }`}
                      >
                        {w}x
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom tray: mode selector, weights toggle, primary CTA */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#2f2a24] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#352f29] bg-[#221e1a] px-2.5 py-1.5 text-xs text-[#cfc8bb] hover:border-[#574f45] hover:text-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Weights
            {showAdvanced ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={isBusy || prompt.trim().length < 15}
          className="inline-flex items-center gap-2 rounded-xl bg-[#ff7a59] px-6 py-3 text-sm font-semibold text-[#1b0e08] shadow-[0_10px_30px_-10px_rgba(255,122,89,0.8)] transition-all hover:-translate-y-0.5 hover:bg-[#ff8d70] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isBusy ? "Convening..." : "Convene the room"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
