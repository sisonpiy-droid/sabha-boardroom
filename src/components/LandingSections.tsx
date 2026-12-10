"use client";

import React, { useState } from "react";
import { ChevronDown, Swords } from "lucide-react";
import { SEAT_BY_KEY } from "@/lib/seats";
import type { SeatKey } from "@/lib/types";
import { SeatPortrait } from "./SeatPortrait";

// Illustrative paraphrases of each seat's known stance, not quotes and not real statements.
const SAMPLE: Array<{ seat: SeatKey; tag: string; text: string }> = [
  { seat: "capital", tag: "Opening", text: "Before we talk growth: what does the worst month look like? If 45-day credit to a thousand shops can freeze your cash, nothing else matters." },
  { seat: "distribution", tag: "Opening", text: "Do not buy distribution you have not earned. Win one city's wholesalers first, then use that proof to open the next." },
  { seat: "bootstrap", tag: "Rebuttal", text: "Ten field reps is a payroll you cannot walk back. A small team that learns slowly beats a big one that learns expensively." },
  { seat: "contrarian", tag: "Challenge", text: "Every one of you picked the careful pilot. That is agreement, not evidence. What would make the pilot a comfortable way to avoid the real bet?" },
];

const FAQ: Array<[string, string]> = [
  ["Are these the real people?", "No. Each seat is an AI simulation built from public interviews, letters and writing. It paraphrases how that person tends to reason. It never claims to be them, never invents a quote, and is not endorsed by them."],
  ["How is this different from asking ChatGPT?", "A chatbot gives one blended answer. Sabha makes six distinct frameworks argue across three rounds, adds a Contrarian whose only job is to attack the winner, and applies ruin-risk and one-way-door rules in code, so an optimistic model cannot talk its way past them."],
  ["How long does a debate take?", "Around two minutes for the whole thing. You can follow it live, speed it up, or skip to the verdict."],
  ["Can I choose who sits in the room?", "Yes. Sabha recommends a room from your problem, and you can toggle any seat on or off before you convene."],
  ["Is this financial advice?", "No. It is a structured second opinion. The decision, and the risk, stay yours."],
  ["Where does my data go?", "Your prompt is sent to the language model to run the debate. Past sessions are stored only in your own browser."],
];

export function SampleDebate() {
  return (
    <section aria-label="Example debate">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-editorial text-2xl text-white sm:text-3xl">What a debate sounds like</h2>
        <span className="text-xs text-white/45">Illustrative example, paraphrased. Not real statements.</span>
      </div>
      <div className="glass space-y-4 rounded-3xl p-4 sm:p-6">
        {SAMPLE.map((m, i) => {
          const s = SEAT_BY_KEY[m.seat];
          return (
            <div key={i} className="flex gap-3">
              <SeatPortrait seat={s} size={44} />
              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border bg-black/30 px-4 py-3" style={{ borderColor: `${s.accentColor}40` }}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold" style={{ color: s.accentColor }}>{s.name}</span>
                  <span className="flex items-center gap-1 text-white/40">{m.seat === "contrarian" && <Swords className="h-3 w-3" />}{m.tag}</span>
                </div>
                <p className="mt-1 text-[15px] leading-relaxed text-white/80">{m.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section aria-label="Frequently asked questions" className="mx-auto w-full max-w-3xl">
      <h2 className="font-editorial mb-5 text-2xl text-white sm:text-3xl">Questions, answered</h2>
      <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
        {FAQ.map(([q, a], i) => (
          <div key={q}>
            <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-white hover:bg-white/[0.03]">
              {q}
              <ChevronDown className={`h-4 w-4 shrink-0 text-white/50 transition-transform ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && <p className="rise-in px-5 pb-5 text-sm leading-relaxed text-white/60">{a}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ClosingCta({ onStart }: { onStart: () => void }) {
  return (
    <section className="glass relative overflow-hidden rounded-3xl px-6 py-14 text-center sm:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[#ff7a59]/20 blur-3xl" />
      <h2 className="font-editorial text-gradient relative text-3xl sm:text-5xl">Stop deciding alone.</h2>
      <p className="relative mx-auto mt-4 max-w-xl text-white/60">Bring the decision that is keeping you up. Two minutes, seven perspectives, one verdict.</p>
      <button type="button" onClick={onStart} className="relative mt-8 rounded-xl bg-[#ff7a59] px-7 py-3.5 text-sm font-semibold text-[#1b0e08] shadow-[0_10px_30px_-10px_rgba(255,122,89,0.8)] transition-all hover:-translate-y-0.5 hover:bg-[#ff8d70]">Start a debate</button>
    </section>
  );
}
