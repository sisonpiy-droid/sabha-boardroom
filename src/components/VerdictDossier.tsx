"use client";

import React from "react";
import {
  FileDown,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  MessageSquare,
  Flame,
  Target,
  CalendarClock,
  Scale,
} from "lucide-react";
import { SEAT_BY_KEY } from "@/lib/seats";
import type { CouncilSession, SeatKey, VerdictBand } from "@/lib/types";

interface VerdictDossierProps {
  session: CouncilSession;
  onDownloadPdf: () => void;
  onInspectSeat: (seat: SeatKey) => void;
  onNewDecision: () => void;
}

const BAND_STYLES: Record<VerdictBand, { bg: string; text: string; border: string }> = {
  GO: { bg: "bg-[#eaf5f0]", text: "text-[#1f624a]", border: "border-[#b5ddc9]" },
  "GO WITH CONDITIONS": { bg: "bg-[#fbf3e4]", text: "text-[#925f16]", border: "border-[#e8cf9b]" },
  RESHAPE: { bg: "bg-[#fbf0ea]", text: "text-[#a64222]", border: "border-[#ebbda8]" },
  WAIT: { bg: "bg-[#f2efe9]", text: "text-[#57524a]", border: "border-[#d5cec0]" },
  "DO NOT PROCEED": { bg: "bg-[#fbece9]", text: "text-[#9d2c21]", border: "border-[#e9b6b0]" },
};

export function VerdictDossier({
  session,
  onDownloadPdf,
  onInspectSeat,
  onNewDecision,
}: VerdictDossierProps) {
  const v = session.verdict;
  if (!v) return null;

  const bandStyle = BAND_STYLES[v.band];
  const dissenter = SEAT_BY_KEY[v.minorityDissent.seat];

  // Radar geometry (normalized 0..10 per active pillar, max radius 84)
  const radarSize = 230;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const maxR = 82;
  const nAxes = v.pillarScorecard.length;

  const radarPoint = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / nAxes - Math.PI / 2;
    const r = (Math.max(0, Math.min(10, val)) / 10) * maxR;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  const polygonPoints = v.pillarScorecard
    .map((p, i) => {
      const pt = radarPoint(i, p.score);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(" ");

  // Round convergence SVG chart
  const chartW = 360;
  const chartH = 152;
  const padL = 34;
  const padR = 34;
  const padT = 16;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const rounds = v.roundScoreHistory;
  const optionIds = v.optionScores.map((o) => o.optionId);
  const optColors = ["#c25934", "#267358", "#2b5f9e", "#878075"];

  return (
    <section aria-label="Executive Board Resolution" className="animate-settle space-y-6">
      {/* Top Executive Verdict Card */}
      <div className="card-elevated rounded-2xl p-5 sm:p-7">
        {/* Row 1: Eyebrow + Grouped Action Bar (never competes horizontally with long editorial title) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece7dc] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${bandStyle.bg} ${bandStyle.text} ${bandStyle.border}`}
            >
              {v.band}
            </span>
            <span className="font-mono-num rounded-full border border-[#e7e2d7] bg-[#f6f3ec] px-2.5 py-1 text-xs font-medium text-[#57524a]">
              Option {v.recommendedOptionId} · {v.optionScores.find((o) => o.optionId === v.recommendedOptionId)?.score.toFixed(1)}/10
            </span>
            <span className="rounded-full border border-[#e7e2d7] bg-[#faf8f3] px-2.5 py-1 text-xs text-[#57524a]">
              {session.setup.engineMode === "LIVE_LLM" ? "Live LLM" : "Analytical Engine"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#c25934] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#ab4b29]"
            >
              <FileDown className="h-3.5 w-3.5" /> Download Verdict PDF
            </button>
            <button
              type="button"
              onClick={onNewDecision}
              className="rounded-xl border border-[#d5cec0] bg-[#faf8f3] px-3.5 py-2 text-xs font-medium text-[#191714] hover:bg-[#ede8dd]"
            >
              New Decision
            </button>
          </div>
        </div>

        {/* Row 2: Full-width Editorial Title & Executive Call */}
        <div className="mt-5">
          <h2 className="font-editorial text-2xl font-medium leading-tight text-[#191714] sm:text-3xl">
            {session.setup.title}
          </h2>
          <p className="mt-2.5 max-w-4xl text-base leading-relaxed text-[#38342e]">{v.call}</p>
        </div>

        {/* Key Calibration Metrics Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card-ivory rounded-xl p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[#878075]">Council Confidence</div>
            <div className="font-editorial font-mono-num mt-1 text-2xl font-medium text-[#191714]">
              {v.councilConfidence}
              <span className="text-sm text-[#878075]"> / 10</span>
            </div>
          </div>
          <div className="card-ivory rounded-xl p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[#878075]">Advisor Spread</div>
            <div className="font-editorial font-mono-num mt-1 text-2xl font-medium text-[#191714]">
              {v.spread.toFixed(1)}
              <span className="text-sm text-[#878075]"> pts</span>
            </div>
          </div>
          <div className="card-ivory rounded-xl p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[#878075]">
              {v.resolutionSupport !== null ? "Resolution Support" : "Active Council"}
            </div>
            <div className="font-editorial font-mono-num mt-1 text-2xl font-medium text-[#191714]">
              {v.resolutionSupport !== null ? (
                <>
                  {v.resolutionSupport.toFixed(1)}
                  <span className="text-sm text-[#878075]"> / 10</span>
                </>
              ) : (
                <>
                  {session.setup.activeSeats.length}
                  <span className="text-sm text-[#878075]"> seats</span>
                </>
              )}
            </div>
          </div>
          <div className="card-ivory rounded-xl p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[#878075]">Final Ballots</div>
            <div className="font-mono-num mt-1.5 text-xs font-medium text-[#191714]">
              {v.votes.endorse + v.votes.amend + v.votes.dissent > 0 ? (
                <span>
                  <span className="text-[#267358]">{v.votes.endorse} Endorse</span> ·{" "}
                  <span className="text-[#925f16]">{v.votes.amend} Amend</span> ·{" "}
                  <span className="text-[#b83b2e]">{v.votes.dissent} Dissent</span>
                </span>
              ) : (
                <span className="text-[#57524a]">Quick 2-round resolution</span>
              )}
            </div>
          </div>
        </div>

        {/* Deterministic Guardrail Overrides (if any fired) */}
        {v.overrides.length > 0 && (
          <div className="mt-5 space-y-2">
            {v.overrides.map((ov) => (
              <div
                key={ov.code}
                className="flex items-start gap-3 rounded-xl border border-[#e9b6b0] bg-[#fbece9]/70 px-4 py-3"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#b83b2e]" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#8f261c]">{ov.title}</span>
                    <span className="font-mono text-[10px] uppercase text-[#a64222]">{ov.code}</span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#5c2b24]">{ov.detail}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Row 2: Option Scoring Breakdown + Round Convergence Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-elevated min-w-0 rounded-2xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-editorial text-xl font-medium text-[#191714]">Weighted Option Scores</h3>
            <span className="inline-flex items-center gap-1 text-xs text-[#878075]">
              <Scale className="h-3.5 w-3.5" /> Auditable weighted math
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {v.optionScores.map((opt) => {
              const isWinner = opt.optionId === v.recommendedOptionId;
              const pct = Math.max(4, Math.min(100, opt.score * 10));
              return (
                <div key={opt.optionId} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="min-w-0 text-sm font-medium text-[#191714]">
                      <span
                        className={`mr-2 inline-flex h-5 w-5 items-center justify-center rounded-md font-mono text-xs font-bold ${
                          isWinner ? "bg-[#c25934] text-white" : "bg-[#ede8dd] text-[#57524a]"
                        }`}
                      >
                        {opt.optionId}
                      </span>
                      <span className={isWinner ? "font-semibold" : ""}>{opt.label}</span>
                    </div>
                    <span className="font-mono-num shrink-0 text-sm font-semibold text-[#191714]">
                      {opt.score.toFixed(1)}
                      <span className="text-xs font-normal text-[#878075]">/10</span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ede8dd]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isWinner ? "#c25934" : "#878075",
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10.5px] text-[#878075]">
                    <span className="truncate">{opt.formula}</span>
                    <span>
                      Range {opt.minScore.toFixed(1)}–{opt.maxScore.toFixed(1)} (spread {opt.spread.toFixed(1)})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Convergence Line Chart across Rounds */}
        <div className="card-elevated min-w-0 rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-xl font-medium text-[#191714]">Score Trajectory</h3>
            <span className="font-mono text-[11px] text-[#878075]">R1 → R{rounds.length}</span>
          </div>
          <p className="mt-1 text-xs text-[#57524a]">
            How weighted option scores moved as seats cross-examined assumptions.
          </p>

          <div className="mt-3 overflow-hidden">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-auto w-full" role="img" aria-label="Option score trajectory across rounds">
              {[2, 4, 6, 8, 10].map((tick) => {
                const y = padT + plotH - (tick / 10) * plotH;
                return (
                  <g key={tick}>
                    <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#ebe6db" strokeWidth="1" />
                    <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="9.5" fill="#878075" fontFamily="monospace">
                      {tick}
                    </text>
                  </g>
                );
              })}

              {rounds.map((r, i) => {
                const x = padL + (rounds.length === 1 ? plotW / 2 : (i / (rounds.length - 1)) * plotW);
                return (
                  <text key={r.round} x={x} y={chartH - 6} textAnchor="middle" fontSize="10" fill="#57524a">
                    Round {r.round}
                  </text>
                );
              })}

              {optionIds.map((optId, idx) => {
                const pts = rounds.map((r, i) => {
                  const x = padL + (rounds.length === 1 ? plotW / 2 : (i / (rounds.length - 1)) * plotW);
                  const val = r.scoresByOption[optId] ?? 0;
                  const y = padT + plotH - (val / 10) * plotH;
                  return { x, y, val };
                });
                const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
                const color = optColors[idx % optColors.length];
                const isWinner = optId === v.recommendedOptionId;
                return (
                  <g key={optId}>
                    <path
                      d={d}
                      fill="none"
                      stroke={color}
                      strokeWidth={isWinner ? 2.6 : 1.6}
                      strokeDasharray={isWinner ? undefined : "4 3"}
                    />
                    {pts.map((p, i) => (
                      <circle key={i} cx={p.x} cy={p.y} r={isWinner ? 3.8 : 2.8} fill={color} />
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#57524a]">
            {optionIds.map((id, idx) => (
              <span key={id} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: optColors[idx % optColors.length] }} />
                Option {id}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: 7-Pillar Scorecard Radar + Seat Drill-down Matrix */}
      <div className="card-elevated rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-editorial text-xl font-medium text-[#191714]">Pillar Scorecard &amp; Risk Radar</h3>
            <p className="text-xs text-[#57524a]">
              Every advisor scores the recommended option strictly from their domain. Click any row to inspect cards or ask a follow-up.
            </p>
          </div>
          {v.remediations.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fbece9] px-3 py-1 text-xs font-semibold text-[#9d2c21]">
              <AlertTriangle className="h-3.5 w-3.5" /> {v.remediations.length} pillar remediation(s) required
            </span>
          )}
        </div>

        <div className="mt-5 grid items-center gap-6 lg:grid-cols-12">
          {/* Normalized Multi-Axis Radar Polygon */}
          <div className="flex justify-center lg:col-span-4">
            <svg viewBox={`0 0 ${radarSize} ${radarSize}`} className="h-[224px] w-[224px]" role="img" aria-label="Pillar radar chart">
              {[2.5, 5, 7.5, 10].map((level) => {
                const ring = v.pillarScorecard
                  .map((_, i) => {
                    const p = radarPoint(i, level);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(" ");
                return <polygon key={level} points={ring} fill="none" stroke="#e4ded2" strokeWidth="1" />;
              })}
              {v.pillarScorecard.map((p, i) => {
                const end = radarPoint(i, 10);
                const lbl = radarPoint(i, 11.8);
                const adv = SEAT_BY_KEY[p.seat];
                return (
                  <g key={p.seat}>
                    <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#ebe6db" strokeWidth="1" />
                    <text
                      x={lbl.x}
                      y={lbl.y + 3}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fill={p.needsFix ? "#b83b2e" : "#57524a"}
                    >
                      {adv.shortName}
                    </text>
                  </g>
                );
              })}
              <polygon
                points={polygonPoints}
                fill="#c25934"
                fillOpacity="0.18"
                stroke="#c25934"
                strokeWidth="2"
              />
              {v.pillarScorecard.map((p, i) => {
                const pt = radarPoint(i, p.score);
                return (
                  <circle
                    key={p.seat}
                    cx={pt.x}
                    cy={pt.y}
                    r="3.5"
                    fill={p.needsFix ? "#b83b2e" : SEAT_BY_KEY[p.seat].accentColor}
                  />
                );
              })}
            </svg>
          </div>

          {/* Interactive Pillar Matrix */}
          <div className="min-w-0 space-y-2 lg:col-span-8">
            {v.pillarScorecard.map((p) => {
              const adv = SEAT_BY_KEY[p.seat];
              return (
                <button
                  key={p.seat}
                  type="button"
                  onClick={() => onInspectSeat(p.seat)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#ece7dc] bg-[#faf8f3] px-3.5 py-2.5 text-left transition-colors hover:border-[#c25934]/50 hover:bg-white"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: adv.accentColor }}
                    >
                      {adv.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#191714]">{adv.name}</span>
                        <span className="hidden rounded bg-[#ede8dd] px-1.5 py-0.5 font-mono text-[10px] text-[#57524a] sm:inline">
                          {p.weight}x weight
                        </span>
                      </div>
                      <div className="truncate text-xs text-[#57524a]">{p.dimension}</div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    {p.ruinRisk !== "none" && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          p.ruinRisk === "likely"
                            ? "bg-[#fbece9] text-[#9d2c21]"
                            : "bg-[#fbf3e4] text-[#925f16]"
                        }`}
                      >
                        Ruin: {p.ruinRisk}
                      </span>
                    )}
                    <span
                      className={`font-mono-num text-sm font-bold ${
                        p.needsFix ? "text-[#b83b2e]" : "text-[#191714]"
                      }`}
                    >
                      {p.score.toFixed(1)}/10
                    </span>
                    <MessageSquare className="h-3.5 w-3.5 text-[#878075]" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 4: Arguments That Carried + Strongest Minority Dissent */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-elevated min-w-0 rounded-2xl p-5 lg:col-span-7">
          <h3 className="font-editorial text-xl font-medium text-[#191714]">Arguments That Carried the Room</h3>
          <div className="mt-4 space-y-3">
            {v.carryingArguments.map((arg, idx) => {
              const adv = SEAT_BY_KEY[arg.seat];
              return (
                <div key={idx} className="card-ivory rounded-xl p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#191714]">{adv.name}</span>
                    <span className="rounded-full bg-[#ede8dd] px-2.5 py-0.5 text-[10.5px] font-medium text-[#57524a]">
                      {arg.framework}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#38342e]">{arg.point}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-elevated min-w-0 rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-editorial text-xl font-medium text-[#191714]">Strongest Minority Dissent</h3>
            <Flame className="h-4 w-4 text-[#c25934]" />
          </div>
          <div className="mt-4 rounded-xl border border-[#ebbda8] bg-[#fbf0ea]/65 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#191714]">{dissenter.name}</span>
              <span className="text-[11px] text-[#8f3c1e]">{dissenter.pillar}</span>
            </div>
            <blockquote className="font-editorial mt-2 text-base italic leading-relaxed text-[#2a1f1a]">
              &ldquo;{v.minorityDissent.quote}&rdquo;
            </blockquote>
            <div className="mt-3 border-t border-[#e8cbbd] pt-2.5 text-xs text-[#5c392c]">
              <span className="font-semibold">What would flip this dissent: </span>
              {v.minorityDissent.whatWouldHaveToBeTrue}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onInspectSeat(dissenter.key)}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#d5cec0] bg-[#faf8f3] px-3.5 py-2 text-xs font-medium text-[#191714] hover:bg-[#ede8dd]"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#c25934]" /> Interrogate {dissenter.shortName} Directly
          </button>
        </div>
      </div>

      {/* Row 5: Conditions, Cheapest Reversible Test, Kill Criteria & Dated Next Steps */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-elevated min-w-0 rounded-2xl p-5 lg:col-span-6">
          <h3 className="font-editorial text-xl font-medium text-[#191714]">Conditions &amp; Safety Gates</h3>
          <ul className="mt-3 space-y-2">
            {v.conditions.map((cond, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-[#38342e]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#267358]" />
                <span>{cond}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2.5 border-t border-[#ece7dc] pt-4">
            <div className="rounded-xl border border-[#d6e7df] bg-[#eaf5f0]/60 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1f624a]">
                <Target className="h-3.5 w-3.5" /> Cheapest Reversible Test
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#254438]">{v.cheapestTest}</p>
            </div>
            <div className="rounded-xl border border-[#e9b6b0] bg-[#fbece9]/60 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#9d2c21]">
                <AlertTriangle className="h-3.5 w-3.5" /> Hard Kill Criteria
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5c251f]">{v.killCriteria}</p>
            </div>
          </div>
        </div>

        <div className="card-elevated min-w-0 rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-xl font-medium text-[#191714]">Execution Roadmap</h3>
            <CalendarClock className="h-4 w-4 text-[#878075]" />
          </div>
          <div className="mt-4 space-y-3">
            {v.nextSteps.map((step, i) => {
              const owner = SEAT_BY_KEY[step.ownerPillar];
              return (
                <div key={i} className="card-ivory rounded-xl p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#c25934]">{step.when}</span>
                    <span className="text-[11px] font-medium text-[#57524a]">Owner: {owner.pillar}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[#2e2b26]">{step.action}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-[#878075]">
            <strong className="font-semibold text-[#57524a]">Revisit Trigger:</strong> {v.revisitTrigger}
          </p>
        </div>
      </div>
      {v.contrarian && (
        <div className="card-elevated rounded-2xl border-l-4 p-5" style={{ borderLeftColor: SEAT_BY_KEY.contrarian.accentColor }}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#867f74]">The Contrarian · {SEAT_BY_KEY.contrarian.name}</p>
          <p className="mt-2 text-sm font-medium text-[#191714]">{v.contrarian.strongestObjection}</p>
          <ul className="mt-3 space-y-1.5 text-xs text-[#3e3a34]">
            {v.contrarian.attacks.map((a) => (
              <li key={a.target}>
                <strong>{SEAT_BY_KEY[a.target].shortName}:</strong> {a.weakestAssumption} {a.challenge}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[#57524a]">What would prove the room wrong: {v.contrarian.wouldProveRoomWrong}</p>
        </div>
      )}
      <p className="text-center text-xs text-[#867f74]">{v.disclaimer}</p>
    </section>
  );
}
