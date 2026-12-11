import { frameQuestion, genericOptions, synthesizeOpenVerdict } from "./open-question";
import {
  buildFaultLineStories,
  synthesizeConsultAnswer,
  synthesizeCruxes,
  synthesizeDraftResolution,
  synthesizeRound1Card,
  synthesizeRound2Card,
  synthesizeRound3Card,
} from "./analytical-engine";
import {
  buildMissingAssumptions,
  computeSeatWeights,
  deriveTitle,
  detectDecisionCategory,
  extractDecisionOptions,
  parseIndianFinancials,
  selectActiveSeats,
} from "./financial-parser";
import { challengeRound } from "./contrarian";
import { DISCLAIMER_CLOSE, DISCLAIMER_OPEN, missingQuestions, seatPersona, verifyQuotes } from "./guardrails";
import { callProviderJson, resolveProvider, type ResolvedProvider } from "./llm-gateway";
import {
  clampScore,
  computeCouncilConfidence,
  computeResolutionSupport,
  computeWeightedOptionScores,
  evaluateGuardrailOverrides,
} from "./scoring";
import { SEAT_BY_KEY, SEAT_KEYS } from "./seats";
import type {
  ConsultResponse,
  ContrarianChallenge,
  CouncilEvent,
  CouncilMode,
  CouncilSession,
  CouncilSetup,
  CruxSynthesis,
  DraftResolution,
  ParsedFinancials,
  ProviderConfig,
  Round1Card,
  Round2Card,
  Round3Card,
  SeatKey,
  TraceSpan,
  VerdictPayload,
} from "./types";

export interface RunCouncilOptions {
  prompt: string;
  mode: CouncilMode;
  customWeights?: Partial<Record<SeatKey, 1 | 2 | 3>>;
  /** Founder-chosen room (2 to 9 seats). Overrides mode-based selection. */
  seats?: SeatKey[];
  financialOverrides?: Partial<ParsedFinancials>;
  providerConfig?: ProviderConfig;
  onEvent?: (event: CouncilEvent) => void;
}

/** Strip quotation marks from any string in a card that is not a verbatim house quote of that seat. */
function verifyCard<T>(card: T, seat: SeatKey): T {
  const walk = (v: unknown): unknown =>
    typeof v === "string" ? verifyQuotes(v, seat) : Array.isArray(v) ? v.map(walk)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  return walk(card) as T;
}

function personaBrief(seat: SeatKey): string {
  return seatPersona(seat);
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

async function maybeEnrichRound1WithLlm(
  resolved: ResolvedProvider,
  setup: CouncilSetup,
  seat: SeatKey,
  baseline: Round1Card,
): Promise<{ card: Round1Card; usedLive: boolean; tokens: number }> {
  if (!resolved.isLive) {
    return { card: baseline, usedLive: false, tokens: 0 };
  }
  const advisor = SEAT_BY_KEY[seat];
  const system = `You are ${advisor.name}, ${advisor.title} on Sabha, ${setup.category === "open_question" ? "a boardroom where public thinkers debate whatever question the user brings. Answer THE USER'S ACTUAL QUESTION from your own lens; do not turn it into a business-finance problem" : "an Indian founder strategy boardroom. Use Indian rupees (lakh, crore)"}. Pillar: ${advisor.pillar}. Voice: ${advisor.voiceStyle}. Respond in strict JSON only. Never use fluff. Persona: you are an AI simulation of ${advisor.name}'s public persona, written in the first person in their manner and from their publicly known experience, positions and voice below. Never claim to be the real person, never invent a verbatim quote, specific event or private fact, and never put quotation marks around a phrase. When unsure, say how you would reason instead. Distinctness rules: your "call" field must sound like you (rhythm and vocabulary from your Style samples), must not be the answer every other advisor would give, and must hinge on the one thing only your pillar notices, even if that is a different option or a lower score than the likely consensus. Use the full 0 to 10 range and score from your pillar, not from the crowd. Do not give generic best-practice advice that any chatbot could give: open with your own reflex, use your own frameworks, name the one thing from your own experience themes that changes this decision, and push back by name on another seat when you disagree.\n${personaBrief(seat)}`;
  const user = `Decision: ${setup.decision}
Brief: ${setup.brief}
Options: ${setup.options.map((o) => `(${o.id}) ${o.label}`).join(" | ")}
Your weight: ${setup.weights[seat].weight}/3.
Frameworks you use: ${advisor.signatureFrameworks.join(", ")}.

Return strict JSON matching:
{
  "recommendedOptionId": "A"|"B"|"C"|"D",
  "optionScores": { "A": 0..10, ... },
  "pillarScore": 0..10,
  "confidence": 1..5,
  "ruinRisk": "none"|"possible"|"likely",
  "door": "one-way"|"two-way",
  "call": "max 14 words, punchy and opinionated",
  "framework": "named framework",
  "reasoning": ["point 1 with numbers", "point 2 with framework"],
  "topRisk": "1 sentence",
  "changeMyMind": "1 concrete fact/number",
  "thisWeekAction": "1 concrete action",
  "founderQuestion": "1 sharp question"
}`;

  const res = await callProviderJson<Partial<Round1Card>>(resolved, system, user, 10000);
  if (!res.ok || !res.data) {
    return { card: baseline, usedLive: false, tokens: 0 };
  }

  const mergedScores: Record<string, number> = { ...baseline.optionScores };
  if (res.data.optionScores && typeof res.data.optionScores === "object") {
    for (const opt of setup.options) {
      const v = Number((res.data.optionScores as Record<string, unknown>)[opt.id]);
      if (Number.isFinite(v)) mergedScores[opt.id] = clampScore(v);
    }
  }
  const validOptIds = new Set(setup.options.map((o) => o.id));
  const recId =
    res.data.recommendedOptionId && validOptIds.has(res.data.recommendedOptionId)
      ? res.data.recommendedOptionId
      : [...setup.options].sort((a, b) => (mergedScores[b.id] ?? 0) - (mergedScores[a.id] ?? 0))[0].id;

  const topScore = mergedScores[recId] ?? 6.0;
  const stance =
    topScore >= 8.2
      ? "Strong Yes"
      : topScore >= 6.8
        ? "Yes"
        : topScore >= 5.5
          ? "Conditional Yes"
          : topScore >= 4.0
            ? "No"
            : "Strong No";

  const ruinRisk =
    res.data.ruinRisk === "none" || res.data.ruinRisk === "possible" || res.data.ruinRisk === "likely"
      ? res.data.ruinRisk
      : baseline.ruinRisk;

  return {
    usedLive: true,
    tokens: res.tokens,
    card: {
      ...baseline,
      stance,
      recommendedOptionId: recId,
      optionScores: mergedScores,
      pillarScore: Number.isFinite(Number(res.data.pillarScore))
        ? clampScore(Number(res.data.pillarScore))
        : baseline.pillarScore,
      confidence: Number.isFinite(Number(res.data.confidence))
        ? Math.max(1, Math.min(5, Math.round(Number(res.data.confidence))))
        : baseline.confidence,
      ruinRisk,
      door: res.data.door === "one-way" || res.data.door === "two-way" ? res.data.door : baseline.door,
      call: typeof res.data.call === "string" && res.data.call.trim().length > 10 ? res.data.call.trim() : baseline.call,
      framework:
        typeof res.data.framework === "string" && res.data.framework.trim().length > 3
          ? res.data.framework.trim()
          : baseline.framework,
      reasoning:
        Array.isArray(res.data.reasoning) && res.data.reasoning.length >= 2
          ? res.data.reasoning.map((r) => String(r).trim()).filter(Boolean).slice(0, 3)
          : baseline.reasoning,
      topRisk:
        typeof res.data.topRisk === "string" && res.data.topRisk.trim().length > 8
          ? res.data.topRisk.trim()
          : baseline.topRisk,
      changeMyMind:
        typeof res.data.changeMyMind === "string" && res.data.changeMyMind.trim().length > 8
          ? res.data.changeMyMind.trim()
          : baseline.changeMyMind,
      thisWeekAction:
        typeof res.data.thisWeekAction === "string" && res.data.thisWeekAction.trim().length > 8
          ? res.data.thisWeekAction.trim()
          : baseline.thisWeekAction,
      founderQuestion:
        typeof res.data.founderQuestion === "string" && res.data.founderQuestion.trim().length > 8
          ? res.data.founderQuestion.trim()
          : baseline.founderQuestion,
    },
  };
}

async function maybeEnrichRound2WithLlm(
  resolved: ResolvedProvider,
  setup: CouncilSetup,
  seat: SeatKey,
  round1: Partial<Record<SeatKey, Round1Card>>,
  cruxes: CruxSynthesis,
  baseline: Round2Card,
): Promise<{ card: Round2Card; usedLive: boolean; tokens: number }> {
  if (!resolved.isLive) {
    return { card: baseline, usedLive: false, tokens: 0 };
  }
  const advisor = SEAT_BY_KEY[seat];
  const opp = SEAT_BY_KEY[baseline.disagreeWith];
  const oppCard = round1[baseline.disagreeWith];
  const con = baseline.concedeTo ? SEAT_BY_KEY[baseline.concedeTo] : null;
  const conCard = baseline.concedeTo ? round1[baseline.concedeTo] : null;

  const system = `You are ${advisor.name}, ${advisor.title} (${advisor.pillar}) in Round 2 adversarial cross-examination on Sabha. Voice: ${advisor.voiceStyle}. Respond in strict JSON only. Cite ₹ numbers and concrete operating risks. Zero fluff. Tone: heated, blunt, a little unhinged, like a real argument: sarcasm and sharp jabs at the IDEA or reasoning only, never personal insults, slurs or invented personal facts. Persona: you are an AI simulation of ${advisor.name}'s public persona, written in the first person in their manner and from their publicly known experience, positions and voice below. Never claim to be the real person, never invent a verbatim quote, specific event or private fact, and never put quotation marks around a phrase. When unsure, say how you would reason instead.\n${personaBrief(seat)}`;
  const user = `Decision: ${setup.decision}
Options: ${setup.options.map((o) => `(${o.id}) ${o.label}`).join(" | ")}
Your Round 1 stance: backed Option ${round1[seat]?.recommendedOptionId} (${round1[seat]?.call})
Opponent to rebut (${opp.name}, ${opp.pillar}): backed Option ${oppCard?.recommendedOptionId} ("${oppCard?.call}")
${con && conCard ? `Peer to concede a point to (${con.name}, ${con.pillar}): "${conCard.call}"` : ""}
Chair Cruxes: ${cruxes.cruxes.map((c) => c.question).join(" | ")}
${cruxes.pressure[seat] ? `Chair direct pressure on you: ${cruxes.pressure[seat]}` : ""}

Return strict JSON:
{
  "disagreeSummary": "max 12 words, blunt and cutting, naming ${opp.shortName}'s blind spot",
  "rebuttal": "max 20 words, raw and unfiltered like a heated boardroom fight: mock the weak idea, one hard number, no hedging, no politeness",
  "concession": "max 10 words, grudging",
  "moveSummary": "max 12 words, shifted or dug in",
  "conditionsForYes": ["concrete numeric condition 1", "concrete numeric condition 2"]
}`;

  const res = await callProviderJson<Partial<Round2Card>>(resolved, system, user, 10000);
  if (!res.ok || !res.data) {
    return { card: baseline, usedLive: false, tokens: 0 };
  }

  return {
    usedLive: true,
    tokens: res.tokens,
    card: {
      ...baseline,
      disagreeSummary:
        typeof res.data.disagreeSummary === "string" && res.data.disagreeSummary.trim().length > 10
          ? res.data.disagreeSummary.trim()
          : baseline.disagreeSummary,
      rebuttal:
        typeof res.data.rebuttal === "string" && res.data.rebuttal.trim().length > 15
          ? res.data.rebuttal.trim()
          : baseline.rebuttal,
      concession:
        typeof res.data.concession === "string" && res.data.concession.trim().length > 10
          ? res.data.concession.trim()
          : baseline.concession,
      moveSummary:
        typeof res.data.moveSummary === "string" && res.data.moveSummary.trim().length > 10
          ? res.data.moveSummary.trim()
          : baseline.moveSummary,
      conditionsForYes:
        Array.isArray(res.data.conditionsForYes) && res.data.conditionsForYes.length >= 1
          ? res.data.conditionsForYes.map((c) => String(c).trim()).filter(Boolean).slice(0, 3)
          : baseline.conditionsForYes,
    },
  };
}

export async function runCouncil(options: RunCouncilOptions): Promise<CouncilSession> {
  const startedAt = Date.now();
  const sessionId = makeId("ses");
  const traceId = makeId("trc");
  const spans: TraceSpan[] = [];
  const emit = (ev: CouncilEvent) => options.onEvent?.(ev);
  const nowRel = () => Date.now() - startedAt;

  emit({ type: "trace_start", traceId, sessionId, startedAt: new Date(startedAt).toISOString() });

  // STAGE 1: Chair Intake & Indian Financial Parser
  const s1Start = nowRel();
  emit({ type: "phase", phase: "setup", label: "Framing the question, options and seats", t: nowRel() });

  const resolved = resolveProvider(options.providerConfig);
  const cleanPrompt = options.prompt.trim().replace(/\s+/g, " ");
  const category = detectDecisionCategory(cleanPrompt);
  const parsedFin = parseIndianFinancials(cleanPrompt);
  const financials: ParsedFinancials = {
    ...parsedFin,
    ...(options.financialOverrides || {}),
  };
  if (financials.cashInBankLakhs !== null && financials.monthlyBurnLakhs !== null && financials.monthlyBurnLakhs > 0) {
    financials.runwayMonths = Math.round((financials.cashInBankLakhs / financials.monthlyBurnLakhs) * 10) / 10;
  }
  if (financials.monthlyRevenueLakhs !== null && financials.grossMarginPct !== null) {
    financials.monthlyGrossProfitLakhs =
      Math.round(financials.monthlyRevenueLakhs * (financials.grossMarginPct / 100) * 100) / 100;
  }
  if (financials.creditDays !== null && financials.monthlyRevenueLakhs !== null) {
    financials.workingCapitalLockupLakhs =
      Math.round(financials.monthlyRevenueLakhs * (financials.creditDays / 30) * 0.75 * 100) / 100;
  }

  const open = category === "open_question";
  const framed = open && resolved.isLive ? await frameQuestion(resolved, cleanPrompt) : null;
  const extractedOptions = framed?.options ?? (open ? genericOptions(cleanPrompt) : extractDecisionOptions(cleanPrompt, category));
  const weights = computeSeatWeights(category, financials, options.customWeights);
  const activeSeats =
    options.seats && options.seats.length >= 2
      ? SEAT_KEYS.filter((k) => options.seats!.includes(k))
      : selectActiveSeats(options.mode, weights, category);
  const assumptions = open ? [] : buildMissingAssumptions(financials);

  const setup: CouncilSetup = {
    title: framed?.title ?? deriveTitle(cleanPrompt, category),
    decision: framed?.question ?? cleanPrompt.slice(0, 260),
    category,
    brief: framed ? `${framed.brief}\nUser's words: ${cleanPrompt}` : cleanPrompt,
    options: extractedOptions,
    financials,
    assumptions,
    questions: open ? [] : missingQuestions(financials),
    disclaimer: DISCLAIMER_OPEN,
    weights,
    activeSeats,
    mode: options.mode,
    engineMode: resolved.isLive ? "LIVE_LLM" : "ANALYTICAL_ENGINE",
    providerLabel: resolved.label,
  };

  spans.push({
    id: makeId("spn"),
    stage: "chair_intake",
    label: "Chair Brief & INR Telemetry Parser",
    startMs: s1Start,
    durationMs: Math.max(4, nowRel() - s1Start),
    engineMode: "DETERMINISTIC_CODE",
    status: "ok",
    summary: `Category: ${category} · ${extractedOptions.length} options · ${activeSeats.length} seats weighted`,
    tokensEstimated: 0,
    metadata: { category, activeSeats, runwayMonths: financials.runwayMonths, wcLockup: financials.workingCapitalLockupLakhs },
  });
  emit({ type: "setup", setup, t: nowRel() });

  // STAGE 2: Round 1 Opening Positions (Parallel Fan-Out)
  const s2Start = nowRel();
  emit({ type: "phase", phase: "round1", label: "Round 1: Independent opening positions", t: nowRel() });
  emit({ type: "round_start", round: 1, t: nowRel() });

  const round1: Partial<Record<SeatKey, Round1Card>> = {};
  let r1LiveCount = 0;
  let r1Tokens = 0;

  await Promise.all(
    activeSeats.map(async (seat) => {
      emit({ type: "seat_start", round: 1, seat, t: nowRel() });
      const baseline = synthesizeRound1Card(setup, seat);
      const { card, usedLive, tokens } = await maybeEnrichRound1WithLlm(resolved, setup, seat, baseline);
      if (usedLive) r1LiveCount += 1;
      r1Tokens += tokens;
      round1[seat] = verifyCard(card, seat);
      emit({ type: "seat_done", round: 1, seat, card, t: nowRel() });
    }),
  );

  const r1Scores = computeWeightedOptionScores(activeSeats, round1, weights, extractedOptions);
  emit({ type: "round_done", round: 1, scores: r1Scores, t: nowRel() });
  const challenges: ContrarianChallenge[] = [];
  const topOf = (sc: typeof r1Scores) => [...sc].sort((a, b) => b.score - a.score)[0].optionId as ContrarianChallenge["leadingOptionId"];
  const challenge = async (round: 1 | 2 | 3, cards: Parameters<typeof challengeRound>[3], sc: typeof r1Scores) => {
    emit({ type: "seat_start", round, seat: "contrarian", t: nowRel() });
    const ch = await challengeRound(resolved, setup, round, cards, topOf(sc));
    challenges.push(ch);
    emit({ type: "challenge", challenge: ch, t: nowRel() });
  };
  await challenge(1, round1, r1Scores);

  spans.push({
    id: makeId("spn"),
    stage: "round_1_openings",
    label: `Round 1 Parallel Openings (${activeSeats.length} Seats)`,
    startMs: s2Start,
    durationMs: Math.max(8, nowRel() - s2Start),
    engineMode: r1LiveCount > 0 ? "LIVE_LLM" : "ANALYTICAL_ENGINE",
    status: resolved.isLive && r1LiveCount === 0 ? "fallback" : "ok",
    summary: `Top early option: ${[...r1Scores].sort((a, b) => b.score - a.score)[0].optionId} (${[...r1Scores].sort((a, b) => b.score - a.score)[0].score.toFixed(1)}/10)`,
    tokensEstimated: r1Tokens,
    metadata: { liveSeats: r1LiveCount, totalSeats: activeSeats.length },
  });

  // STAGE 3: Chair Fault-Line Synthesis & Anti-Groupthink Unanimity Check
  const s3Start = nowRel();
  emit({ type: "phase", phase: "cruxes", label: "Chair mapping fault lines & unanimity check", t: nowRel() });
  const cruxes: CruxSynthesis = synthesizeCruxes(setup, round1);
  emit({ type: "cruxes", cruxes, t: nowRel() });

  spans.push({
    id: makeId("spn"),
    stage: "chair_cruxes",
    label: "Fault-Line Synthesis & Anti-Groupthink Gate",
    startMs: s3Start,
    durationMs: Math.max(4, nowRel() - s3Start),
    engineMode: "DETERMINISTIC_CODE",
    status: cruxes.unanimousTriggered ? "override_triggered" : "ok",
    summary: `${cruxes.cruxes.length} fault lines identified${cruxes.unanimousTriggered ? " · Unanimity Challenge FIRED" : ""}`,
    tokensEstimated: 0,
    metadata: { unanimousTriggered: cruxes.unanimousTriggered, cruxCount: cruxes.cruxes.length },
  });

  // STAGE 4: Round 2 Adversarial Cross-Examination & Concession Debate (Parallel Fan-Out)
  const s4Start = nowRel();
  emit({ type: "phase", phase: "round2", label: "Round 2: Adversarial rebuttals & concessions", t: nowRel() });
  emit({ type: "round_start", round: 2, t: nowRel() });

  const round2: Partial<Record<SeatKey, Round2Card>> = {};
  let r2LiveCount = 0;
  let r2Tokens = 0;

  await Promise.all(
    activeSeats.map(async (seat) => {
      emit({ type: "seat_start", round: 2, seat, t: nowRel() });
      const baseline = synthesizeRound2Card(setup, seat, round1, cruxes);
      const { card, usedLive, tokens } = await maybeEnrichRound2WithLlm(resolved, setup, seat, round1, cruxes, baseline);
      if (usedLive) r2LiveCount += 1;
      r2Tokens += tokens;
      round2[seat] = verifyCard(card, seat);
      emit({ type: "seat_done", round: 2, seat, card, t: nowRel() });
    }),
  );

  const r2Scores = computeWeightedOptionScores(activeSeats, round2, weights, extractedOptions);
  emit({ type: "round_done", round: 2, scores: r2Scores, t: nowRel() });
  await challenge(2, round2, r2Scores);

  spans.push({
    id: makeId("spn"),
    stage: "round_2_debate",
    label: `Round 2 Cross-Examination (${activeSeats.length} Rebuttals)`,
    startMs: s4Start,
    durationMs: Math.max(6, nowRel() - s4Start),
    engineMode: r2LiveCount > 0 ? "LIVE_LLM" : "ANALYTICAL_ENGINE",
    status: resolved.isLive && r2LiveCount === 0 ? "fallback" : "ok",
    summary: `${activeSeats.filter((k) => round2[k]?.moved).length}/${activeSeats.length} seats updated scores after debate`,
    tokensEstimated: r2Tokens,
    metadata: { liveSeats: r2LiveCount, totalSeats: activeSeats.length },
  });

  // Check whether Round 3 runs (always in full mode; in quick mode runs if spread > 3.0 or ruinRisk === likely)
  const r2Top = [...r2Scores].sort((a, b) => b.score - a.score)[0];
  const anyRuinLikely = activeSeats.some((k) => round2[k]?.ruinRisk === "likely");
  const runRound3 = options.mode === "full" || r2Top.spread > 3.0 || anyRuinLikely;

  let draft: DraftResolution | null = null;
  const round3: Partial<Record<SeatKey, Round3Card>> = {};
  let finalScores = r2Scores;

  // STAGE 5 & 6: Draft Resolution & Round 3 Vote
  if (runRound3) {
    const s5Start = nowRel();
    emit({ type: "phase", phase: "draft", label: "Chair drafting checkable board resolution", t: nowRel() });
    draft = synthesizeDraftResolution(setup, round2);
    emit({ type: "draft", draft, t: nowRel() });

    spans.push({
      id: makeId("spn"),
      stage: "chair_draft",
      label: "Chair Draft Resolution Synthesis",
      startMs: s5Start,
      durationMs: Math.max(4, nowRel() - s5Start),
      engineMode: "DETERMINISTIC_CODE",
      status: "ok",
      summary: `Drafted Option ${draft.recommendedOptionId} with ${draft.conditions.length} checkable conditions`,
      tokensEstimated: 0,
    });

    const s6Start = nowRel();
    emit({ type: "phase", phase: "round3", label: "Round 3: Resolution vote & amendments", t: nowRel() });
    emit({ type: "round_start", round: 3, t: nowRel() });

    for (const seat of activeSeats) {
      emit({ type: "seat_start", round: 3, seat, t: nowRel() });
      const card = synthesizeRound3Card(setup, seat, round2, draft);
      round3[seat] = verifyCard(card, seat);
      emit({ type: "seat_done", round: 3, seat, card, t: nowRel() });
    }

    finalScores = computeWeightedOptionScores(activeSeats, round3, weights, extractedOptions);
    emit({ type: "round_done", round: 3, scores: finalScores, t: nowRel() });
    await challenge(3, round3, finalScores);

    spans.push({
      id: makeId("spn"),
      stage: "round_3_vote",
      label: `Round 3 Resolution Vote (${activeSeats.length} Ballots)`,
      startMs: s6Start,
      durationMs: Math.max(5, nowRel() - s6Start),
      engineMode: "ANALYTICAL_ENGINE",
      status: "ok",
      summary: `Ballots cast: ${activeSeats.filter((k) => round3[k]?.vote === "Endorse").length} endorse, ${activeSeats.filter((k) => round3[k]?.vote === "Endorse with Amendment").length} amend, ${activeSeats.filter((k) => round3[k]?.vote === "Dissent").length} dissent`,
      tokensEstimated: 0,
    });
  } else {
    draft = synthesizeDraftResolution(setup, round2);
    emit({ type: "draft", draft, t: nowRel() });
  }

  // STAGE 7: Pure Deterministic Scoring, Hard Guardrail Overrides & Final Verdict
  const s7Start = nowRel();
  emit({ type: "phase", phase: "verdict", label: "Computing weighted verdict & hard guardrail overrides", t: nowRel() });

  const guardrails = evaluateGuardrailOverrides({
    activeSeats,
    options: extractedOptions,
    finalOptionScores: finalScores,
    round1Cards: round1,
    round2Cards: round2,
    round3Cards: round3,
    unanimousTriggered: cruxes.unanimousTriggered,
  });

  const recOpt = guardrails.recommendedOption;
  const r1RecSummary = r1Scores.find((s) => s.optionId === recOpt.optionId) ?? r1Scores[0];
  const convergenceDelta = Math.round((r1RecSummary.spread - recOpt.spread) * 10) / 10;
  const councilConfidence = computeCouncilConfidence(activeSeats, round2, recOpt.spread);
  const resolutionSupport = runRound3 ? computeResolutionSupport(activeSeats, round3, weights) : null;

  const votes = {
    endorse: activeSeats.filter((k) => round3[k]?.vote === "Endorse").length,
    amend: activeSeats.filter((k) => round3[k]?.vote === "Endorse with Amendment").length,
    dissent: activeSeats.filter((k) => round3[k]?.vote === "Dissent").length,
  };

  // Top 3 carrying arguments weighted by seat weight & pillar score
  const topSeats = [...activeSeats].sort((a, b) => {
    const wa = weights[a].weight * (round2[a]?.pillarScore ?? 5);
    const wb = weights[b].weight * (round2[b]?.pillarScore ?? 5);
    return wb - wa;
  });

  const carryingArguments = topSeats.slice(0, 3).map((seat) => ({
    point: round1[seat]?.reasoning[0] || round1[seat]?.call || "",
    seat,
    framework: round1[seat]?.framework || SEAT_BY_KEY[seat].signatureFrameworks[0],
  }));

  // Strongest minority dissent (lowest score on recommended option)
  const dissentingSeat = [...activeSeats].sort((a, b) => {
    const sa = (round3[a]?.optionScores[recOpt.optionId] ?? round2[a]?.optionScores[recOpt.optionId] ?? 5);
    const sb = (round3[b]?.optionScores[recOpt.optionId] ?? round2[b]?.optionScores[recOpt.optionId] ?? 5);
    return sa - sb;
  })[0];

  const pillarScorecard = activeSeats.map((seat) => {
    const score = round3[seat]?.finalPillarScore ?? round2[seat]?.pillarScore ?? round1[seat]?.pillarScore ?? 6;
    const ruinRisk = round3[seat]?.ruinRisk ?? round2[seat]?.ruinRisk ?? "none";
    return {
      seat,
      pillar: SEAT_BY_KEY[seat].pillar,
      dimension: SEAT_BY_KEY[seat].dimension,
      weight: weights[seat].weight,
      score,
      ruinRisk,
      needsFix: score <= 4.5,
    };
  });

  const roundScoreHistory: VerdictPayload["roundScoreHistory"] = [
    {
      round: 1,
      recommendedScore: r1Scores.find((s) => s.optionId === recOpt.optionId)?.score ?? 0,
      spread: r1Scores.find((s) => s.optionId === recOpt.optionId)?.spread ?? 0,
      scoresByOption: Object.fromEntries(r1Scores.map((s) => [s.optionId, s.score])),
    },
    {
      round: 2,
      recommendedScore: r2Scores.find((s) => s.optionId === recOpt.optionId)?.score ?? 0,
      spread: r2Scores.find((s) => s.optionId === recOpt.optionId)?.spread ?? 0,
      scoresByOption: Object.fromEntries(r2Scores.map((s) => [s.optionId, s.score])),
    },
  ];
  if (runRound3) {
    roundScoreHistory.push({
      round: 3,
      recommendedScore: recOpt.score,
      spread: recOpt.spread,
      scoresByOption: Object.fromEntries(finalScores.map((s) => [s.optionId, s.score])),
    });
  }

  const callText =
    guardrails.finalBand === "DO NOT PROCEED"
      ? `Hold off on the aggressive move. Option ${recOpt.optionId} (${recOpt.label}) led the weighted council at ${recOpt.score.toFixed(1)}/10 — protect baseline cash and fix weak pillars first.`
      : guardrails.finalBand === "RESHAPE"
        ? `Reshape Option ${recOpt.optionId} (${recOpt.label}) before committing capital. Hard risk guardrails capped the council verdict until downside exposure is bounded.`
        : `Proceed with Option ${recOpt.optionId} (${recOpt.label}) — weighted score ${recOpt.score.toFixed(1)}/10 with ${councilConfidence}/10 council confidence — governed by the conditions and Day-45 review gate below.`;

  let openSyn: Awaited<ReturnType<typeof synthesizeOpenVerdict>> = null;
  if (open && resolved.isLive) {
    const winner = extractedOptions.find((o) => o.id === recOpt.optionId) ?? extractedOptions[0];
    const notes = activeSeats.map((k) => ({ seat: k, call: `${round1[k]?.call ?? ""} Would change their mind: ${round1[k]?.changeMyMind ?? "n/a"}` })).filter((n) => round1[n.seat]?.call);
    openSyn = await synthesizeOpenVerdict(resolved, setup.decision, extractedOptions, winner, guardrails.finalBand, notes, activeSeats);
  }

  const verdict: VerdictPayload = {
    band: guardrails.finalBand,
    baseBand: guardrails.baseBand,
    recommendedOptionId: recOpt.optionId,
    recommendedOptionLabel: recOpt.label,
    call: openSyn?.call ?? callText,
    overrides: guardrails.overrides,
    optionScores: finalScores,
    spread: recOpt.spread,
    councilConfidence,
    resolutionSupport,
    convergenceDelta,
    votes,
    carryingArguments,
    faultLineResolutions: buildFaultLineStories(cruxes, recOpt.optionId),
    minorityDissent: {
      seat: dissentingSeat,
      quote:
        round3[dissentingSeat]?.amendmentOrDissent ||
        round1[dissentingSeat]?.topRisk ||
        round2[dissentingSeat]?.rebuttal ||
        "Downside risk requires tighter validation gates.",
      whatWouldHaveToBeTrue:
        round1[dissentingSeat]?.changeMyMind ||
        "Verified 30-day pilot numbers clearing cash and retention thresholds.",
    },
    pillarScorecard,
    remediations: guardrails.remediations,
    conditions: openSyn?.conditions ?? draft.conditions,
    nextSteps: openSyn?.nextSteps ?? draft.nextSteps,
    cheapestTest: openSyn?.cheapestTest ?? draft.cheapestTest,
    killCriteria: openSyn?.killCriteria ?? draft.killCriteria,
    disclaimer: DISCLAIMER_CLOSE,
    contrarian: challenges[challenges.length - 1],
    revisitTrigger: openSyn?.revisitTrigger ?? "Day 45 formal board review — or immediately if weekly cash/conversion triggers trip.",
    roundScoreHistory,
  };

  spans.push({
    id: makeId("spn"),
    stage: "chair_verdict",
    label: "Deterministic Scoring & Hard Guardrail Gate",
    startMs: s7Start,
    durationMs: Math.max(4, nowRel() - s7Start),
    engineMode: "DETERMINISTIC_CODE",
    status: guardrails.overrides.length > 0 ? "override_triggered" : "ok",
    summary: `Verdict: ${verdict.band} on Option ${verdict.recommendedOptionId} (${recOpt.score.toFixed(1)}/10 · ${guardrails.overrides.length} override(s))`,
    tokensEstimated: 0,
    metadata: {
      band: verdict.band,
      baseBand: verdict.baseBand,
      overrides: guardrails.overrides.map((o) => o.code),
      confidence: councilConfidence,
    },
  });

  emit({ type: "verdict", verdict, t: nowRel() });

  const totalDurationMs = Math.max(15, nowRel());
  emit({ type: "trace_complete", traceId, spans, totalDurationMs, t: totalDurationMs });
  emit({ type: "done", t: totalDurationMs });

  return {
    id: sessionId,
    traceId,
    createdAt: new Date(startedAt).toISOString(),
    prompt: cleanPrompt,
    setup,
    round1,
    cruxes,
    round2,
    draft,
    round3,
    verdict,
    challenges,
    spans,
    totalDurationMs,
  };
}

export async function consultSingleSeat(params: {
  seat: SeatKey;
  question: string;
  decisionContext?: string;
  providerConfig?: ProviderConfig;
}): Promise<ConsultResponse> {
  const financials = parseIndianFinancials(`${params.decisionContext || ""} ${params.question}`);
  const baseline = synthesizeConsultAnswer(params.seat, params.question, params.decisionContext || "", financials);
  const resolved = resolveProvider(params.providerConfig);
  if (!resolved.isLive) return baseline;

  const advisor = SEAT_BY_KEY[params.seat];
  const res = await callProviderJson<Partial<ConsultResponse>>(
    resolved,
    `You are ${advisor.name}, ${advisor.title} (${advisor.pillar}). Voice: ${advisor.voiceStyle}. Reply in strict JSON only. Use Indian rupees (₹ lakh, crore).`,
    `Boardroom Context: ${params.decisionContext || "Standalone founder question"}
Founder Follow-up Question: ${params.question}
Return JSON:
{
  "call": "1-2 sentences",
  "frameworkUsed": "one of: ${advisor.signatureFrameworks.join(", ")}",
  "reasoning": ["point 1", "point 2"],
  "thisWeekAction": "concrete 7-day action",
  "questionBack": "1 probing question back"
}`,
    10000,
  );

  if (!res.ok || !res.data) return baseline;
  return {
    ...baseline,
    engineMode: "LIVE_LLM",
    call: typeof res.data.call === "string" && res.data.call.trim() ? res.data.call.trim() : baseline.call,
    frameworkUsed:
      typeof res.data.frameworkUsed === "string" && res.data.frameworkUsed.trim()
        ? res.data.frameworkUsed.trim()
        : baseline.frameworkUsed,
    reasoning:
      Array.isArray(res.data.reasoning) && res.data.reasoning.length >= 1
        ? res.data.reasoning.map((x) => String(x).trim()).filter(Boolean).slice(0, 3)
        : baseline.reasoning,
    thisWeekAction:
      typeof res.data.thisWeekAction === "string" && res.data.thisWeekAction.trim()
        ? res.data.thisWeekAction.trim()
        : baseline.thisWeekAction,
    questionBack:
      typeof res.data.questionBack === "string" && res.data.questionBack.trim()
        ? res.data.questionBack.trim()
        : baseline.questionBack,
  };
}
