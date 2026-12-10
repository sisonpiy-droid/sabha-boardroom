"use client";

import React, { useState } from "react";
import { CheckCircle2, ShieldAlert, Cpu, Clock, Layers } from "lucide-react";
import type { CouncilSession, EvalBenchmarkReport, TraceSpan } from "@/lib/types";

interface TraceAndEvalsViewProps {
  activeSession: CouncilSession | null;
  evalReport: EvalBenchmarkReport;
}

const DAG_NODES: Array<{
  id: TraceSpan["stage"];
  label: string;
  sub: string;
  kind: "code" | "agent" | "guardrail";
  x: number;
  y: number;
  w: number;
  h: number;
}> = [
  { id: "chair_intake", label: "01. INR Brief Parser", sub: "Deterministic regex + weights", kind: "code", x: 24, y: 84, w: 148, h: 64 },
  { id: "round_1_openings", label: "02. Round 1 Fan-Out", sub: "7 parallel isolated seats", kind: "agent", x: 208, y: 24, w: 156, h: 64 },
  { id: "chair_cruxes", label: "03. Fault-Line & Unanimity", sub: "Anti-groupthink gate", kind: "guardrail", x: 208, y: 144, w: 156, h: 64 },
  { id: "round_2_debate", label: "04. Round 2 Cross-Exam", sub: "Rebuttals + concessions", kind: "agent", x: 404, y: 84, w: 160, h: 64 },
  { id: "chair_draft", label: "05. Draft Resolution", sub: "Checkable milestones", kind: "code", x: 604, y: 24, w: 152, h: 64 },
  { id: "round_3_vote", label: "06. Round 3 Ballots", sub: "Endorse / Amend / Dissent", kind: "agent", x: 604, y: 144, w: 152, h: 64 },
  { id: "chair_verdict", label: "07. Weighted Verdict", sub: "Ruin-Risk & Door overrides", kind: "guardrail", x: 794, y: 84, w: 162, h: 64 },
];

const KIND_STYLE = {
  code: { fill: "#132924", stroke: "#34d399", badge: "CODE (NO LLM)" },
  agent: { fill: "#2a1b1e", stroke: "#f08c6c", badge: "MULTI-AGENT" },
  guardrail: { fill: "#2a2012", stroke: "#eab308", badge: "HARD GUARDRAIL" },
};

export function TraceAndEvalsView({ activeSession, evalReport }: TraceAndEvalsViewProps) {
  const [selectedStage, setSelectedStage] = useState<TraceSpan["stage"]>("chair_verdict");

  const spans = activeSession?.spans ?? [];
  const selectedSpan = spans.find((s) => s.stage === selectedStage) ?? null;
  const totalMs = Math.max(1, activeSession?.totalDurationMs ?? 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-medium uppercase tracking-wider text-[#c25934]">
            Architecture &amp; Verification
          </span>
          <h2 className="font-editorial mt-1 text-2xl font-medium text-[#191714] sm:text-3xl">
            Multi-Agent Execution Trace &amp; Adversarial Evals
          </h2>
          <p className="mt-1 text-sm text-[#57524a]">
            Inspect how Sabha isolates deterministic scoring and ruin-risk vetoes from agent prose, plus measured ablation results across 8 Indian founder traps.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs text-[#57524a]">
          <span className="rounded-lg border border-[#e7e2d7] bg-white px-2.5 py-1">
            Engine v{evalReport.engineVersion}
          </span>
          {activeSession && (
            <span className="rounded-lg border border-[#e7e2d7] bg-white px-2.5 py-1">
              Trace {activeSession.traceId}
            </span>
          )}
        </div>
      </div>

      {/* Interactive 7-Stage Multi-Agent DAG (dark high-contrast schematic container) */}
      <div className="overflow-hidden rounded-2xl border border-[#2d2823] bg-[#0f1115] p-5 text-[#f3efe6] shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232730] pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#f08c6c]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#e2ddd3]">
              7-Stage Deliberation DAG (Click any stage to inspect span telemetry)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10.5px]">
            <span className="inline-flex items-center gap-1.5 text-[#34d399]">
              <span className="h-2 w-2 rounded-full bg-[#34d399]" /> Code (No LLM)
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#f08c6c]">
              <span className="h-2 w-2 rounded-full bg-[#f08c6c]" /> Parallel Agent Seats
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#eab308]">
              <span className="h-2 w-2 rounded-full bg-[#eab308]" /> Deterministic Override Gate
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <svg viewBox="0 0 980 232" className="min-w-[740px] w-full" role="img" aria-label="7-Stage Sabha DAG">
            <defs>
              <marker id="dag-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
              </marker>
            </defs>

            {/* Connector Paths */}
            <g stroke="#475569" strokeWidth="1.6" fill="none" markerEnd="url(#dag-arrow)">
              <path d="M 172 116 L 190 116 L 190 56 L 205 56" />
              <path d="M 286 88 L 286 141" />
              <path d="M 364 176 L 384 176 L 384 116 L 401 116" />
              <path d="M 564 116 L 584 116 L 584 56 L 601 56" />
              <path d="M 680 88 L 680 141" />
              <path d="M 756 176 L 775 176 L 775 116 L 791 116" />
            </g>

            {DAG_NODES.map((node) => {
              const st = KIND_STYLE[node.kind];
              const isSelected = selectedStage === node.id;
              const liveSpan = spans.find((s) => s.stage === node.id);
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedStage(node.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx="8"
                    fill="#0b0d11"
                  />
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx="8"
                    fill={st.fill}
                    stroke={isSelected ? "#ffffff" : st.stroke}
                    strokeWidth={isSelected ? 2.2 : 1.4}
                  />
                  <text x={node.x + 10} y={node.y + 18} fontSize="8.5" fontFamily="monospace" fill={st.stroke} fontWeight="600">
                    {st.badge}
                  </text>
                  <text x={node.x + 10} y={node.y + 36} fontSize="11" fontFamily="sans-serif" fill="#f8fafc" fontWeight="600">
                    {node.label}
                  </text>
                  <text x={node.x + 10} y={node.y + 52} fontSize="9.5" fontFamily="sans-serif" fill="#94a3b8">
                    {liveSpan ? `${liveSpan.durationMs}ms · ${liveSpan.status}` : node.sub}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Stage Inspector */}
        <div className="mt-4 rounded-xl border border-[#232730] bg-[#14171f] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-[#f08c6c]">
              Stage Inspector: {selectedStage}
            </span>
            {selectedSpan ? (
              <span className="font-mono text-[11px] text-[#94a3b8]">
                {selectedSpan.durationMs}ms · {selectedSpan.engineMode} · {selectedSpan.tokensEstimated} est. tokens
              </span>
            ) : (
              <span className="text-[11px] text-[#94a3b8]">Convene a council in Boardroom to inspect live span payloads</span>
            )}
          </div>
          {selectedSpan ? (
            <div className="mt-2 space-y-2">
              <p className="text-xs text-[#e2e8f0]">{selectedSpan.summary}</p>
              {selectedSpan.metadata && (
                <pre className="overflow-x-auto rounded-lg bg-[#090b0f] p-3 font-mono text-[11px] text-[#93c5fd]">
                  {JSON.stringify(selectedSpan.metadata, null, 2)}
                </pre>
              )}
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-[#94a3b8]">
              Every stage emits typed NDJSON events and structured OpenTelemetry-style spans. Deterministic code gates run outside LLM control so ruin-risk vetoes and weighted math cannot be hallucinated.
            </p>
          )}
        </div>
      </div>

      {/* Live Span Waterfall (if a session has been run) */}
      {spans.length > 0 && (
        <div className="card-elevated rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#c25934]" />
              <h3 className="font-editorial text-xl font-medium text-[#191714]">Execution Span Waterfall</h3>
            </div>
            <span className="font-mono text-xs text-[#57524a]">Total {totalMs} ms</span>
          </div>
          <div className="mt-4 space-y-2.5">
            {spans.map((span) => {
              const leftPct = Math.min(92, (span.startMs / totalMs) * 100);
              const widthPct = Math.max(4, Math.min(100 - leftPct, (span.durationMs / totalMs) * 100));
              return (
                <button
                  key={span.id}
                  type="button"
                  onClick={() => setSelectedStage(span.stage)}
                  className="grid w-full grid-cols-12 items-center gap-3 rounded-xl border border-[#ece7dc] bg-[#faf8f3] px-3 py-2 text-left transition-colors hover:border-[#c25934]/50"
                >
                  <div className="col-span-5 min-w-0 sm:col-span-4">
                    <div className="truncate text-xs font-semibold text-[#191714]">{span.label}</div>
                    <div className="truncate font-mono text-[10px] text-[#878075]">{span.engineMode}</div>
                  </div>
                  <div className="col-span-5 sm:col-span-6">
                    <div className="relative h-2.5 w-full rounded-full bg-[#e7e2d7]">
                      <div
                        className="absolute top-0 h-full rounded-full"
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor:
                            span.status === "override_triggered"
                              ? "#b83b2e"
                              : span.engineMode === "DETERMINISTIC_CODE"
                                ? "#267358"
                                : "#c25934",
                        }}
                      />
                    </div>
                  </div>
                  <div className="col-span-2 text-right font-mono text-[11px] font-medium text-[#57524a]">
                    {span.durationMs}ms
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Measured 8-Scenario Adversarial Evaluation Benchmark */}
      <div className="card-elevated rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#267358]" />
              <h3 className="font-editorial text-xl font-medium text-[#191714]">
                Adversarial Indian Founder Benchmark (`npm run eval`)
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#57524a]">
              Reproducible 8-scenario test harness measuring trap-detection lift over a naive single-agent prompt. Source: <code className="font-mono">src/data/eval-results.json</code>.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b5ddc9] bg-[#eaf5f0] px-3 py-1 text-xs font-bold text-[#1f624a]">
            <CheckCircle2 className="h-3.5 w-3.5" /> {evalReport.passedScenarios}/{evalReport.totalScenarios} Passed ({evalReport.passRatePct}%)
          </span>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card-ivory rounded-xl p-3.5">
            <div className="text-[11px] uppercase tracking-wide text-[#878075]">Single-Agent Catch Rate</div>
            <div className="font-editorial font-mono-num mt-1 text-2xl font-medium text-[#878075]">
              {evalReport.singleAgentTrapCatchPct}%
            </div>
          </div>
          <div className="card-ivory rounded-xl p-3.5">
            <div className="text-[11px] uppercase tracking-wide text-[#878075]">Sabha 7-Seat Catch Rate</div>
            <div className="font-editorial font-mono-num mt-1 text-2xl font-medium text-[#267358]">
              {evalReport.sabhaTrapCatchPct}%
            </div>
          </div>
          <div className="card-ivory rounded-xl p-3.5">
            <div className="text-[11px] uppercase tracking-wide text-[#878075]">Ruin-Risk Veto Accuracy</div>
            <div className="font-editorial font-mono-num mt-1 text-2xl font-medium text-[#c25934]">
              {evalReport.ruinVetoAccuracyPct}%
            </div>
          </div>
          <div className="card-ivory rounded-xl p-3.5">
            <div className="text-[11px] uppercase tracking-wide text-[#878075]">Avg Deterministic Latency</div>
            <div className="font-editorial font-mono-num mt-1 text-2xl font-medium text-[#191714]">
              {evalReport.avgLatencyMs} ms
            </div>
          </div>
        </div>

        {/* Visual Comparison Bar */}
        <div className="mt-5 rounded-xl border border-[#ece7dc] bg-[#faf8f3] p-4">
          <div className="text-xs font-semibold text-[#191714]">Ablation Lift: Decision Trap Detection</div>
          <div className="mt-3 space-y-2.5">
            <div>
              <div className="flex justify-between text-xs text-[#57524a]">
                <span>Single-Pass Prompt Baseline</span>
                <span className="font-mono font-semibold">{evalReport.singleAgentTrapCatchPct}%</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#e7e2d7]">
                <div className="h-full rounded-full bg-[#a8a095]" style={{ width: `${evalReport.singleAgentTrapCatchPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-[#191714]">
                <span>Sabha 7-Seat Council + Hard Guardrails</span>
                <span className="font-mono text-[#267358]">{evalReport.sabhaTrapCatchPct}%</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#e7e2d7]">
                <div className="h-full rounded-full bg-[#267358]" style={{ width: `${evalReport.sabhaTrapCatchPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Scenario Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#e7e2d7] text-[11px] uppercase tracking-wide text-[#878075]">
                <th className="py-2.5 pr-3">Scenario</th>
                <th className="py-2.5 pr-3">Trap Tested</th>
                <th className="py-2.5 pr-3">Baseline</th>
                <th className="py-2.5 pr-3">Sabha Verdict</th>
                <th className="py-2.5 pr-3">Guardrails</th>
                <th className="py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeae0]">
              {evalReport.scenarios.map((sc) => (
                <tr key={sc.id} className="hover:bg-[#faf8f3]">
                  <td className="py-3 pr-3 font-medium text-[#191714]">{sc.name}</td>
                  <td className="py-3 pr-3 text-[#57524a]">{sc.trapType}</td>
                  <td className="py-3 pr-3 font-mono text-[11px] text-[#878075]">
                    {sc.singleAgentBaselineBand} ({sc.singleAgentCaughtTrap ? "Caught" : "Missed"})
                  </td>
                  <td className="py-3 pr-3 font-semibold text-[#191714]">
                    {sc.sabhaBand} <span className="font-mono font-normal text-[#57524a]">(Opt {sc.sabhaRecommendedOption})</span>
                  </td>
                  <td className="py-3 pr-3">
                    {sc.overridesTriggered.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {sc.overridesTriggered.map((code) => (
                          <span
                            key={code}
                            className="inline-flex items-center gap-1 rounded bg-[#fbf0ea] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#a64222]"
                          >
                            <ShieldAlert className="h-2.5 w-2.5" /> {code}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[#878075]">Weighted Clean</span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[10.5px] font-bold ${
                        sc.passed ? "bg-[#eaf5f0] text-[#1f624a]" : "bg-[#fbece9] text-[#9d2c21]"
                      }`}
                    >
                      {sc.passed ? "PASS" : "FAIL"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
