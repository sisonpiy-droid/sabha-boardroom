"use client";

import React from "react";
import { ADVISOR_SEATS, SEAT_BY_KEY } from "@/lib/seats";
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
        <div className="flex justify-between gap-1 px-4 pb-1 pt-5">
          {ADVISOR_SEATS.map((a) => (
            <div key={a.key} className="flex flex-col items-center gap-1.5">
              <SeatPortrait seat={a} size={54} speaking={a.key === "capital"} dimmed={a.key !== "capital" && a.key !== "contrarian"} />
              <span className="text-[9px] text-white/55">{a.shortName}</span>
            </div>
          ))}
        </div>
        <div className="m-4 rounded-xl border bg-white/[0.04] p-4" style={{ borderColor: `${s.accentColor}66` }}>
          <div className="flex items-center justify-between text-[11px]"><span className="font-semibold">{s.name}</span><span className="text-white/45">Rebuttal · Option B</span></div>
          <p className="font-editorial mt-2 text-lg leading-snug text-white">Growth that needs forty-five days of credit is borrowing, not growth.</p>
          <p className="mt-2 text-[12px] leading-relaxed text-white/65">Cap exposure per distributor before you add a single store. Survive the bad month first.</p>
          <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full" style={{ background: s.accentColor }} /></div>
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
