import { SEAT_BY_KEY } from "./seats";
import type {
  DecisionOption,
  OptionScoreSummary,
  OverrideNotice,
  PillarRemediation,
  Round1Card,
  Round2Card,
  Round3Card,
  SeatKey,
  SeatWeight,
  VerdictBand,
} from "./types";

export function bandForScore(score: number): VerdictBand {
  if (score >= 7.5) return "GO";
  if (score >= 6.0) return "GO WITH CONDITIONS";
  if (score >= 4.5) return "RESHAPE";
  return "DO NOT PROCEED";
}

export function clampScore(value: number, min = 0, max = 10): number {
  return Math.round(Math.max(min, Math.min(max, value)) * 10) / 10;
}

export function computeWeightedOptionScores(
  activeSeats: SeatKey[],
  cards: Partial<Record<SeatKey, { optionScores: Record<string, number> }>>,
  weights: Record<SeatKey, SeatWeight>,
  options: DecisionOption[],
): OptionScoreSummary[] {
  return options.map((opt) => {
    let weightedSum = 0;
    let totalWeight = 0;
    const parts: string[] = [];
    const rawValues: number[] = [];

    for (const seat of activeSeats) {
      const card = cards[seat];
      const rawScore = card?.optionScores[opt.id];
      const w = weights[seat]?.weight ?? 1;
      if (typeof rawScore === "number" && Number.isFinite(rawScore)) {
        const clamped = clampScore(rawScore);
        weightedSum += w * clamped;
        totalWeight += w;
        parts.push(`${w}x${clamped.toFixed(1)}`);
        rawValues.push(clamped);
      }
    }

    const score = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 10) / 10 : 0;
    const minScore = rawValues.length ? Math.min(...rawValues) : 0;
    const maxScore = rawValues.length ? Math.max(...rawValues) : 0;
    const spread = Math.round((maxScore - minScore) * 10) / 10;

    return {
      optionId: opt.id,
      label: opt.label,
      score,
      formula: totalWeight > 0 ? `(${parts.join(" + ")}) / ${totalWeight} = ${score.toFixed(1)}` : "N/A",
      minScore,
      maxScore,
      spread,
    };
  });
}

export function detectUnanimity(
  activeSeats: SeatKey[],
  round1Cards: Partial<Record<SeatKey, Round1Card>>,
): { unanimous: boolean; consensusOptionId: string | null; spread: number } {
  const topPicks: string[] = [];
  const scoresForTop: number[] = [];

  for (const seat of activeSeats) {
    const card = round1Cards[seat];
    if (!card) continue;
    topPicks.push(card.recommendedOptionId);
  }
  if (topPicks.length < 2) {
    return { unanimous: false, consensusOptionId: null, spread: 0 };
  }

  const first = topPicks[0];
  const allSame = topPicks.every((id) => id === first);
  for (const seat of activeSeats) {
    const s = round1Cards[seat]?.optionScores[first];
    if (typeof s === "number") scoresForTop.push(s);
  }
  const spread = scoresForTop.length ? Math.round((Math.max(...scoresForTop) - Math.min(...scoresForTop)) * 10) / 10 : 0;

  return {
    unanimous: allSame && spread <= 1.0,
    consensusOptionId: allSame ? first : null,
    spread,
  };
}

export function computeCouncilConfidence(
  activeSeats: SeatKey[],
  cards: Partial<Record<SeatKey, { confidence: number }>>,
  spread: number,
): number {
  const vals = activeSeats
    .map((k) => cards[k]?.confidence)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (vals.length === 0) return 5;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const raw = Math.round(avg * 2) - (spread >= 4.5 ? 2 : spread >= 3.0 ? 1 : 0);
  return Math.max(1, Math.min(10, raw));
}

export function computeResolutionSupport(
  activeSeats: SeatKey[],
  round3Cards: Partial<Record<SeatKey, Round3Card>>,
  weights: Record<SeatKey, SeatWeight>,
): number | null {
  let num = 0;
  let den = 0;
  for (const seat of activeSeats) {
    const c = round3Cards[seat];
    if (!c) continue;
    const w = weights[seat]?.weight ?? 1;
    num += w * clampScore(c.finalResolutionScore);
    den += w;
  }
  return den > 0 ? Math.round((num / den) * 10) / 10 : null;
}

export interface GuardrailEvaluationInput {
  activeSeats: SeatKey[];
  options: DecisionOption[];
  finalOptionScores: OptionScoreSummary[];
  round1Cards: Partial<Record<SeatKey, Round1Card>>;
  round2Cards: Partial<Record<SeatKey, Round2Card>>;
  round3Cards: Partial<Record<SeatKey, Round3Card>>;
  unanimousTriggered: boolean;
}

export interface GuardrailEvaluationOutput {
  recommendedOption: OptionScoreSummary;
  baseBand: VerdictBand;
  finalBand: VerdictBand;
  overrides: OverrideNotice[];
  remediations: PillarRemediation[];
}

const BAND_RANK: Record<VerdictBand, number> = {
  "DO NOT PROCEED": 0,
  WAIT: 1,
  RESHAPE: 2,
  "GO WITH CONDITIONS": 3,
  GO: 4,
};

function capBand(current: VerdictBand, ceiling: VerdictBand): VerdictBand {
  return BAND_RANK[current] > BAND_RANK[ceiling] ? ceiling : current;
}

export function evaluateGuardrailOverrides(input: GuardrailEvaluationInput): GuardrailEvaluationOutput {
  const sorted = [...input.finalOptionScores].sort((a, b) => b.score - a.score);
  const recommendedOption = sorted[0];
  const optionDef = input.options.find((o) => o.id === recommendedOption.optionId);
  const baseBand = bandForScore(recommendedOption.score);
  let finalBand: VerdictBand = baseBand;
  const overrides: OverrideNotice[] = [];

  // Rule 0: If the baseline "Hold / Do Not Proceed" option wins, verdict is DO NOT PROCEED on the proposed move
  if (optionDef?.isBaselineHold) {
    finalBand = "DO NOT PROCEED";
    overrides.push({
      code: "HOLD_WINNER",
      title: "Status-Quo / Hold Option Outscored Active Bets",
      detail: `Option ${recommendedOption.optionId} (${recommendedOption.label}) led weighted scoring at ${recommendedOption.score.toFixed(1)}/10, overriding execution of higher-risk moves.`,
      triggeredBy: input.activeSeats.filter((k) => {
        const r2 = input.round2Cards[k];
        return r2?.recommendedOptionId === recommendedOption.optionId;
      }),
    });
  }

  // Rule 1: Ruin-Risk Veto Cap
  // Any seat ending at RUIN RISK: likely on an active aggressive/non-hold recommended option caps verdict at RESHAPE.
  const ruinSeats = input.activeSeats.filter((k) => {
    const r3 = input.round3Cards[k];
    const r2 = input.round2Cards[k];
    const ruin = r3?.ruinRisk ?? r2?.ruinRisk ?? "none";
    return ruin === "likely";
  });

  if (ruinSeats.length > 0 && !optionDef?.isBaselineHold) {
    // Check if the ruin-flagging seat specifically endorsed a staged/mitigated resolution in Round 3
    const unmitigatedRuinSeats = ruinSeats.filter((k) => {
      const r3 = input.round3Cards[k];
      return !r3 || r3.vote !== "Endorse";
    });
    if (unmitigatedRuinSeats.length > 0) {
      finalBand = capBand(finalBand, "RESHAPE");
      overrides.push({
        code: "RUIN_RISK_VETO",
        title: "Ruin-Risk Veto Applied (Capped at RESHAPE)",
        detail: `${unmitigatedRuinSeats.map((k) => SEAT_BY_KEY[k].shortName).join(", ")} flagged likely ruin risk without full mitigation endorsement. One credible existential risk caps enthusiastic majorities.`,
        triggeredBy: unmitigatedRuinSeats,
      });
    }
  }

  // Rule 2: One-Way Door High-Spread Cap
  const oneWaySeats = input.activeSeats.filter((k) => input.round1Cards[k]?.door === "one-way");
  const isOneWayMajority =
    oneWaySeats.length > input.activeSeats.length / 2 ||
    (input.activeSeats.includes("scale") && input.round1Cards.scale?.door === "one-way");

  if (isOneWayMajority && recommendedOption.spread >= 3.5 && !optionDef?.isBaselineHold) {
    finalBand = capBand(finalBand, "GO WITH CONDITIONS");
    overrides.push({
      code: "ONE_WAY_DOOR_SPREAD",
      title: "Irreversible Decision Spread Cap (Capped at GO WITH CONDITIONS)",
      detail: `Classified as a one-way door with a ${recommendedOption.spread.toFixed(1)}-point spread across advisors. A low-cost reversible pilot is mandated as a hard pre-condition.`,
      triggeredBy: oneWaySeats,
    });
  }

  // Rule 3: Unanimity Anti-Groupthink Audit Trail
  if (input.unanimousTriggered) {
    overrides.push({
      code: "UNANIMITY_CHALLENGE",
      title: "Anti-Groupthink Unanimity Challenge Fired",
      detail:
        "Round 1 converged within 1.0 point across all seats. The Chair injected mandatory adversarial stress-testing in Round 2 before finalizing the vote.",
      triggeredBy: input.activeSeats,
    });
  }

  // Rule 4: Low-Pillar Remediation Mandate (any pillar <= 4.5 gets an explicit fix)
  const remediations: PillarRemediation[] = [];
  for (const seat of input.activeSeats) {
    const score =
      input.round3Cards[seat]?.finalPillarScore ??
      input.round2Cards[seat]?.pillarScore ??
      input.round1Cards[seat]?.pillarScore ??
      7;
    if (score <= 4.5) {
      const advisor = SEAT_BY_KEY[seat];
      const cond =
        input.round2Cards[seat]?.conditionsForYes[0] ||
        input.round1Cards[seat]?.thisWeekAction ||
        `Resolve ${advisor.dimension.toLowerCase()} risk before full rollout.`;
      remediations.push({
        seat,
        pillar: advisor.pillar,
        score,
        requiredFix: cond,
      });
    }
  }

  return {
    recommendedOption,
    baseBand,
    finalBand,
    overrides,
    remediations,
  };
}
