import { computeSeatWeights, detectDecisionCategory, parseIndianFinancials } from "./financial-parser";
import { SEAT_BY_KEY, SEAT_KEYS } from "./seats";
import type { DecisionCategory, SeatKey } from "./types";

const AFFINITY: Array<[RegExp, SeatKey]> = [
  [/bootstrap|self-fund|profitab|no vc|outside money/i, "bootstrap"],
  [/\b(fast|speed|city|cities|dark store|delivery|hyperlocal|density)\b/i, "speed"],
  [/family|father|succession|co-founder|promoter/i, "org"],
  [/\b(india stack|upi|ondc|platform|rails?|marketplace)\b/i, "scale"],
  [/cash|runway|debt|loan|credit|raise|valuation/i, "capital"],
  [/retention|repeat|cohort|consumer|users?|habit/i, "demand"],
];

export interface RoomPick {
  seat: SeatKey;
  weight: 1 | 2 | 3;
  reason: string;
  recommended: boolean;
}

/** Ranks all seats for a problem; the top 6 are recommended, the rest are the bench the founder can add. */
export function recommendRoom(prompt: string): { category: DecisionCategory; picks: RoomPick[] } {
  const category = detectDecisionCategory(prompt);
  const weights = computeSeatWeights(category, parseIndianFinancials(prompt));
  const boost = (k: SeatKey) => AFFINITY.filter(([re, s]) => s === k && re.test(prompt)).length;
  const ranked = [...SEAT_KEYS].sort(
    (a, b) => weights[b].weight + boost(b) * 0.5 - (weights[a].weight + boost(a) * 0.5),
  );
  return {
    category,
    picks: ranked.map((seat, i) => ({
      seat,
      weight: weights[seat].weight,
      reason: category === "open_question" ? `Will ask: ${SEAT_BY_KEY[seat].coreQuestion}` : weights[seat].reason,
      recommended: i < 6,
    })),
  };
}
