import { seatPersona, verifyQuotes } from "./guardrails";
import { callProviderJson, type ResolvedProvider } from "./llm-gateway";
import { SEAT_BY_KEY } from "./seats";
import type { ContrarianChallenge, CouncilSetup, DecisionOption, SeatKey } from "./types";

type AnyCard = { topRisk?: string; framework?: string; call?: string; rebuttal?: string; amendmentOrDissent?: string; changeMyMind?: string; confidence?: number };

function said(round: 1 | 2 | 3, c: AnyCard): string {
  return (round === 1 ? c.call : round === 2 ? c.rebuttal : c.amendmentOrDissent) || c.call || c.topRisk || "";
}

/** Template challenge used when no live model answers. Each attack turns another seat's own warning on the target. */
export function baselineChallenge(
  setup: CouncilSetup,
  round: 1 | 2 | 3,
  cards: Partial<Record<SeatKey, AnyCard>>,
  leading: DecisionOption["id"],
): ContrarianChallenge {
  const seats = setup.activeSeats.filter((k) => cards[k]);
  const attacks = seats.map((target, i) => {
    const other = seats[(i + 1) % seats.length];
    const me = cards[target]!;
    const warn = cards[other]?.topRisk || "an untested assumption";
    return {
      target,
      weakestAssumption: `${SEAT_BY_KEY[target].shortName} assumes ${(me.framework || SEAT_BY_KEY[target].signatureFrameworks[0]).toLowerCase()} holds at your real numbers.`,
      challenge: `If that fails, ${SEAT_BY_KEY[other].shortName}'s warning applies: ${warn}`,
    };
  });
  const frail = [...seats].sort((a, b) => (cards[b]?.confidence ?? 0) - (cards[a]?.confidence ?? 0))[0];
  return {
    round,
    leadingOptionId: leading,
    attacks,
    strongestObjection: `The room leans to Option ${leading}. Opposite case: ${cards[seats[seats.length - 1]]?.topRisk || "the shared assumption fails."}`,
    wouldProveRoomWrong: cards[frail]?.changeMyMind || "A cheap test showing the shared assumption fails at your real numbers.",
  };
}

/** Jensen as devil's advocate: one live call per round, falls back to the template. */
export async function challengeRound(
  resolved: ResolvedProvider,
  setup: CouncilSetup,
  round: 1 | 2 | 3,
  cards: Partial<Record<SeatKey, AnyCard>>,
  leading: DecisionOption["id"],
): Promise<ContrarianChallenge> {
  const base = baselineChallenge(setup, round, cards, leading);
  if (!resolved.isLive) return base;
  const a = SEAT_BY_KEY.contrarian;
  const system = `You are an AI simulation of ${a.name}'s public persona acting as the Contrarian (devil's advocate) in Sabha, a boardroom that debates whatever the user brings. Never claim to be the real person, never invent a quote or private fact, never put quotation marks around a phrase. Attack arguments, never people. Use rupees only if the question does. No generic advice: challenge the specific assumptions below, in your own first-principles voice, and argue against the option the room is leaning to even if you agree with it.\n${seatPersona("contrarian")}\nRespond in strict JSON only.`;
  const user = `Decision: ${setup.decision}
Options: ${setup.options.map((o) => `(${o.id}) ${o.label}`).join(" | ")}
The room is leaning to Option ${leading}. Round ${round} positions:
${setup.activeSeats.map((k) => `- ${k} (${SEAT_BY_KEY[k].name}): ${said(round, cards[k] ?? {})} | risk they see: ${cards[k]?.topRisk ?? ""}`).join("\n")}
Return JSON: {"attacks":[{"target":"<seat key>","weakestAssumption":"1 sentence","challenge":"1-2 sentences attacking it with the opposite case"}],"strongestObjection":"2 sentences against Option ${leading}","wouldProveRoomWrong":"1 concrete test or number"}
Include one attack per seat key: ${setup.activeSeats.join(", ")}.`;
  const res = await callProviderJson<Partial<ContrarianChallenge>>(resolved, system, user, 10000);
  if (!res.ok || !res.data) return base;
  const d = res.data;
  const clean = (t: unknown, fb: string) => (typeof t === "string" && t.trim() ? verifyQuotes(t.trim(), "contrarian") : fb);
  const byTarget = new Map((Array.isArray(d.attacks) ? d.attacks : []).map((x) => [x.target, x]));
  return {
    round,
    leadingOptionId: leading,
    attacks: base.attacks.map((b) => {
      const x = byTarget.get(b.target);
      return { target: b.target, weakestAssumption: clean(x?.weakestAssumption, b.weakestAssumption), challenge: clean(x?.challenge, b.challenge) };
    }),
    strongestObjection: clean(d.strongestObjection, base.strongestObjection),
    wouldProveRoomWrong: clean(d.wouldProveRoomWrong, base.wouldProveRoomWrong),
  };
}
