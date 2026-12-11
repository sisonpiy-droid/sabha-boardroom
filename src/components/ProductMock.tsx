"use client";

import React from "react";
import { SEAT_BY_KEY } from "@/lib/seats";
import { SeatPortrait } from "./SeatPortrait";

/** Static preview of the live debate screen for the landing hero. Illustrative paraphrase, not a quote. */
export function ProductMock() {
  const s = SEAT_BY_KEY.capital;
  return (
    <div className="relative">
      <div aria-hidden="true" className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-[#e9dcc7] to-transparent opacity-70 blur-xl" />
      <div className="relative overflow-hidden rounded-2xl border border-black/10 bg-[#14110f] text-[#f4efe6] shadow-[0_40px_80px_-30px_rgba(20,17,15,0.55)]">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff6b57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#f2c14e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#4ad4a0]" />
          <span className="ml-3 truncate text-[11px] text-white/45">Round 2 · Cross-examination</span>
          <span className="ml-auto rounded-full bg-[#ff7a59] px-2 py-0.5 text-[10px] font-semibold text-[#1b0e08]">Debate</span>
        </div>
        <div className="grid grid-cols-[150px_1fr]">
          <div className="space-y-2 border-r border-white/10 p-3">
            {(["capital", "distribution", "bootstrap", "contrarian"] as const).map((k) => {
              const a = SEAT_BY_KEY[k]; const on = k === "capital";
              return (
                <div key={k} className={`flex items-center gap-2 rounded-xl border p-1.5 ${on ? "border-white/30 bg-white/10" : "border-white/[0.06] bg-white/[0.03]"}`}>
                  <SeatPortrait seat={a} size={34} speaking={on} />
                  <div className="min-w-0"><div className="truncate text-[10.5px] font-semibold">{a.shortName}</div><div className="font-mono-num text-[9px] text-white/45">{on ? "speaking" : k === "contrarian" ? "waiting" : "B 8.4"}</div></div>
                </div>
              );
            })}
          </div>
          <div className="p-4">
            <div className="flex items-center justify-between text-[11px]"><span className="font-semibold">{s.name}</span><span className="text-white/45">Rebuttal</span></div>
            <p className="font-editorial mt-2 text-[17px] leading-snug text-white">Growth that needs forty-five days of credit is borrowing, not growth.</p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-white/60">Cap exposure per distributor before you add a single store.</p>
            <div className="mt-4 space-y-1.5">
              {[["A", 26, "#ffffff55"], ["B", 88, "#ffb347"], ["C", 63, "#ffffff55"]].map(([l, w, c]) => (
                <div key={String(l)} className="flex items-center gap-2 text-[9px] text-white/50"><span className="w-2 font-mono">{l}</span><span className="h-1 flex-1 rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${w}%`, background: String(c) }} /></span></div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-9 right-6 hidden rotate-[2deg] rounded-xl border border-black/10 bg-white px-4 py-3 shadow-xl sm:block">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a8378]">Verdict</div>
        <div className="font-editorial text-lg text-[#14110f]">Go, with conditions</div>
        <div className="font-mono-num text-[11px] text-[#8a8378]">Option B · 8.7 / 10</div>
      </div>
    </div>
  );
}
