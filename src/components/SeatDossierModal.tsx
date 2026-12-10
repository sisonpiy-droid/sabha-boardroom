"use client";

import React, { useState } from "react";
import { X, Send, AlertTriangle, Loader2 } from "lucide-react";
import { SEAT_BY_KEY } from "@/lib/seats";
import type {
  ConsultResponse,
  ProviderConfig,
  Round1Card,
  Round2Card,
  Round3Card,
  SeatKey,
} from "@/lib/types";
import { SeatPortrait } from "./SeatPortrait";

interface SeatDossierModalProps {
  seatKey: SeatKey | null;
  onClose: () => void;
  round1?: Round1Card;
  round2?: Round2Card;
  round3?: Round3Card;
  weight?: number;
  decisionContext: string;
  providerConfig: ProviderConfig;
}

export function SeatDossierModal({
  seatKey,
  onClose,
  round1,
  round2,
  round3,
  weight,
  decisionContext,
  providerConfig,
}: SeatDossierModalProps) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [consultResult, setConsultResult] = useState<ConsultResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!seatKey) return null;
  const advisor = SEAT_BY_KEY[seatKey];

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 5 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/council/consult", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          seat: seatKey,
          question: question.trim(),
          decisionContext,
          providerConfig,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to reach advisor.");
      } else {
        setConsultResult(json as ConsultResponse);
        setQuestion("");
      }
    } catch {
      setError("Network error while consulting advisor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-[#191714]/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${advisor.name} deliberation dossier`}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-[#d5cec0] bg-[#faf8f3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e7e2d7] bg-[#171513] px-5 py-4 text-[#f6f3ec]">
          <div className="flex items-center gap-3.5">
            <SeatPortrait seat={advisor} size={60} selected />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-editorial text-xl font-medium">{advisor.name}</h3>
                {weight && (
                  <span className="font-mono rounded bg-[#2c2722] px-1.5 py-0.5 text-[10.5px] text-[#e0d8ca]">
                    {weight}x weight
                  </span>
                )}
              </div>
              <div className="text-xs text-[#b89552]">{advisor.title}</div>
              <div className="mt-0.5 text-[11px] text-[#a59d90]">{advisor.pillar}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dossier"
            className="rounded-lg p-1.5 text-[#a59d90] hover:bg-[#2a2520] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Core Mandate & Frameworks */}
          <div className="rounded-xl border border-[#e7e2d7] bg-white p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#878075]">Core Lens</div>
            <p className="mt-1 text-sm leading-relaxed text-[#2e2b26]">{advisor.coreQuestion}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {advisor.signatureFrameworks.map((fw) => (
                <span key={fw} className="rounded-full bg-[#f2eee5] px-2.5 py-0.5 text-[11px] font-medium text-[#57524a]">
                  {fw}
                </span>
              ))}
            </div>
          </div>

          {/* Round 1 Card */}
          {round1 && (
            <div className="rounded-xl border border-[#e7e2d7] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-[#c25934]">Round 1 · Opening Position</span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono rounded bg-[#f6f3ec] px-2 py-0.5 font-semibold text-[#191714]">
                    Pillar {round1.pillarScore.toFixed(1)}/10
                  </span>
                  {round1.ruinRisk !== "none" && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#fbece9] px-2 py-0.5 font-semibold text-[#9d2c21]">
                      <AlertTriangle className="h-3 w-3" /> Ruin: {round1.ruinRisk}
                    </span>
                  )}
                </div>
              </div>
              <p className="font-editorial mt-2 text-base font-medium text-[#191714]">{round1.call}</p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#3e3a34]">
                {round1.reasoning.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
              <div className="mt-3 grid gap-2 border-t border-[#f0ece3] pt-2.5 text-xs text-[#57524a]">
                <div>
                  <strong className="text-[#191714]">Top Risk:</strong> {round1.topRisk}
                </div>
                <div>
                  <strong className="text-[#191714]">What changes my mind:</strong> {round1.changeMyMind}
                </div>
                <div>
                  <strong className="text-[#191714]">Question for founder:</strong> {round1.founderQuestion}
                </div>
              </div>
            </div>
          )}

          {/* Round 2 Card */}
          {round2 && (
            <div className="rounded-xl border border-[#e7e2d7] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-[#925f16]">Round 2 · Debate &amp; Rebuttal</span>
                <span className="font-mono text-[11px] text-[#57524a]">
                  Delta {round2.scoreDelta > 0 ? `+${round2.scoreDelta}` : round2.scoreDelta} pts
                </span>
              </div>
              <div className="mt-2 space-y-2 text-xs leading-relaxed text-[#38342e]">
                <div>
                  <strong className="text-[#9d2c21]">Challenged {SEAT_BY_KEY[round2.disagreeWith].shortName}:</strong>{" "}
                  {round2.rebuttal}
                </div>
                {round2.concedeTo && (
                  <div>
                    <strong className="text-[#267358]">Conceded to {SEAT_BY_KEY[round2.concedeTo].shortName}:</strong>{" "}
                    {round2.concession}
                  </div>
                )}
                <div className="rounded-lg bg-[#faf8f3] p-2.5">
                  <strong className="text-[#191714]">Conditions for Yes:</strong>
                  <ul className="mt-1 space-y-1">
                    {round2.conditionsForYes.map((c, idx) => (
                      <li key={idx}>• {c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Round 3 Card */}
          {round3 && (
            <div className="rounded-xl border border-[#e7e2d7] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-[#267358]">Round 3 · Final Ballot</span>
                <span className="rounded-full bg-[#ede8dd] px-2.5 py-0.5 text-xs font-semibold text-[#191714]">
                  {round3.vote} ({round3.finalResolutionScore.toFixed(1)}/10)
                </span>
              </div>
              {round3.amendmentOrDissent && (
                <p className="mt-2 text-xs text-[#8f3c1e]">{round3.amendmentOrDissent}</p>
              )}
              <p className="font-editorial mt-2 text-sm italic text-[#191714]">
                &ldquo;{round3.oneLineForFounder}&rdquo;
              </p>
            </div>
          )}

          {/* Live Consult Result */}
          {consultResult && (
            <div className="rounded-xl border border-[#c25934]/40 bg-[#fbf0ea]/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#a64222]">Direct Consult Reply · {consultResult.frameworkUsed}</span>
                <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-[#57524a]">
                  {consultResult.engineMode === "LIVE_LLM" ? "Live LLM" : "Analytical Engine"}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-[#191714]">{consultResult.call}</p>
              <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#38342e]">
                {consultResult.reasoning.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
              <div className="mt-2.5 border-t border-[#ebbda8] pt-2 text-xs text-[#5c392c]">
                <div>
                  <strong>This week:</strong> {consultResult.thisWeekAction}
                </div>
                <div className="mt-1">
                  <strong>Question back:</strong> {consultResult.questionBack}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Ask-Seat Footer */}
        <form onSubmit={handleAsk} className="border-t border-[#e7e2d7] bg-white p-4">
          <label className="block text-xs font-semibold text-[#191714]">
            Ask {advisor.shortName} a direct follow-up
          </label>
          {error && <p className="mt-1 text-xs text-[#b83b2e]">{error}</p>}
          <div className="mt-2 flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`e.g. What threshold makes ${advisor.pillar.toLowerCase()} safe?`}
              className="min-w-0 flex-1 rounded-xl border border-[#d5cec0] bg-[#faf8f3] px-3 py-2 text-sm text-[#191714] placeholder-[#878075] focus:border-[#c25934] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || question.trim().length < 5}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#c25934] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ab4b29] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Ask
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
