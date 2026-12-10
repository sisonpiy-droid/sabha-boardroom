"use client";

import React from "react";
import { Play, FileDown, Trash2, ArrowRight, Download, Upload } from "lucide-react";
import type { CouncilSession } from "@/lib/types";

interface SessionsArchiveViewProps {
  sessions: CouncilSession[];
  onOpenSession: (session: CouncilSession, replay: boolean) => void;
  onDownloadPdf: (session: CouncilSession) => void;
  onDeleteSession: (id: string) => void;
  onImportSession: (session: CouncilSession) => void;
  onGoToBoardroom: () => void;
}

export function SessionsArchiveView({
  sessions,
  onOpenSession,
  onDownloadPdf,
  onDeleteSession,
  onImportSession,
  onGoToBoardroom,
}: SessionsArchiveViewProps) {
  const handleExportJson = (session: CouncilSession) => {
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sabha-session-${session.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}")) as CouncilSession;
        if (parsed && parsed.id && parsed.setup && parsed.verdict) {
          onImportSession(parsed);
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-medium uppercase tracking-wider text-[#c25934]">
            Deliberation Ledger
          </span>
          <h2 className="font-editorial mt-1 text-2xl font-medium text-[#191714] sm:text-3xl">
            Saved Boardroom Sessions
          </h2>
          <p className="mt-1 text-sm text-[#57524a]">
            Every council convened in your browser is archived locally with full round cards, trace spans, and PDF export.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d5cec0] bg-white px-3.5 py-2 text-xs font-medium text-[#191714] hover:bg-[#ede8dd]">
          <Upload className="h-3.5 w-3.5" /> Import Session JSON
          <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
        </label>
      </div>

      {sessions.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center">
          <h3 className="font-editorial text-2xl font-medium text-[#191714]">No boardroom sessions recorded yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#57524a]">
            Convene your first Indian founder council in the live Boardroom to archive the full 3-round debate, guardrail audit, and executive PDF here.
          </p>
          <button
            type="button"
            onClick={onGoToBoardroom}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#c25934] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ab4b29]"
          >
            Open Live Boardroom <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sessions.map((s) => (
            <div key={s.id} className="card-elevated flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#fbf0ea] px-2.5 py-0.5 text-[11px] font-bold text-[#a64222]">
                    {s.verdict?.band ?? "RECORDED"}
                  </span>
                  <span className="font-mono text-[11px] text-[#878075]">
                    {new Date(s.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                </div>
                <h3 className="font-editorial mt-2.5 text-xl font-medium text-[#191714]">{s.setup.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#57524a]">
                  {s.verdict?.call ?? s.prompt}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px] text-[#57524a]">
                  <span className="rounded bg-[#f6f3ec] px-2 py-0.5">
                    {s.setup.mode.toUpperCase()} ({s.setup.activeSeats.length} seats)
                  </span>
                  {s.verdict && (
                    <span className="rounded bg-[#f6f3ec] px-2 py-0.5">
                      Opt {s.verdict.recommendedOptionId} · Conf {s.verdict.councilConfidence}/10
                    </span>
                  )}
                  <span className="rounded bg-[#f6f3ec] px-2 py-0.5">{s.totalDurationMs}ms</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ece7dc] pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSession(s, false)}
                    className="rounded-lg bg-[#191714] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#322e29]"
                  >
                    Open Verdict
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSession(s, true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d5cec0] bg-[#faf8f3] px-2.5 py-1.5 text-xs font-medium text-[#191714] hover:bg-[#ede8dd]"
                  >
                    <Play className="h-3 w-3 text-[#c25934]" /> Replay
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDownloadPdf(s)}
                    title="Download PDF"
                    className="rounded-lg p-1.5 text-[#57524a] hover:bg-[#ede8dd] hover:text-[#191714]"
                  >
                    <FileDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportJson(s)}
                    title="Export Session JSON"
                    className="rounded-lg p-1.5 text-[#57524a] hover:bg-[#ede8dd] hover:text-[#191714]"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    title="Delete session"
                    className="rounded-lg p-1.5 text-[#878075] hover:bg-[#fbece9] hover:text-[#b83b2e]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
