"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Menu, X, Search, MessageSquare, ShieldCheck } from "lucide-react";
import { recommendRoom } from "@/lib/roster";
import { DISCLAIMER_CLOSE, DISCLAIMER_OPEN } from "@/lib/disclaimer";
import { exportVerdictPdf } from "@/lib/pdf-export";
import { ADVISOR_SEATS, SEAT_BY_KEY } from "@/lib/seats";
import type {
  CouncilEvent,
  CouncilMode,
  ContrarianChallenge,
  CouncilSession,
  CouncilSetup,
  CruxSynthesis,
  DraftResolution,
  EvalBenchmarkReport,
  ProviderConfig,
  Round1Card,
  Round2Card,
  Round3Card,
  SeatKey,
  TraceSpan,
  VerdictPayload,
} from "@/lib/types";
import { BoardroomStage, type ActiveSpeechItem } from "./BoardroomStage";
import { ClosingCta, Faq, SampleDebate } from "./LandingSections";
import { Constellation } from "./Constellation";
import { CommandPalette } from "./CommandPalette";
import { DecisionComposer } from "./DecisionComposer";
import { SeatPortrait } from "./SeatPortrait";
import { SeatDossierModal } from "./SeatDossierModal";
import { SessionsArchiveView } from "./SessionsArchiveView";
import { SettingsView } from "./SettingsView";
import { TraceAndEvalsView } from "./TraceAndEvalsView";
import { VerdictHero } from "./VerdictHero";
import { VerdictDossier } from "./VerdictDossier";

const brief = (t: string, n: number) => {
  const w = t.trim().split(/\s+/);
  return w.length <= n ? t.trim() : `${w.slice(0, n).join(" ").replace(/[,;:\-]$/, "")}…`;
};
const dwell = (...t: string[]) => Math.min(15000, 1600 + t.join(" ").split(/\s+/).filter(Boolean).length * 210);

type NavTab = "boardroom" | "sessions" | "evals" | "settings";

interface QueueFrame {
  kind: "speech" | "cruxes" | "verdict" | "challenge";
  durationMs: number;
  phaseLabel: string;
  round: 0 | 1 | 2 | 3;
  speech?: ActiveSpeechItem;
  seat?: SeatKey;
  card?: Round1Card | Round2Card | Round3Card;
  cruxes?: CruxSynthesis;
  verdict?: VerdictPayload;
}

interface FeedEntry {
  id: string;
  round: 1 | 2 | 3;
  seat: SeatKey;
  summary: string;
  badge: string;
}

const SESSIONS_STORAGE_KEY = "sabha_sessions_v1";

interface SabhaAppProps {
  evalReport: EvalBenchmarkReport;
}

export function SabhaApp({ evalReport }: SabhaAppProps) {
  const [activeTab, setActiveTab] = useState<NavTab>("boardroom");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Composer state
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<CouncilMode>("full");
  const [room, setRoom] = useState<SeatKey[] | null>(null);
  const [customWeights, setCustomWeights] = useState<Partial<Record<SeatKey, 1 | 2 | 3>>>({});
  const [providerConfig, setProviderConfig] = useState<ProviderConfig>({
    provider: "auto",
  });
  const [serverEngineLabel, setServerEngineLabel] = useState<string>("Auto · Checking engine");

  // Active live boardroom state
  const [isStreaming, setIsStreaming] = useState(false);
  const [setup, setSetup] = useState<CouncilSetup | null>(null);
  const [phaseLabel, setPhaseLabel] = useState("Boardroom ready — bring a decision to convene the founders you choose");
  const [currentRound, setCurrentRound] = useState<0 | 1 | 2 | 3>(0);
  const [round1, setRound1] = useState<Partial<Record<SeatKey, Round1Card>>>({});
  const [cruxes, setCruxes] = useState<CruxSynthesis | null>(null);
  const [round2, setRound2] = useState<Partial<Record<SeatKey, Round2Card>>>({});
  const [draft, setDraft] = useState<DraftResolution | null>(null);
  const [round3, setRound3] = useState<Partial<Record<SeatKey, Round3Card>>>({});
  const [verdict, setVerdict] = useState<VerdictPayload | null>(null);
  const [activeSpeech, setActiveSpeech] = useState<ActiveSpeechItem | null>(null);
  const [showCruxOverlay, setShowCruxOverlay] = useState(false);
  const [thinkingSeats, setThinkingSeats] = useState<SeatKey[]>([]);
  const [feed, setFeed] = useState<FeedEntry[]>([]);
  const [activeSession, setActiveSession] = useState<CouncilSession | null>(null);
  const [inspectSeat, setInspectSeat] = useState<SeatKey | null>(null);

  // Saved sessions archive
  const [sessions, setSessions] = useState<CouncilSession[]>([]);

  // Timed theatrical playback queue refs & controls
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const [speed, setSpeed] = useState<1 | 1.6 | 2.5>(1);
  const [queueRemaining, setQueueRemaining] = useState(0);

  const queueRef = useRef<QueueFrame[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pausedRef = useRef(false);
  const speedRef = useRef<1 | 1.6 | 2.5>(1.6);
  const finalSessionRef = useRef<CouncilSession | null>(null);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  // Load saved sessions + live server engine status on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CouncilSession[];
        if (Array.isArray(parsed)) setSessions(parsed.slice(0, 20));
      }
    } catch {
      // ignore storage errors
    }
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((h) => {
        if (h?.defaultEngineMode === "LIVE_LLM") {
          setServerEngineLabel(`Live ${h.activeModel || "Gemini"}`);
        } else {
          setServerEngineLabel("Zero-Key Analytical");
        }
      })
      .catch(() => setServerEngineLabel("Zero-Key Analytical"));
  }, []);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const persistSession = useCallback((ses: CouncilSession) => {
    setSessions((prev) => {
      const next = [ses, ...prev.filter((x) => x.id !== ses.id)].slice(0, 20);
      try {
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // quota guard
      }
      return next;
    });
  }, []);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const applyFrameImmediately = useCallback((frame: QueueFrame) => {
    setPhaseLabel(frame.phaseLabel);
    if (frame.round > 0) setCurrentRound(frame.round);

    if (frame.kind === "cruxes" && frame.cruxes) {
      setActiveSpeech(null);
      setCruxes(frame.cruxes);
      setShowCruxOverlay(true);
      return;
    }

    if (frame.kind === "verdict" && frame.verdict) {
      setShowCruxOverlay(false);
      setActiveSpeech(null);
      setThinkingSeats([]);
      setVerdict(frame.verdict);
      if (finalSessionRef.current) {
        setActiveSession(finalSessionRef.current);
      }
      return;
    }

    if (frame.kind === "challenge" && frame.speech) {
      setShowCruxOverlay(false);
      setActiveSpeech(frame.speech);
      setThinkingSeats([]);
      setFeed((prev) => [
        { id: `ch-${frame.round}-${Date.now()}`, round: frame.round as 1 | 2 | 3, seat: "contrarian", summary: frame.speech!.headline, badge: `Contrarian · R${frame.round}` },
        ...prev,
      ]);
      return;
    }

    if (frame.kind === "speech" && frame.speech && frame.seat && frame.card) {
      setShowCruxOverlay(false);
      setActiveSpeech(frame.speech);
      setThinkingSeats([]);
      if (frame.card.round === 1) {
        const c1 = frame.card as Round1Card;
        setRound1((prev) => ({ ...prev, [frame.seat!]: c1 }));
        setFeed((prev) => [
          {
            id: `r1-${frame.seat}-${Date.now()}`,
            round: 1,
            seat: frame.seat!,
            summary: c1.call,
            badge: `R1 · Opt ${c1.recommendedOptionId} (${c1.optionScores[c1.recommendedOptionId]?.toFixed(1)})`,
          },
          ...prev,
        ]);
      } else if (frame.card.round === 2) {
        const c2 = frame.card as Round2Card;
        setRound2((prev) => ({ ...prev, [frame.seat!]: c2 }));
        setFeed((prev) => [
          {
            id: `r2-${frame.seat}-${Date.now()}`,
            round: 2,
            seat: frame.seat!,
            summary: `Challenged ${SEAT_BY_KEY[c2.disagreeWith].shortName}: ${c2.moveSummary}`,
            badge: `R2 · ${c2.scoreDelta >= 0 ? `+${c2.scoreDelta}` : c2.scoreDelta}`,
          },
          ...prev,
        ]);
      } else if (frame.card.round === 3) {
        const c3 = frame.card as Round3Card;
        setRound3((prev) => ({ ...prev, [frame.seat!]: c3 }));
        setFeed((prev) => [
          {
            id: `r3-${frame.seat}-${Date.now()}`,
            round: 3,
            seat: frame.seat!,
            summary: c3.oneLineForFounder,
            badge: `R3 · ${c3.vote}`,
          },
          ...prev,
        ]);
      }
    }
  }, []);

  const pumpQueue = useCallback(() => {
    clearTimer();
    if (pausedRef.current) return;

    const next = queueRef.current.shift();
    setQueueRemaining(queueRef.current.length);

    if (!next) {
      setIsPlaying(false);
      setActiveSpeech(null);
      setShowCruxOverlay(false);
      return;
    }

    setIsPlaying(true);
    applyFrameImmediately(next);

    const reducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const waitMs = reducedMotion ? 180 : Math.max(450, Math.round(next.durationMs / speedRef.current));

    timerRef.current = setTimeout(() => {
      pumpQueue();
    }, waitMs);
  }, [applyFrameImmediately]);

  const buildFramesFromSession = useCallback((ses: CouncilSession): QueueFrame[] => {
    const frames: QueueFrame[] = [];
    const pushChallenge = (round: 1 | 2 | 3) => {
      const ch = ses.challenges?.find((c) => c.round === round);
      if (!ch) return;
      frames.push({
        kind: "challenge",
        round,
        seat: "contrarian",
        durationMs: 3200,
        phaseLabel: `Round ${round} · Jensen challenges the room`,
        speech: {
          round,
          seat: "contrarian",
          headline: ch.strongestObjection,
          body: ch.attacks.slice(0, 3).map((a) => `${SEAT_BY_KEY[a.target].shortName}: ${a.challenge}`).join("  "),
          tag: `Contrarian · Round ${round} (against Option ${ch.leadingOptionId})`,
          subline: `What would prove the room wrong: ${ch.wouldProveRoomWrong}`,
        },
      });
    };
    const active = ses.setup.activeSeats;

    for (const k of active) {
      const c = ses.round1[k];
      if (!c) continue;
      frames.push({
        kind: "speech",
        round: 1,
        seat: k,
        card: c,
        durationMs: 2600,
        phaseLabel: `Round 1 Openings · ${SEAT_BY_KEY[k].name} (${SEAT_BY_KEY[k].pillar})`,
        speech: {
          round: 1,
          seat: k,
          headline: c.call,
          body: c.reasoning[0] || c.topRisk,
          tag: `Round 1 · ${c.stance} (Opt ${c.recommendedOptionId})`,
          subline: `Framework: ${c.framework} · Pillar ${c.pillarScore.toFixed(1)}/10`,
        },
      });
    }

    pushChallenge(1);

    if (ses.cruxes) {
      frames.push({
        kind: "cruxes",
        round: 1,
        cruxes: ses.cruxes,
        durationMs: 3200,
        phaseLabel: ses.cruxes.unanimousTriggered
          ? "Chair Anti-Groupthink Unanimity Challenge Active"
          : "Chair synthesizing Round 1 fault lines",
      });
    }

    for (const k of active) {
      const c = ses.round2[k];
      if (!c) continue;
      frames.push({
        kind: "speech",
        round: 2,
        seat: k,
        card: c,
        durationMs: 2800,
        phaseLabel: `Round 2 Debate · ${SEAT_BY_KEY[k].shortName} rebuts ${SEAT_BY_KEY[c.disagreeWith].shortName}`,
        speech: {
          round: 2,
          seat: k,
          headline: c.disagreeSummary,
          body: c.rebuttal,
          tag: `Round 2 · Rebuts ${SEAT_BY_KEY[c.disagreeWith].shortName}`,
          subline: c.concedeTo
            ? `Conceded to ${SEAT_BY_KEY[c.concedeTo].shortName} · ${c.moveSummary}`
            : c.moveSummary,
          disagreeWith: c.disagreeWith,
          concedeTo: c.concedeTo,
        },
      });
    }

    pushChallenge(2);

    for (const k of active) {
      const c = ses.round3[k];
      if (!c) continue;
      frames.push({
        kind: "speech",
        round: 3,
        seat: k,
        card: c,
        durationMs: 2100,
        phaseLabel: `Round 3 Resolution Vote · ${SEAT_BY_KEY[k].shortName} votes ${c.vote}`,
        speech: {
          round: 3,
          seat: k,
          headline: c.oneLineForFounder,
          body: c.amendmentOrDissent || `Endorses the Chair's draft resolution at ${c.finalResolutionScore.toFixed(1)}/10.`,
          tag: `Round 3 · ${c.vote}`,
          subline: `Final Pillar Score ${c.finalPillarScore.toFixed(1)}/10 · Resolution Support ${c.finalResolutionScore.toFixed(1)}/10`,
        },
      });
    }

    pushChallenge(3);

    if (ses.verdict) {
      frames.push({
        kind: "verdict",
        round: ses.round3 && Object.keys(ses.round3).length > 0 ? 3 : 2,
        verdict: ses.verdict,
        durationMs: 200,
        phaseLabel: `Verdict issued: ${ses.verdict.band} on Option ${ses.verdict.recommendedOptionId}`,
      });
    }

    for (const f of frames) {
      if (f.speech) {
        f.speech.headline = brief(f.speech.headline, 26);
        f.speech.body = brief(f.speech.body, 34);
        f.durationMs = f.speech.durationMs = dwell(f.speech.headline, f.speech.body);
      } else if (f.kind === "cruxes") f.durationMs = 5200;
    }
    return frames;
  }, []);

  const handleSkipToEnd = useCallback(() => {
    clearTimer();
    const pending = [...queueRef.current];
    queueRef.current = [];
    setQueueRemaining(0);
    setIsPlaying(false);
    setIsPaused(false);
    for (const frame of pending) {
      applyFrameImmediately(frame);
    }
    if (finalSessionRef.current) {
      const ses = finalSessionRef.current;
      setSetup(ses.setup);
      setRound1(ses.round1);
      setCruxes(ses.cruxes);
      setRound2(ses.round2);
      setDraft(ses.draft);
      setRound3(ses.round3);
      setVerdict(ses.verdict);
      setActiveSession(ses);
      setActiveSpeech(null);
      setShowCruxOverlay(false);
      setPhaseLabel(
        ses.verdict
          ? `Verdict issued: ${ses.verdict.band} on Option ${ses.verdict.recommendedOptionId}`
          : "Council complete",
      );
    }
  }, [applyFrameImmediately]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [feed.length]);

  useEffect(() => {
    if (setup) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [setup]);

  const handleNext = useCallback(() => pumpQueue(), [pumpQueue]);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      if (!next && queueRef.current.length > 0) {
        pumpQueue();
      } else {
        clearTimer();
      }
      return next;
    });
  }, [pumpQueue]);

  useEffect(() => {
    if (!isPlaying) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey) return;
      if (e.key === " ") { e.preventDefault(); handleTogglePause(); }
      else if (e.key === "ArrowRight") handleNext();
      else if (e.key === "End") handleSkipToEnd();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isPlaying, handleTogglePause, handleNext, handleSkipToEnd]);


  const startReplaySession = useCallback(
    (ses: CouncilSession, animate: boolean) => {
      clearTimer();
      finalSessionRef.current = ses;
      setActiveTab("boardroom");
      setSetup(ses.setup);
      setDraft(ses.draft);
      setFeed([]);
      setActiveSpeech(null);
      setShowCruxOverlay(false);
      setIsPaused(false);
      pausedRef.current = false;

      if (!animate) {
        setRound1(ses.round1);
        setCruxes(ses.cruxes);
        setRound2(ses.round2);
        setRound3(ses.round3);
        setVerdict(ses.verdict);
        setActiveSession(ses);
        setCurrentRound(Object.keys(ses.round3).length > 0 ? 3 : 2);
        setIsPlaying(false);
        setPhaseLabel(
          ses.verdict
            ? `Verdict issued: ${ses.verdict.band} on Option ${ses.verdict.recommendedOptionId}`
            : "Session loaded",
        );
        const builtFeed: FeedEntry[] = [];
        for (const k of ses.setup.activeSeats) {
          const c3 = ses.round3[k];
          const c2 = ses.round2[k];
          const c1 = ses.round1[k];
          if (c3) {
            builtFeed.push({ id: `f-${k}`, round: 3, seat: k, summary: c3.oneLineForFounder, badge: c3.vote });
          } else if (c2) {
            builtFeed.push({ id: `f-${k}`, round: 2, seat: k, summary: c2.moveSummary, badge: c2.stance });
          } else if (c1) {
            builtFeed.push({ id: `f-${k}`, round: 1, seat: k, summary: c1.call, badge: c1.stance });
          }
        }
        setFeed(builtFeed);
        return;
      }

      setRound1({});
      setCruxes(null);
      setRound2({});
      setRound3({});
      setVerdict(null);
      setCurrentRound(1);
      queueRef.current = buildFramesFromSession(ses);
      setQueueRemaining(queueRef.current.length);
      pumpQueue();
    },
    [buildFramesFromSession, pumpQueue],
  );

  const handleConvene = async () => {
    if (prompt.trim().length < 15 || isStreaming) return;
    clearTimer();
    queueRef.current = [];
    setQueueRemaining(0);
    setIsStreaming(true);
    setIsPlaying(false);
    setIsPaused(false);
    setSetup(null);
    setRound1({});
    setCruxes(null);
    setRound2({});
    setDraft(null);
    setRound3({});
    setVerdict(null);
    setFeed([]);
    setActiveSpeech(null);
    setShowCruxOverlay(false);
    setCurrentRound(1);
    setPhaseLabel("Convening Indian operator council & parsing ₹ financials...");

    const collected: {
      id: string;
      traceId: string;
      createdAt: string;
      setup: CouncilSetup | null;
      round1: Partial<Record<SeatKey, Round1Card>>;
      cruxes: CruxSynthesis | null;
      round2: Partial<Record<SeatKey, Round2Card>>;
      draft: DraftResolution | null;
      round3: Partial<Record<SeatKey, Round3Card>>;
      verdict: VerdictPayload | null;
      challenges: ContrarianChallenge[];
      spans: TraceSpan[];
      totalDurationMs: number;
    } = {
      id: `ses_${Date.now().toString(36)}`,
      traceId: `trc_${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      setup: null,
      round1: {},
      cruxes: null,
      round2: {},
      draft: null,
      round3: {},
      verdict: null,
      challenges: [],
      spans: [],
      totalDurationMs: 0,
    };

    try {
      const res = await fetch("/api/council/stream", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          mode,
          seats: room ?? recommendRoom(prompt).picks.filter((p) => p.recommended).map((p) => p.seat),
          customWeights: Object.keys(customWeights).length ? customWeights : undefined,
          providerConfig,
        }),
      });

      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => ({ error: "Unable to convene council." }));
        showToast(errJson.error || "Unable to convene council.");
        setIsStreaming(false);
        setPhaseLabel("Boardroom ready — adjust your brief and try again");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const ev = JSON.parse(trimmed) as CouncilEvent;

          if (ev.type === "trace_start") {
            collected.id = ev.sessionId;
            collected.traceId = ev.traceId;
            collected.createdAt = ev.startedAt;
          } else if (ev.type === "setup") {
            collected.setup = ev.setup;
            setSetup(ev.setup);
            setThinkingSeats(ev.setup.activeSeats);
          } else if (ev.type === "seat_done") {
            if (ev.round === 1) collected.round1[ev.seat] = ev.card as Round1Card;
            if (ev.round === 2) collected.round2[ev.seat] = ev.card as Round2Card;
            if (ev.round === 3) collected.round3[ev.seat] = ev.card as Round3Card;
          } else if (ev.type === "challenge") {
            collected.challenges.push(ev.challenge);
          } else if (ev.type === "cruxes") {
            collected.cruxes = ev.cruxes;
          } else if (ev.type === "draft") {
            collected.draft = ev.draft;
            setDraft(ev.draft);
          } else if (ev.type === "verdict") {
            collected.verdict = ev.verdict;
          } else if (ev.type === "trace_complete") {
            collected.spans = ev.spans;
            collected.totalDurationMs = ev.totalDurationMs;
          } else if (ev.type === "error") {
            showToast(ev.message);
          }
        }
      }

      if (collected.setup && collected.verdict) {
        const finished: CouncilSession = {
          id: collected.id,
          traceId: collected.traceId,
          createdAt: collected.createdAt,
          prompt: prompt.trim(),
          setup: collected.setup,
          round1: collected.round1,
          cruxes: collected.cruxes,
          round2: collected.round2,
          draft: collected.draft,
          round3: collected.round3,
          verdict: collected.verdict,
          challenges: collected.challenges,
          spans: collected.spans,
          totalDurationMs: collected.totalDurationMs,
        };
        finalSessionRef.current = finished;
        setActiveSession(finished);
        persistSession(finished);
        setThinkingSeats([]);
        queueRef.current = buildFramesFromSession(finished);
        setQueueRemaining(queueRef.current.length);
        pumpQueue();
      }
    } catch {
      showToast("Network interrupted while streaming council.");
    } finally {
      setIsStreaming(false);
    }
  };

  const handleResetToComposer = () => {
    clearTimer();
    queueRef.current = [];
    setQueueRemaining(0);
    setIsPlaying(false);
    setIsPaused(false);
    setSetup(null);
    setRound1({});
    setCruxes(null);
    setRound2({});
    setDraft(null);
    setRound3({});
    setVerdict(null);
    setActiveSpeech(null);
    setShowCruxOverlay(false);
    setThinkingSeats([]);
    setFeed([]);
    setCurrentRound(0);
    setPhaseLabel("Boardroom ready — bring a decision to convene the founders you choose");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleTabSwitch = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const dk = true;
  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: "boardroom", label: "Boardroom" },
    { id: "sessions", label: `Sessions${sessions.length ? ` (${sessions.length})` : ""}` },
    { id: "evals", label: "Trace & Evals" },
    { id: "settings", label: "Engine Settings" },
  ];

  return (
    <div className={`min-h-screen overflow-x-hidden ${dk ? "sabha-dark" : "bg-[#f6f3ec] text-[#191714]"}`}>
      {/* Calm 4-Link Top Navigation Bar */}
      <header className={`sticky top-0 z-40 border-b backdrop-blur-md ${dk ? "border-white/10 bg-[#0b0a09]/70" : "border-[#e7e2d7] bg-[#f6f3ec]/95"}`}>
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleTabSwitch("boardroom")}
            className="flex shrink-0 items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#171513] text-[#b89552] shadow-sm">
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="9" />
                <polygon points="12,5 17,12 12,19 7,12" />
              </svg>
            </span>
            <div>
              <div className={`font-editorial text-lg font-semibold leading-none tracking-tight ${dk ? "text-white" : "text-[#191714]"}`}>
                Sabha
              </div>
              <div className="text-[10px] font-medium tracking-wide text-[#878075]">
                FOUNDER BOARDROOM
              </div>
            </div>
          </button>

          {/* Desktop 4-Link Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabSwitch(item.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? dk ? "bg-white text-black" : "bg-[#191714] text-[#faf8f3]"
                      : dk ? "text-white/60 hover:bg-white/10 hover:text-white" : "text-[#57524a] hover:bg-[#eae4d8] hover:text-[#191714]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Actions: Cmd+K + Mobile Drawer Trigger */}
          <div className="flex items-center gap-2">
            <span className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] lg:inline-flex ${dk ? "border-white/10 bg-white/5 text-white/70" : "border-[#dfd8ca] bg-[#faf8f3] text-[#57524a]"}`}>
              <ShieldCheck className="h-3.5 w-3.5 text-[#267358]" />
              {providerConfig.provider === "auto"
                ? serverEngineLabel
                : providerConfig.provider === "local_analytical"
                  ? "Zero-Key Analytical"
                  : providerConfig.provider.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs ${dk ? "border-white/10 bg-white/5 text-white/70 hover:bg-white/10" : "border-[#dcd5c7] bg-white text-[#57524a] hover:border-[#b89552]"}`}
              aria-label="Open command palette"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded bg-[#f2eee5] px-1 font-mono text-[10px] text-[#878075] sm:inline">⌘K</kbd>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#dcd5c7] bg-white text-[#191714] md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#e7e2d7] bg-[#faf8f3] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabSwitch(item.id)}
                  className={`rounded-xl px-3.5 py-2.5 text-left text-sm font-medium ${
                    activeTab === item.id ? "bg-[#191714] text-white" : "text-[#57524a] hover:bg-[#ede8dd]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace Container */}
      <main className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 sm:py-8 sm:pb-24">
        {activeTab === "boardroom" && (
          <div className="space-y-6">
            {/* ---------- Lobby ---------- */}
            {!setup && (
              <div className="space-y-16 pb-6">
                <section className="grid items-center gap-10 pt-2 lg:grid-cols-[1.15fr_0.85fr]">
                  <div className="rise-in">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff7a59]" />
                      The boardroom for Indian founders
                    </span>
                    <h1 className="font-editorial text-gradient mt-5 text-[2.6rem] leading-[1.04] tracking-tight sm:text-6xl">
                      Put your hardest decision in front of seven minds.
                    </h1>
                    <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/65">
                      Six operators and investors argue it out, each in their own voice. A Contrarian attacks whatever wins. You get a verdict no single chatbot would give you.
                    </p>
                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <button type="button" onClick={() => document.getElementById("composer")?.scrollIntoView({ behavior: "smooth", block: "center" })} className="rounded-xl bg-[#ff7a59] px-6 py-3 text-sm font-semibold text-[#1b0e08] shadow-[0_10px_30px_-10px_rgba(255,122,89,0.8)] transition-all hover:-translate-y-0.5 hover:bg-[#ff8d70]">Start a debate</button>
                      <span className="text-xs text-white/45">Free · no sign-up</span>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-2.5 text-xs text-white/70">
                      {["3 rounds of live debate", "Under two minutes", "Ruin-risk guardrails in code", "Export as PDF"].map((t) => (
                        <span key={t} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">{t}</span>
                      ))}
                    </div>
                  </div>
                  <Constellation onSelect={(k) => setInspectSeat(k)} />
                </section>

                <section id="composer" className="mx-auto w-full max-w-3xl">
                  <DecisionComposer
                    prompt={prompt}
                    onPromptChange={setPrompt}
                    mode={mode}
                    onModeChange={setMode}
                    customWeights={customWeights}
                    onWeightChange={(s, w) => setCustomWeights((prev) => ({ ...prev, [s]: w }))}
                    onResetWeights={() => setCustomWeights({})}
                    room={room}
                    onRoomChange={setRoom}
                    isBusy={isStreaming}
                    onSubmit={handleConvene}
                  />
                </section>

                <section>
                  <div className="mb-5 flex items-end justify-between gap-3">
                    <h2 className="font-editorial text-2xl text-white sm:text-3xl">Meet the room</h2>
                    <span className="text-xs text-white/45">AI simulations from public work. Tap a seat to question them.</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {ADVISOR_SEATS.map((seat) => (
                      <button key={seat.key} type="button" onClick={() => setInspectSeat(seat.key)} className="glass group rounded-2xl p-4 text-left transition-transform hover:-translate-y-1" style={{ borderColor: `${seat.accentColor}33` }}>
                        <div className="flex items-center gap-3">
                          <SeatPortrait seat={seat} size={56} />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-white">{seat.name}</div>
                            <div className="truncate text-[11px] text-white/50">{seat.pillar}</div>
                          </div>
                        </div>
                        <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-white/60">{seat.coreQuestion}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {seat.signatureFrameworks.slice(0, 2).map((f) => (
                            <span key={f} className="rounded-full px-2 py-0.5 text-[10px]" style={{ background: `${seat.accentColor}1f`, color: seat.accentColor }}>{f}</span>
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="grid gap-3 sm:grid-cols-3">
                  {[
                    ["1", "Describe the decision", "Numbers in rupees, two or three options, your deadline. The Chair reads the figures and flags what is missing."],
                    ["2", "Watch them argue", "Openings, cross-examination, then a vote. After each round the Contrarian attacks the leading option."],
                    ["3", "Get a verdict you can act on", "A scored call, the strongest objection, dated next steps and kill criteria, as a PDF."],
                  ].map(([n, t, d]) => (
                    <div key={n} className="glass rounded-2xl p-5">
                      <span className="font-editorial text-3xl text-[#ff9e80]">{n}</span>
                      <h3 className="mt-2 text-sm font-semibold text-white">{t}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-white/55">{d}</p>
                    </div>
                  ))}
                </section>

                <SampleDebate />
                <Faq />
                <ClosingCta onStart={() => document.getElementById("composer")?.scrollIntoView({ behavior: "smooth", block: "center" })} />
              </div>
            )}

            {/* ---------- Debate ---------- */}
            {setup && (
              <>
                <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4">
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#ff9e80]">On the table · {setup.activeSeats.length} builders and the Contrarian</div>
                    <h1 className="font-editorial truncate text-2xl text-white">{setup.title}</h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {setup.options.map((o) => (
                      <span key={o.id} title={o.label} className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-white/75">
                        <strong className="font-mono text-[#ff9e80]">{o.id}</strong> <span className="hidden sm:inline">{o.label.slice(0, 34)}{o.label.length > 34 ? "…" : ""}</span>
                      </span>
                    ))}
                    <button type="button" onClick={handleResetToComposer} className="ml-1 rounded-lg border border-white/15 px-3 py-1 text-xs font-medium text-white/85 hover:bg-white/10">New</button>
                  </div>
                </div>

                {(setup.assumptions?.length > 0 || setup.questions?.length > 0) && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-white/60">
                    {setup.assumptions.map((a) => <p key={a}>Assumed: {a}</p>)}
                    {setup.questions.map((q) => <p key={q}>Missing: {q}</p>)}
                  </div>
                )}

                <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
                  <BoardroomStage
                    setup={setup}
                    phaseLabel={phaseLabel}
                    currentRound={currentRound}
                    activeSpeech={activeSpeech}
                    thinkingSeats={thinkingSeats}
                    round1={round1}
                    round2={round2}
                    round3={round3}
                    cruxes={cruxes}
                    showCruxOverlay={showCruxOverlay}
                    isStreaming={isStreaming}
                    isPlaying={isPlaying}
                    isPaused={isPaused}
                    speed={speed}
                    queueRemaining={queueRemaining}
                    hasVerdict={Boolean(verdict)}
                    onSelectSeat={(seat) => setInspectSeat(seat)}
                    onSpeedChange={setSpeed}
                    onTogglePause={handleTogglePause}
                    onSkipToEnd={handleSkipToEnd}
                    onNext={handleNext}
                    onReplay={() => {
                      if (activeSession) startReplaySession(activeSession, true);
                    }}
                  />

                  <aside aria-label="Live transcript" className="glass flex h-[520px] min-w-0 flex-col overflow-hidden rounded-3xl xl:sticky xl:top-20 xl:h-[calc(100vh-7rem)] xl:max-h-[780px]">
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">Live transcript</span>
                      <span className="font-mono text-[11px] text-white/40">{feed.length}</span>
                    </div>
                    <div ref={transcriptRef} className="scroll-dark flex-1 space-y-3 overflow-y-auto p-3">
                      {feed.length === 0 ? (
                        <p className="p-3 text-xs leading-relaxed text-white/45">Every call, rebuttal and vote lands here as it is said, so you can scroll back while the debate moves on.</p>
                      ) : (
                        [...feed].reverse().map((entry, i, arr) => {
                          const adv = SEAT_BY_KEY[entry.seat];
                          const newRound = i === 0 || arr[i - 1].round !== entry.round;
                          return (
                            <React.Fragment key={entry.id}>
                              {newRound && (
                                <div className="flex items-center gap-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                                  <span className="h-px flex-1 bg-white/10" />Round {entry.round}<span className="h-px flex-1 bg-white/10" />
                                </div>
                              )}
                              <button type="button" onClick={() => setInspectSeat(entry.seat)} className="rise-in flex w-full gap-2.5 text-left">
                                <SeatPortrait seat={adv} size={34} />
                                <span className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-white/[0.07] bg-white/[0.04] px-3 py-2 hover:border-white/20">
                                  <span className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold" style={{ color: adv.accentColor }}>{adv.shortName}</span>
                                    <span className="font-mono text-[10px] text-white/35">{entry.badge}</span>
                                  </span>
                                  <span className="mt-0.5 block text-[12.5px] leading-relaxed text-white/80">{entry.summary}</span>
                                </span>
                              </button>
                            </React.Fragment>
                          );
                        })
                      )}
                    </div>
                  </aside>
                </div>
              </>
            )}

            {/* ---------- Verdict ---------- */}
            {verdict && activeSession && (
              <div className="space-y-6 pt-2">
                <VerdictHero verdict={verdict} onDownloadPdf={() => exportVerdictPdf(activeSession)} onNewDecision={handleResetToComposer} />
                <div className="rounded-3xl bg-[#f6f3ec] p-4 text-[#191714] shadow-2xl sm:p-8">
                  <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#878075]">The full board resolution</p>
                  <VerdictDossier
                    session={activeSession}
                    onDownloadPdf={() => exportVerdictPdf(activeSession)}
                    onInspectSeat={(seat) => setInspectSeat(seat)}
                    onNewDecision={handleResetToComposer}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab !== "boardroom" && (
        <div className="rounded-3xl bg-[#f6f3ec] p-4 text-[#191714] shadow-2xl sm:p-8">
        {activeTab === "sessions" && (
          <SessionsArchiveView
            sessions={sessions}
            onOpenSession={(ses, replay) => startReplaySession(ses, replay)}
            onDownloadPdf={(ses) => exportVerdictPdf(ses)}
            onDeleteSession={(id) => {
              setSessions((prev) => {
                const next = prev.filter((x) => x.id !== id);
                try {
                  localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(next));
                } catch {
                  // ignore
                }
                return next;
              });
              showToast("Session removed from archive.");
            }}
            onImportSession={(ses) => {
              persistSession(ses);
              showToast(`Imported "${ses.setup.title}".`);
            }}
            onGoToBoardroom={() => handleTabSwitch("boardroom")}
          />
        )}

        {activeTab === "evals" && (
          <TraceAndEvalsView activeSession={activeSession} evalReport={evalReport} />
        )}

        {activeTab === "settings" && (
          <SettingsView
            providerConfig={providerConfig}
            onProviderChange={setProviderConfig}
            customWeights={customWeights}
            onWeightChange={(s, w) => setCustomWeights((prev) => ({ ...prev, [s]: w }))}
            onResetWeights={() => setCustomWeights({})}
            onImportConfig={(cfg) => {
              if (cfg.providerConfig) setProviderConfig(cfg.providerConfig);
              if (cfg.customWeights) setCustomWeights(cfg.customWeights);
            }}
          />
        )}
        </div>
        )}
      </main>

      <footer className="mx-auto mt-10 max-w-7xl border-t border-white/10 px-4 pb-10 pt-6 text-center text-xs leading-relaxed text-white/40 sm:px-6">
        <p>{DISCLAIMER_OPEN}</p>
        <p className="mt-1">{DISCLAIMER_CLOSE} Free for personal use; never use a seat to endorse or advertise anything.</p>
      </footer>

      {/* Seat Full Dossier & Live Consult Drawer */}
      <SeatDossierModal
        seatKey={inspectSeat}
        onClose={() => setInspectSeat(null)}
        round1={inspectSeat ? round1[inspectSeat] : undefined}
        round2={inspectSeat ? round2[inspectSeat] : undefined}
        round3={inspectSeat ? round3[inspectSeat] : undefined}
        weight={inspectSeat ? setup?.weights[inspectSeat]?.weight : undefined}
        decisionContext={setup?.brief || prompt}
        providerConfig={providerConfig}
      />

      {/* Command Palette (Cmd+K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={handleTabSwitch}
        onInspectSeat={(s) => setInspectSeat(s)}
        onLoadScenario={(p) => {
          handleResetToComposer();
          setPrompt(p);
        }}
        canExportPdf={Boolean(activeSession?.verdict)}
        onExportPdf={() => {
          if (activeSession) exportVerdictPdf(activeSession);
        }}
        sessions={sessions}
        onLoadSession={(s) => startReplaySession(s, false)}
      />

      {/* Fixed Transient Status Toast (never triggers layout shift) */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-[#3a342e] bg-[#191714] px-4 py-2.5 text-xs font-medium text-[#faf8f3] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
