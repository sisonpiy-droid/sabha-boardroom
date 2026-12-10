"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, ArrowRight, FileDown, Play, Settings, Activity, Users } from "lucide-react";
import { ADVISOR_SEATS, FOUNDER_SCENARIOS } from "@/lib/seats";
import type { CouncilSession, SeatKey } from "@/lib/types";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: "boardroom" | "sessions" | "evals" | "settings") => void;
  onInspectSeat: (seat: SeatKey) => void;
  onLoadScenario: (prompt: string) => void;
  onExportPdf?: () => void;
  canExportPdf: boolean;
  sessions: CouncilSession[];
  onLoadSession: (session: CouncilSession) => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onInspectSeat,
  onLoadScenario,
  onExportPdf,
  canExportPdf,
  sessions,
  onLoadSession,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: Array<{
      id: string;
      group: string;
      label: string;
      sub: string;
      icon: React.ReactNode;
      action: () => void;
    }> = [
      {
        id: "nav-boardroom",
        group: "Navigation",
        label: "Open Live Boardroom",
        sub: "Convene council & watch live deliberation",
        icon: <Users className="h-4 w-4 text-[#c25934]" />,
        action: () => onNavigate("boardroom"),
      },
      {
        id: "nav-sessions",
        group: "Navigation",
        label: "Saved Sessions Archive",
        sub: `${sessions.length} recorded boardroom session(s)`,
        icon: <Play className="h-4 w-4 text-[#b89552]" />,
        action: () => onNavigate("sessions"),
      },
      {
        id: "nav-evals",
        group: "Navigation",
        label: "Trace DAG & Adversarial Evals",
        sub: "Inspect execution waterfall & 8-case ablation report",
        icon: <Activity className="h-4 w-4 text-[#267358]" />,
        action: () => onNavigate("evals"),
      },
      {
        id: "nav-settings",
        group: "Navigation",
        label: "Engine & BYOK Provider Settings",
        sub: "Configure Gemini, OpenAI, Anthropic, OpenRouter, or Ollama",
        icon: <Settings className="h-4 w-4 text-[#57524a]" />,
        action: () => onNavigate("settings"),
      },
    ];

    if (canExportPdf && onExportPdf) {
      list.push({
        id: "export-pdf",
        group: "Actions",
        label: "Download Executive Verdict PDF",
        sub: "Export auditable board resolution & roadmap",
        icon: <FileDown className="h-4 w-4 text-[#c25934]" />,
        action: onExportPdf,
      });
    }

    for (const seat of ADVISOR_SEATS) {
      list.push({
        id: `seat-${seat.key}`,
        group: "Council Seats",
        label: `${seat.name} — ${seat.pillar}`,
        sub: seat.coreQuestion,
        icon: (
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white"
            style={{ backgroundColor: seat.accentColor }}
          >
            {seat.initials}
          </span>
        ),
        action: () => onInspectSeat(seat.key),
      });
    }

    for (const sc of FOUNDER_SCENARIOS) {
      list.push({
        id: `sc-${sc.id}`,
        group: "Editable Founder Scenarios",
        label: sc.shortTitle,
        sub: `${sc.tag} · Pre-fills composer for editing`,
        icon: <ArrowRight className="h-4 w-4 text-[#878075]" />,
        action: () => {
          onNavigate("boardroom");
          onLoadScenario(sc.prompt);
        },
      });
    }

    for (const s of sessions.slice(0, 5)) {
      list.push({
        id: `ses-${s.id}`,
        group: "Recent Sessions",
        label: s.setup.title,
        sub: `${s.verdict?.band ?? "Recorded"} · ${new Date(s.createdAt).toLocaleDateString("en-IN")}`,
        icon: <Play className="h-4 w-4 text-[#c25934]" />,
        action: () => {
          onNavigate("boardroom");
          onLoadSession(s);
        },
      });
    }

    if (!q) return list;
    return list.filter((item) => `${item.label} ${item.sub} ${item.group}`.toLowerCase().includes(q));
  }, [query, sessions, canExportPdf, onExportPdf, onNavigate, onInspectSeat, onLoadScenario, onLoadSession]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#191714]/50 px-4 pt-20 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#d5cec0] bg-[#faf8f3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#e7e2d7] bg-white px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#878075]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a seat, view, scenario, or past council..."
            className="w-full bg-transparent text-sm text-[#191714] placeholder-[#878075] focus:outline-none"
          />
          <kbd className="rounded border border-[#e7e2d7] bg-[#f6f3ec] px-1.5 py-0.5 font-mono text-[11px] text-[#878075]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-[#878075]">No matching commands or seats found.</div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[#ede8dd]/70"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e7e2d7] bg-white">
                  {item.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-[#191714]">{item.label}</div>
                  <div className="truncate text-xs text-[#57524a]">{item.sub}</div>
                </div>
                <span className="shrink-0 rounded-full bg-[#ede8dd] px-2 py-0.5 text-[10px] font-medium text-[#57524a]">
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
