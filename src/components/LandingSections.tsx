"use client";

import React, { useState } from "react";
import { ChevronDown, Swords } from "lucide-react";
import { ADVISOR_SEATS, SEAT_BY_KEY } from "@/lib/seats";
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
  ["Are these the real people?", "No. Each seat is an AI simulation built from public interviews, letters and writing. It paraphrases how that person tends to reason. It never claims to be them, never invents a quote, and is not endorsed by them. The illustrations are original and are not likenesses."],
  ["How is this different from asking ChatGPT?", "A chatbot gives one blended answer. Sabha makes six distinct frameworks argue across three rounds, adds a Contrarian whose only job is to attack the winner, and applies ruin-risk and one-way-door rules in code, so an optimistic model cannot talk its way past them."],
  ["How long does a debate take?", "Around two minutes. You can follow it live, speed it up, or skip to the verdict."],
  ["Can I choose who sits in the room?", "Yes. Sabha recommends a room from your problem, and you can toggle any seat on or off before you convene."],
  ["Is this financial advice?", "No. It is a structured second opinion. The decision, and the risk, stay yours."],
  ["Where does my data go?", "Your prompt is sent to the language model to run the debate. Past sessions are stored only in your own browser."],
];

const eyebrow = "text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c8502d]";

export function TheRoom({ onSelect }: { onSelect: (k: SeatKey) => void }) {
  return (
    <section aria-label="The room">
      <p className={eyebrow}>The room</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-editorial max-w-xl text-3xl leading-tight text-[#14110f] sm:text-4xl">Six builders who disagree on purpose, and one whose job is to disagree with them.</h2>
        <span className="text-xs text-[#8a8378]">Illustrated portraits. AI simulations from public work, not endorsed by the people shown. Tap a seat to question them.</span>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADVISOR_SEATS.map((s) => (
          <button key={s.key} type="button" onClick={() => onSelect(s.key)} className="group flex flex-col items-start justify-start rounded-2xl border border-black/10 bg-white p-5 text-left transition-all hover:-translate-y-1 hover:shadow-[0_20px_40px_-20px_rgba(20,17,15,0.35)]">
            <SeatPortrait seat={s} size={112} />
            <div className="mt-4 text-[15px] font-semibold text-[#14110f]">{s.name}</div>
            <div className="text-xs text-[#8a8378]">{s.pillar}</div>
            <p className="mt-3 text-[13px] leading-relaxed text-[#4a453d]">{s.coreQuestion}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {s.signatureFrameworks.slice(0, 2).map((f) => <span key={f} className="rounded-full bg-[#f3eee4] px-2.5 py-1 text-[10.5px] text-[#5a544a]">{f}</span>)}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

export function HowItWorks() {
  const steps: Array<[string, string, string]> = [
    ["01", "Describe the decision", "Rupee figures, two or three options, your deadline. The Chair reads the numbers and tells you what is missing."],
    ["02", "Watch them argue", "Openings, cross-examination, then a vote. After every round the Contrarian attacks whatever is winning."],
    ["03", "Leave with a verdict", "A scored call, the strongest objection against it, dated next steps and kill criteria, exportable as a PDF."],
  ];
  return (
    <section aria-label="How it works" className="grid gap-8 sm:grid-cols-3">
      {steps.map(([n, t, d]) => (
        <div key={n} className="border-t-2 border-[#14110f] pt-4">
          <span className="font-mono-num text-xs text-[#c8502d]">{n}</span>
          <h3 className="font-editorial mt-2 text-2xl text-[#14110f]">{t}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#5a544a]">{d}</p>
        </div>
      ))}
    </section>
  );
}

export function HowSeatsAreBuilt() {
  const stages: Array<[string, string, string]> = [
    ["Read", "Public record", "Interviews, shareholder letters, talks, essays and books. Nothing private."],
    ["Distill", "A reasoning profile", "How they weigh risk, what they ask first, the frameworks they reuse and the positions they are known for."],
    ["Seat", "Argues in character", "Answers your problem from that lens, rebuts others by name, and never invents a quote."],
  ];
  return (
    <section aria-label="Where the voices come from" className="overflow-hidden rounded-3xl bg-[#14172e] px-6 py-12 text-white sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ffb347]">Where the voices come from</p>
          <h2 className="font-editorial mt-2 text-3xl sm:text-4xl">From public record to a point of view.</h2>
        </div>
        <p className="max-w-xs text-xs text-white/45">AI simulations built from public work. Not endorsed by the people they draw on.</p>
      </div>
      <ol className="mt-10 grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-stretch">
        {stages.flatMap(([t, sub, d], i) => [
          <li key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <span className="font-mono-num text-xs text-[#ffb347]">0{i + 1} {t.toUpperCase()}</span>
            <div className="font-editorial mt-2 text-xl">{sub}</div>
            <p className="mt-2 text-[13px] leading-relaxed text-white/60">{d}</p>
          </li>,
          i < 2 ? <li key={`a${i}`} aria-hidden="true" className="hidden items-center justify-center text-white/25 sm:flex">→</li> : null,
        ])}
      </ol>
    </section>
  );
}

export function SampleDebate() {
  return (
    <section aria-label="Example debate" className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <p className={eyebrow}>What it sounds like</p>
        <h2 className="font-editorial mt-2 text-3xl leading-tight text-[#14110f] sm:text-4xl">Not one blended answer. A real argument.</h2>
        <p className="mt-4 text-sm leading-relaxed text-[#5a544a]">Each seat reasons from its own lens and answers the others by name. Illustrative example, paraphrased, not real statements.</p>
      </div>
      <div className="space-y-3">
        {SAMPLE.map((m, i) => {
          const s = SEAT_BY_KEY[m.seat];
          return (
            <div key={i} className="flex gap-3">
              <SeatPortrait seat={s} size={44} />
              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-black/10 bg-white px-4 py-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold" style={{ color: s.accentColor }}>{s.name}</span>
                  <span className="flex items-center gap-1 text-[#8a8378]">{m.seat === "contrarian" && <Swords className="h-3 w-3" />}{m.tag}</span>
                </div>
                <p className="mt-1 text-[15px] leading-relaxed text-[#2b2722]">{m.text}</p>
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
      <p className={eyebrow}>FAQ</p>
      <h2 className="font-editorial mb-6 mt-2 text-3xl text-[#14110f] sm:text-4xl">Questions, answered</h2>
      <div className="divide-y divide-black/10 border-y border-black/10">
        {FAQ.map(([q, a], i) => (
          <div key={q}>
            <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-medium text-[#14110f]">
              {q}
              <ChevronDown className={`h-4 w-4 shrink-0 text-[#8a8378] transition-transform ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && <p className="rise-in pb-5 text-sm leading-relaxed text-[#5a544a]">{a}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ClosingCta({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#14110f] px-6 py-16 text-center sm:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-56 w-[34rem] -translate-x-1/2 rounded-full bg-[#ff7a59]/25 blur-3xl" />
      <h2 className="font-editorial relative text-4xl text-white sm:text-5xl">Stop deciding alone.</h2>
      <p className="relative mx-auto mt-4 max-w-md text-white/60">Bring the decision that is keeping you up. Two minutes, seven perspectives, one verdict.</p>
      <button type="button" onClick={onStart} className="relative mt-8 rounded-xl bg-[#ff7a59] px-7 py-3.5 text-sm font-semibold text-[#1b0e08] transition-all hover:-translate-y-0.5 hover:bg-[#ff8d70]">Convene your room</button>
    </section>
  );
}
