import { formatInrLakhs } from "./financial-parser";
import { clampScore, computeWeightedOptionScores, detectUnanimity } from "./scoring";
import { SEAT_BY_KEY } from "./seats";
import type {
  ConsultResponse,
  CouncilSetup,
  CruxItem,
  CruxSynthesis,
  DecisionOption,
  DoorType,
  DraftResolution,
  ParsedFinancials,
  Round1Card,
  Round2Card,
  Round3Card,
  RuinRisk,
  SeatKey,
  StanceLabel,
  VerdictPayload,
  VoteChoice,
} from "./types";

function stanceFromScore(score: number): StanceLabel {
  if (score >= 8.2) return "Strong Yes";
  if (score >= 6.8) return "Yes";
  if (score >= 5.5) return "Conditional Yes";
  if (score >= 4.0) return "No";
  return "Strong No";
}

interface StressSignals {
  workingCapitalSevere: boolean;
  runwayCritical: boolean;
  marginThin: boolean;
  repeatWeak: boolean;
  dilutionHeavy: boolean;
  profitableIndependent: boolean;
  familyComplexity: boolean;
  upfrontSpendHeavy: boolean;
  highStoreJump: boolean;
  wcLockupPctOfCash: number | null;
}

export function deriveStressSignals(prompt: string, fin: ParsedFinancials): StressSignals {
  const wcLockupPctOfCash =
    fin.workingCapitalLockupLakhs !== null && fin.cashInBankLakhs !== null && fin.cashInBankLakhs > 0
      ? Math.round((fin.workingCapitalLockupLakhs / fin.cashInBankLakhs) * 100)
      : null;

  const workingCapitalSevere =
    (fin.creditDays !== null && fin.creditDays >= 40 && (wcLockupPctOfCash === null || wcLockupPctOfCash >= 45)) ||
    (fin.creditDays !== null && fin.creditDays >= 60);

  const runwayCritical = fin.runwayMonths !== null && fin.runwayMonths <= 6;
  const marginThin = fin.grossMarginPct !== null && fin.grossMarginPct <= 35;
  const repeatWeak = fin.repeatRatePct !== null && fin.repeatRatePct < 32;
  const dilutionHeavy = fin.impliedDilutionPct !== null && fin.impliedDilutionPct >= 15;
  const profitableIndependent =
    /profitable/i.test(prompt) && (fin.monthlyBurnLakhs === null || fin.monthlyBurnLakhs === 0);
  const familyComplexity = fin.hasFamilyInvolvement;
  const upfrontSpendHeavy =
    fin.raiseAmountLakhs !== null &&
    fin.cashInBankLakhs !== null &&
    /spend|endorsement|campaign|celebrity|cricketer/i.test(prompt) &&
    fin.raiseAmountLakhs / Math.max(fin.cashInBankLakhs, 1) >= 0.35;
  const highStoreJump = fin.storeCountTarget !== null && fin.storeCountTarget >= 1000;

  return {
    workingCapitalSevere,
    runwayCritical,
    marginThin,
    repeatWeak,
    dilutionHeavy,
    profitableIndependent,
    familyComplexity,
    upfrontSpendHeavy,
    highStoreJump,
    wcLockupPctOfCash,
  };
}

/**
 * Generates deeply grounded Round 1 evaluation for a single seat using real parsed INR financials
 * and pillar-specific Indian market heuristics.
 */
export function synthesizeRound1Card(setup: CouncilSetup, seat: SeatKey): Round1Card {
  const advisor = SEAT_BY_KEY[seat];
  const fin = setup.financials;
  const sig = deriveStressSignals(setup.decision + " " + setup.brief, fin);

  const scores: Record<string, number> = {};

  for (const opt of setup.options) {
    let s = opt.riskProfile === "staged" ? 7.1 : opt.riskProfile === "aggressive" ? 5.6 : 5.4;

    if (seat === "scale") {
      if (opt.riskProfile === "aggressive") s += setup.category === "fundraising" ? 1.8 : 0.7;
      if (opt.riskProfile === "staged") s += 0.9;
      if (opt.riskProfile === "conservative") s -= 0.7;
      if (sig.highStoreJump && opt.riskProfile === "aggressive") s -= 1.5;
      if (setup.category === "succession_org" && opt.riskProfile === "staged") s += 0.8;
    }

    if (seat === "demand") {
      if (setup.category === "pricing" && opt.riskProfile === "aggressive") {
        s = sig.repeatWeak ? 3.8 : 5.4;
      } else if (setup.category === "pricing" && opt.riskProfile === "staged") {
        s = 7.9;
      } else if (setup.category === "distribution_gt" && opt.riskProfile === "aggressive") {
        s = 4.6;
      } else if (setup.category === "brand_marketing" && opt.riskProfile === "aggressive") {
        s = sig.repeatWeak ? 3.9 : 5.2;
      } else if (opt.riskProfile === "staged") {
        s += 0.8;
      }
    }

    if (seat === "economics") {
      if (setup.category === "pricing") {
        if (opt.riskProfile === "aggressive") s = sig.marginThin ? 6.9 : 6.1;
        if (opt.riskProfile === "staged") s = 7.8;
        if (opt.riskProfile === "conservative") s = sig.marginThin ? 3.9 : 5.4;
      } else if (setup.category === "distribution_gt") {
        const tradePenalty = fin.tradeMarginPct && fin.tradeMarginPct >= 28 ? 2.4 : 1.4;
        if (opt.riskProfile === "aggressive") s = 5.4 - tradePenalty;
        if (opt.riskProfile === "staged") s = 7.2;
        if (opt.riskProfile === "conservative") s = 6.6;
      } else if (setup.category === "quick_commerce") {
        if (opt.riskProfile === "aggressive") s = sig.marginThin ? 3.6 : 5.4;
        if (opt.riskProfile === "staged") s = 7.5;
        if (opt.riskProfile === "conservative") s = 6.2;
      } else if (setup.category === "brand_marketing") {
        if (opt.riskProfile === "aggressive") s = sig.upfrontSpendHeavy ? 3.2 : 5.0;
        if (opt.riskProfile === "staged") s = 7.6;
        if (opt.riskProfile === "conservative") s = 6.8;
      } else if (setup.category === "fundraising") {
        if (opt.riskProfile === "aggressive") s = sig.profitableIndependent ? 5.8 : 7.4;
        if (opt.riskProfile === "staged") s = 7.4;
        if (opt.riskProfile === "conservative") s = sig.profitableIndependent ? 7.6 : 4.5;
      } else {
        if (opt.riskProfile === "staged") s += 0.6;
      }
    }

    if (seat === "brand") {
      if (setup.category === "pricing") {
        if (opt.riskProfile === "aggressive") s = 6.8;
        if (opt.riskProfile === "staged") s = 8.1;
        if (opt.riskProfile === "conservative") s = 4.6;
      } else if (setup.category === "brand_marketing") {
        if (opt.riskProfile === "aggressive") s = sig.upfrontSpendHeavy ? 5.2 : 7.4;
        if (opt.riskProfile === "staged") s = 7.8;
        if (opt.riskProfile === "conservative") s = 4.9;
      } else if (setup.category === "distribution_gt") {
        if (opt.riskProfile === "aggressive") s = 5.9;
        if (opt.riskProfile === "staged") s = 7.2;
        if (opt.riskProfile === "conservative") s = 5.5;
      } else if (opt.riskProfile === "staged") {
        s += 0.5;
      }
    }

    if (seat === "distribution") {
      if (setup.category === "distribution_gt") {
        if (opt.riskProfile === "aggressive") s = sig.highStoreJump ? 3.4 : 5.2;
        if (opt.riskProfile === "staged") s = 8.2;
        if (opt.riskProfile === "conservative") s = 5.1;
      } else if (setup.category === "pricing") {
        if (opt.riskProfile === "aggressive") s = 5.8;
        if (opt.riskProfile === "staged") s = 7.6;
        if (opt.riskProfile === "conservative") s = 5.6;
      } else if (setup.category === "quick_commerce") {
        if (opt.riskProfile === "aggressive") s = 6.4;
        if (opt.riskProfile === "staged") s = 8.0;
        if (opt.riskProfile === "conservative") s = 4.8;
      }
    }

    if (seat === "org") {
      if (setup.category === "succession_org") {
        if (opt.riskProfile === "aggressive") s = sig.familyComplexity ? 4.4 : 6.8;
        if (opt.riskProfile === "staged") s = 8.1;
        if (opt.riskProfile === "conservative") s = 4.9;
      } else if (setup.category === "distribution_gt") {
        const leanTeam = fin.teamSize !== null && fin.teamSize <= 35;
        if (opt.riskProfile === "aggressive") s = leanTeam ? 3.1 : 5.3;
        if (opt.riskProfile === "staged") s = 7.5;
        if (opt.riskProfile === "conservative") s = 6.7;
      } else if (setup.category === "fundraising") {
        if (opt.riskProfile === "aggressive") s = 6.1;
        if (opt.riskProfile === "staged") s = 7.3;
        if (opt.riskProfile === "conservative") s = 7.0;
      }
    }

    if (seat === "capital") {
      if (opt.riskProfile === "aggressive") {
        s = 5.2;
        if (sig.workingCapitalSevere) s = 2.4;
        if (sig.upfrontSpendHeavy) s = 2.2;
        if (sig.runwayCritical) s = 2.0;
        if (setup.category === "fundraising" && sig.profitableIndependent && sig.dilutionHeavy) s = 4.7;
      } else if (opt.riskProfile === "staged") {
        s = sig.runwayCritical ? 4.8 : 7.0;
        if (setup.category === "distribution_gt" && sig.workingCapitalSevere) s = 6.3;
        if (setup.category === "fundraising" && sig.profitableIndependent) s = 7.8;
      } else if (opt.riskProfile === "conservative") {
        s = sig.runwayCritical || sig.upfrontSpendHeavy ? 8.3 : 6.4;
        if (setup.category === "fundraising" && sig.profitableIndependent) s = 7.7;
      }
    }

    // Apply acute cash-burn penalty on aggressive and unhedged plays if runway <= 6 months
    if (sig.runwayCritical && opt.riskProfile === "aggressive" && seat !== "brand") {
      s -= 1.6;
    }
    if (sig.runwayCritical && opt.riskProfile === "staged" && (seat === "economics" || seat === "capital")) {
      s -= 0.9;
    }

    scores[opt.id] = clampScore(s, 1.5, 9.4);
  }

  // Pick this seat's top-scoring option
  const sortedOpts = [...setup.options].sort((a, b) => scores[b.id] - scores[a.id]);
  const topOpt = sortedOpts[0];
  const topScore = scores[topOpt.id];

  // Determine ruin risk honestly from financial stress
  let ruinRisk: RuinRisk = "none";
  if (
    seat === "capital" &&
    (sig.runwayCritical || sig.upfrontSpendHeavy || (sig.workingCapitalSevere && setup.options.every((o) => o.riskProfile !== "conservative")))
  ) {
    ruinRisk = "likely";
  } else if (seat === "capital" && (sig.workingCapitalSevere || sig.highStoreJump)) {
    // If Option A is dangerous, flag possible/likely depending on whether cash can even absorb lockup
    ruinRisk = sig.wcLockupPctOfCash !== null && sig.wcLockupPctOfCash >= 60 ? "likely" : "possible";
  } else if (seat === "economics" && sig.marginThin && (sig.upfrontSpendHeavy || sig.runwayCritical)) {
    ruinRisk = "likely";
  } else if (seat === "org" && sig.familyComplexity && setup.category === "succession_org") {
    ruinRisk = "possible";
  } else if (seat === "distribution" && sig.highStoreJump && sig.workingCapitalSevere) {
    ruinRisk = "possible";
  } else if (sig.runwayCritical && topOpt.riskProfile === "aggressive") {
    ruinRisk = "possible";
  }

  // Door reversibility
  const door: DoorType =
    setup.category === "fundraising" ||
    setup.category === "succession_org" ||
    sig.highStoreJump ||
    sig.upfrontSpendHeavy
      ? "one-way"
      : "two-way";

  const pillarScore = clampScore(
    ruinRisk === "likely" ? Math.min(3.8, topScore - 2.0) : topScore + (seat === "economics" && sig.marginThin ? -0.9 : 0.2),
    2.0,
    9.2,
  );

  const confidence =
    fin.monthlyRevenueLakhs !== null && fin.cashInBankLakhs !== null
      ? seat === "capital" || seat === "economics"
        ? 4
        : 4
      : 3;

  const revStr = formatInrLakhs(fin.monthlyRevenueLakhs);
  const cashStr = formatInrLakhs(fin.cashInBankLakhs);
  const burnStr = formatInrLakhs(fin.monthlyBurnLakhs);
  const wcStr = formatInrLakhs(fin.workingCapitalLockupLakhs);

  const framework = advisor.signatureFrameworks[0];
  const { call, reasoning, topRisk, changeMyMind, thisWeekAction, founderQuestion } = buildSeatNarrative(
    seat,
    setup,
    topOpt,
    { revStr, cashStr, burnStr, wcStr },
    sig,
    ruinRisk,
  );

  return {
    round: 1,
    seat,
    stance: stanceFromScore(topScore),
    recommendedOptionId: topOpt.id,
    optionScores: scores,
    pillarScore,
    confidence,
    ruinRisk,
    door,
    call,
    framework,
    reasoning,
    topRisk,
    changeMyMind,
    thisWeekAction,
    founderQuestion,
  };
}

function buildSeatNarrative(
  seat: SeatKey,
  setup: CouncilSetup,
  topOpt: DecisionOption,
  fmt: { revStr: string; cashStr: string; burnStr: string; wcStr: string },
  sig: StressSignals,
  ruinRisk: RuinRisk,
) {
  const fin = setup.financials;
  const optTag = `Option ${topOpt.id} (${topOpt.label})`;

  switch (seat) {
    case "scale":
      return {
        call: `Back ${optTag} so complexity scales only after repeatable infrastructure is proven.`,
        reasoning: [
          `DPI Leverage Ratio: at ${fmt.revStr}/mo revenue, jumping straight into manual multi-region overhead creates linear ops drag rather than compounding leverage.`,
          `Two-Way vs One-Way Door Gate: isolating this move inside ${optTag} lets you measure real throughput before locking in irreversible distributor or equity commitments.`,
        ],
        topRisk: "Confusing top-line geographical spread with defensible system velocity before operational rails are digitized.",
        changeMyMind: "Verified 90-day unit-level automation showing 3x volume capacity without headcount doubling.",
        thisWeekAction: "Map the exact operational handoffs that break at 3x current monthly order volume.",
        founderQuestion: "Which single part of this decision becomes impossible to unwind six months from now?",
      };

    case "demand":
      return {
        call: `Choose ${optTag}; validate genuine willingness-to-pay before exposing your core customer base.`,
        reasoning: [
          `Post-Discount Retention Floor: ${fin.repeatRatePct !== null ? `a ${fin.repeatRatePct}% repeat rate` : "unproven cohort repeat strength"} ${sig.repeatWeak ? "leaves thin buffer against price or channel shock — a blunt rollout risks permanent cohort churn" : "gives room for selective value capture without eroding trust"}.`,
          `India-1 vs Bharat-2 Paywall: ${fin.channels.length ? `your active channels (${fin.channels.join(", ")})` : "Indian buyers across tiers"} exhibit distinct price elasticity; bundling value beats unannounced price or shelf jumps.`,
        ],
        topRisk: "Acquiring low-intent trial buyers who churn the moment introductory visibility or discounting stops.",
        changeMyMind: "Cohort test showing >35% organic 90-day repeat at full target pricing without paid retargeting.",
        thisWeekAction: "Run a 14-day split cohort test on 15% of traffic or one micro-market to measure true conversion elasticity.",
        founderQuestion: "What percentage of last month's orders came from unprompted repeat buyers paying full price?",
      };

    case "economics":
      return {
        call: `Execute ${optTag} and refuse any volume that turns CM2 contribution negative.`,
        reasoning: [
          `CM1/CM2/CM3 Waterfall Audit: ${fin.grossMarginPct !== null ? `at ${fin.grossMarginPct}% gross margin` : "with current margin structure"}${fin.tradeMarginPct ? ` minus ${fin.tradeMarginPct}% trade margin` : ""}, every leakage point in GST, returns, or marketplace take-rate wipes out operating profit immediately.`,
          `Payback Velocity Gate: ${fin.monthlyGrossProfitLakhs !== null ? `monthly gross profit pool is ~${formatInrLakhs(fin.monthlyGrossProfitLakhs)}` : "cash generation per order must cover acquisition inside 60 days"} — scaling broken unit economics only accelerates cash burn.`,
        ],
        topRisk: "Blended revenue looking healthy on paper while the newly added channel silently bleeds cash on every invoice.",
        changeMyMind: "Audited SKU-level P&L proving positive CM2 after logistics, RTO, GST leakage, and channel fees.",
        thisWeekAction: "Build a single-sheet SKU contribution waterfall separating your top 20% and bottom 20% orders.",
        founderQuestion: "After returns, GST input timing, and ads, how many rupees of actual cash stay from a ₹1,000 order?",
      };

    case "brand":
      return {
        call: `Back ${optTag} so pricing power and category trust compound instead of resetting.`,
        reasoning: [
          `Price-Ladder Credibility Test: Indian consumers tolerate premium prices when packaging, narrative, and channel placement signal real upgrade value — abrupt uniform changes without story trigger backlash.`,
          `Brand Equity vs Performance Tax: ${sig.upfrontSpendHeavy ? "sinking a massive upfront lump sum into one splash campaign starves the consistent storytelling needed to build habit" : "controlled positioning builds earned recall that lowers Meta/marketplace ad dependency over 12 months"}.`,
        ],
        topRisk: "Channel price conflict or noisy discounting eroding the exact brand premium you spent years earning.",
        changeMyMind: "Organic brand-search volume growing >20% quarter-on-quarter independent of paid ad bursts.",
        thisWeekAction: "Audit your packaging, PDP copy, and shelf story to ensure the value jump is visible in 3 seconds.",
        founderQuestion: "If you shut off paid ads for 14 days, which customers still search for your brand by name?",
      };

    case "distribution":
      return {
        call: `Pursue ${optTag}; Indian channels punish brands that scale stock before proving shelf turn.`,
        reasoning: [
          `Kirana Credit-Cycle Reality Check: ${fin.creditDays !== null ? `${fin.creditDays}-day credit terms across ${fin.storeCountTarget ?? "broad"} outlets` : "expanding into new physical or quick-commerce channels"} frequently stretch into 60–90 days in practice if secondary off-take slows.`,
          `Channel Conflict Matrix: keeping price parity and clean SKU segmentation across ${fin.channels.length ? fin.channels.join(" & ") : "digital and offline trade"} prevents channel partners from undercutting each other.`,
        ],
        topRisk: "Primary sell-in looking like booming sales while stock sits unsold on distributor shelves and returns as near-expiry write-offs.",
        changeMyMind: "3 consecutive 30-day reorder cycles at >70% secondary sell-through with zero overdue invoices.",
        thisWeekAction: "Define a strict SKU-by-channel exclusivity map and enforce advance or 15-day credit ceilings on new partners.",
        founderQuestion: "How will you track real secondary shelf off-take every week instead of celebrating primary billing?",
      };

    case "org":
      return {
        call: `Commit to ${optTag} with explicit decision rights before adding organizational load.`,
        reasoning: [
          `Founder-Dependency Bottleneck Test: ${fin.teamSize !== null ? `a team of ${fin.teamSize}` : "a lean founding team"} cannot absorb ${sig.highStoreJump ? "multi-state field sales, distributor disputes, and collections" : "a major strategic pivot"} without starving the core business.`,
          `${sig.familyComplexity ? "Family vs Professional Mandate Split: separating family ownership governance from executive P&L accountability prevents silent veto wars." : "Incentive & Decision-Rights Charter: one named owner with weekly KPIs beats shared founder firefighting."}`,
        ],
        topRisk: "Senior bandwidth splintering across the new initiative while core operational discipline quietly slips.",
        changeMyMind: "A dedicated single-threaded leader already hired with clear 90-day scorecards and zero split duties.",
        thisWeekAction: "Write a 1-page RACI decision charter naming exactly who owns execution, collections, and kill authority.",
        founderQuestion: "Which senior leader drops their current priorities on Monday morning to own this end-to-end?",
      };

    case "capital":
      return {
        call:
          ruinRisk === "likely"
            ? `Block aggressive capital exposure — back ${optTag} only inside strict cash-survival guardrails.`
            : `Support ${optTag} to preserve cash optionality while capturing asymmetric upside.`,
        reasoning: [
          `Working-Capital Ruin Threshold: ${fin.cashInBankLakhs !== null ? `with ${fmt.cashStr} in the bank` : "with finite liquidity"}${fin.runwayMonths !== null ? ` (~${fin.runwayMonths} months runway at ${fmt.burnStr}/mo burn)` : ""}${fin.workingCapitalLockupLakhs !== null ? `, estimated receivable/inventory lockup of ~${fmt.wcStr} (${sig.wcLockupPctOfCash ?? "material"}% of cash)` : ""} leaves zero margin for a 30% execution slip.`,
          `Dilution vs Optionality Calculus: ${fin.impliedDilutionPct !== null ? `giving up ~${fin.impliedDilutionPct}% equity while profitable sets a steep valuation bar for future exits` : "keeping fixed cash commitments reversible protects survival if Indian macro demand softens"}.`,
        ],
        topRisk: "Survivable operating mistakes turning into a fatal cash-flow crunch due to locked receivables or irreversible upfront spend.",
        changeMyMind: "A ring-fenced pilot cap risking <12% of free cash with hard stop-loss triggers every 15 days.",
        thisWeekAction: "Run a 13-week rolling cash-flow stress test assuming 30% slower collections and 20% lower conversion.",
        founderQuestion: "If this bet underperforms by 40% for two quarters, do you still have 12 months of runway left?",
      };
    case "contrarian":
      return {
        call: `Challenge ${optTag}: find the shared assumption and test its opposite.`,
        reasoning: ["First-Principles Teardown: what must be true for the room to be right?", "Opposite-Case Stress: what happens if the reverse holds?"],
        topRisk: "Group agreement hiding one shared, untested assumption.",
        changeMyMind: "A cheap test showing the shared assumption holds at your real numbers.",
        thisWeekAction: "Write the three assumptions the plan depends on and test the weakest.",
        founderQuestion: "Which assumption are you least willing to test?",
      };
    case "speed":
      return {
        call: `Move fast on ${optTag}, but only where contribution margin improves as density grows.`,
        reasoning: [
          `Density Flywheel Test: ${fin.monthlyRevenueLakhs !== null ? `at ${fmt.revStr}/mo revenue` : "at current volume"}, each extra order must cost less to serve, or speed just buys losses faster.`,
          "Learn-Fast Ship Cycle: pick one city or cohort and ship weekly changes against one margin metric.",
        ],
        topRisk: "Chasing growth in many places at once while per-order contribution never turns positive.",
        changeMyMind: "Two consecutive weeks of positive contribution per order in the pilot cohort.",
        thisWeekAction: "Pick one city or cohort and report contribution per order every Monday.",
        founderQuestion: "Which single place can you win first, and what is its contribution per order today?",
      };
    case "bootstrap":
      return {
        call: `Back ${optTag} only if it can be funded from the business and the product is deep enough to win for years.`,
        reasoning: [
          "Do We Need the Money Test: if patience can replace outside capital, keep control and choose the slower, sturdier path.",
          "Product-Depth Moat: a product that sells itself beats a large sales or ad budget.",
        ],
        topRisk: "Buying growth with capital before the product is good enough to hold customers.",
        changeMyMind: "Evidence that a competitor will lock the market within a year and the product already retains customers.",
        thisWeekAction: "List what you would build if you could not raise money, and start the first item.",
        founderQuestion: "Do you need this money, or do you need patience and a better product?",
      };
  }
}

/**
 * Chair Stage 3: Synthesizes real fault lines (cruxes) from Round 1 divergence + checks anti-groupthink unanimity.
 */
export function synthesizeCruxes(
  setup: CouncilSetup,
  round1: Partial<Record<SeatKey, Round1Card>>,
): CruxSynthesis {
  const active = setup.activeSeats;
  const scores = computeWeightedOptionScores(active, round1, setup.weights, setup.options);
  const sortedOpts = [...scores].sort((a, b) => b.score - a.score);
  const topOpt = sortedOpts[0];
  const runnerUp = sortedOpts[1] ?? topOpt;
  const unanimity = detectUnanimity(active, round1);

  // Split seats by their relative posture on Option A (aggressive) vs conservative/staged
  const aggressiveOpt = setup.options.find((o) => o.riskProfile === "aggressive") ?? setup.options[0];
  const highSupporters = active.filter((k) => (round1[k]?.optionScores[aggressiveOpt.id] ?? 0) >= 6.0);
  const skeptics = active.filter((k) => !highSupporters.includes(k));

  const isOpen = setup.category === "open_question";
  const cruxes: CruxItem[] = [
    {
      id: "crux-1",
      dimension: isOpen ? "The core disagreement" : "Speed vs Downside Survival",
      question: isOpen
        ? `Is "${aggressiveOpt.label}" really better than "${setup.options.find((o) => o.id === topOpt.optionId)?.label ?? topOpt.optionId}"?`
        : `Does Option ${aggressiveOpt.id} unlock durable compounding fast enough to justify its cash and execution risk over Option ${topOpt.optionId}?`,
      sides: [
        {
          position: "Capture upside & move decisively",
          seats: highSupporters.length ? highSupporters : [active[0]],
        },
        {
          position: "Gate downside with staged proof first",
          seats: skeptics.length ? skeptics : active.slice(1),
        },
      ],
    },
  ];

  // Second crux based on category
  const crux2Map: Record<CouncilSetup["category"], { dim: string; q: string }> = {
    pricing: {
      dim: "Margin Expansion vs Repeat Elasticity",
      q: "Will existing buyers absorb a sharp MRP jump without collapsing 90-day repeat orders and marketplace ranking?",
    },
    distribution_gt: {
      dim: "Primary Billing vs Working-Capital Lockup",
      q: "Will distributor credit cycles and trade margins trap cash faster than secondary kirana shelf off-take pays back?",
    },
    quick_commerce: {
      dim: "Velocity Discovery vs Take-Rate Bleed",
      q: "Can dark-store replenishment velocity offset listing fees, ad-spend tax, and inventory lockup?",
    },
    fundraising: {
      dim: "Market Capture Speed vs Equity Optionality",
      q: "Does institutional capital accelerate a winner-take-most moat, or impose unnatural burn on an already profitable business?",
    },
    succession_org: {
      dim: "Professional Execution vs Family Alignment",
      q: "Can an outside CEO survive informal promoter decision rights without first codifying board and family governance?",
    },
    brand_marketing: {
      dim: "Big-Bang Recall vs Cohort Payback",
      q: "Does concentrated celebrity/brand spend compound organic demand, or starve repeatable acquisition experiments?",
    },
    gtm_launch: {
      dim: "Narrow Beachhead vs Broad Launch",
      q: "Does the launch win one tightly defined customer group first, or spread thin across segments before any channel works?",
    },
    open_question: {
      dim: "Facts vs Values",
      q: "Is this disagreement about what is true, or about what matters most? What single fact would change your answer?",
    },
    expansion_product: {
      dim: "Core Focus vs Strategic Optionality",
      q: "Does the team have real surplus bandwidth to execute the expansion without degrading core unit economics?",
    },
  };

  const c2 = crux2Map[setup.category];
  const growthSeats = active.filter((k) => ["scale", "brand", "distribution"].includes(k));
  const disciplineSeats = active.filter((k) => !growthSeats.includes(k));

  cruxes.push({
    id: "crux-2",
    dimension: c2.dim,
    question: c2.q,
    sides: [
      {
        position: isOpen ? "Bold, act on it" : "Growth & positioning led",
        seats: growthSeats.length ? growthSeats : [active[0]],
      },
      {
        position: isOpen ? "Careful, test it first" : "Cash, unit-economics & retention led",
        seats: disciplineSeats.length ? disciplineSeats : active.slice(-1),
      },
    ],
  });

  const pressure: Partial<Record<SeatKey, string>> = {};
  if (unanimity.unanimous) {
    cruxes.push({
      id: "crux-unanimity",
      dimension: "Anti-Groupthink Stress Test",
      question: `Every seat converged within ${unanimity.spread.toFixed(1)} pts on Option ${unanimity.consensusOptionId}. What hidden second-order failure makes Option ${runnerUp.optionId} the smarter call?`,
      sides: [
        { position: "Consensus view", seats: active.slice(0, Math.ceil(active.length / 2)) },
        { position: "Mandated devil's advocate", seats: active.slice(Math.ceil(active.length / 2)) },
      ],
    });
    for (const k of active.slice(Math.ceil(active.length / 2))) {
      pressure[k] = `Unanimity override triggered: stress-test the strongest failure mode against Option ${unanimity.consensusOptionId} from your pillar.`;
    }
  } else {
    // Pressure minority and high-spread seats directly
    const ruinFlaggers = active.filter((k) => round1[k]?.ruinRisk === "likely");
    for (const k of ruinFlaggers) {
      pressure[k] = `You flagged likely ruin risk. State the exact numeric guardrail that would make a staged pilot survivable.`;
    }
    for (const k of highSupporters) {
      if (!pressure[k]) {
        pressure[k] = `Answer the cash and execution objections raised by ${skeptics.map((s) => SEAT_BY_KEY[s].shortName).join(" & ") || "the risk seats"} directly.`;
      }
    }
  }

  const note = unanimity.unanimous
    ? `Round 1 converged tightly on Option ${unanimity.consensusOptionId} (spread ${unanimity.spread.toFixed(1)}). Anti-groupthink protocol is active for Round 2.`
    : `The room splits primarily on ${c2.dim.toLowerCase()} — Option ${topOpt.optionId} leads early (${topOpt.score.toFixed(1)}/10, spread ${topOpt.spread.toFixed(1)}), while risk seats challenge downside exposure.`;

  return {
    cruxes,
    unanimousTriggered: unanimity.unanimous,
    note,
    pressure,
  };
}

/**
 * Generates Round 2 cross-examination, explicit seat-to-seat disagreement arc, concession, and score movement.
 */
export function synthesizeRound2Card(
  setup: CouncilSetup,
  seat: SeatKey,
  round1: Partial<Record<SeatKey, Round1Card>>,
  cruxes: CruxSynthesis,
): Round2Card {
  const myR1 = round1[seat]!;
  const active = setup.activeSeats;
  const others = active.filter((k) => k !== seat);

  // Pick sharpest opponent: highest L1 score divergence across options
  let opponent: SeatKey = others[0] ?? seat;
  let maxDiv = -1;
  for (const other of others) {
    const oCard = round1[other];
    if (!oCard) continue;
    let div = 0;
    for (const opt of setup.options) {
      div += Math.abs((myR1.optionScores[opt.id] ?? 5) - (oCard.optionScores[opt.id] ?? 5));
    }
    if (div > maxDiv) {
      maxDiv = div;
      opponent = other;
    }
  }

  // Pick strongest constructive concession partner (second distinct seat with high weight)
  const concessionPartner =
    others.find((k) => k !== opponent && setup.weights[k].weight >= 2) ??
    others.find((k) => k !== opponent) ??
    opponent;

  const oppAdvisor = SEAT_BY_KEY[opponent];
  const conAdvisor = SEAT_BY_KEY[concessionPartner];
  const oppR1 = round1[opponent]!;
  const conR1 = round1[concessionPartner]!;

  // Compute realistic score updates in Round 2 (slight convergence when concessions bite, or sharper divergence under unanimity challenge)
  const newScores: Record<string, number> = {};
  const isUnanimityChallenger = Boolean(cruxes.unanimousTriggered && cruxes.pressure[seat]);

  for (const opt of setup.options) {
    let val = myR1.optionScores[opt.id] ?? 5;
    if (isUnanimityChallenger && opt.id === myR1.recommendedOptionId) {
      val -= 0.9; // Anti-groupthink discipline lowers overconfident consensus
    } else if (opt.riskProfile === "staged") {
      // Staged option gains modest credibility when capital/economics concessions are incorporated
      val += seat === "capital" || seat === "economics" ? 0.3 : 0.2;
    } else if (opt.riskProfile === "aggressive" && (oppR1.ruinRisk === "likely" || conR1.ruinRisk === "likely")) {
      // Hearing a credible ruin-risk argument pulls aggressive option down slightly
      val -= 0.5;
    }
    newScores[opt.id] = clampScore(val, 1.2, 9.5);
  }

  const sortedOpts = [...setup.options].sort((a, b) => newScores[b.id] - newScores[a.id]);
  const newTop = sortedOpts[0];
  const oldTopScore = myR1.optionScores[newTop.id] ?? 5;
  const scoreDelta = Math.round((newScores[newTop.id] - oldTopScore) * 10) / 10;
  const moved = newTop.id !== myR1.recommendedOptionId || Math.abs(scoreDelta) >= 0.4;

  // Preserve ruinRisk if cash runway is critical (<= 6 mo) or unmitigated aggressive risk persists
  const runwayAcute = setup.financials.runwayMonths !== null && setup.financials.runwayMonths <= 6;
  const ruinRisk: RuinRisk =
    myR1.ruinRisk === "likely" && (runwayAcute || newTop.riskProfile === "aggressive")
      ? "likely"
      : myR1.ruinRisk === "likely" && setup.options.some((o) => o.riskProfile === "aggressive" && (newScores[o.id] ?? 0) >= 6.5)
        ? "likely"
        : myR1.ruinRisk === "likely"
          ? "possible"
          : myR1.ruinRisk;

  const newPillar = clampScore(myR1.pillarScore + (scoreDelta > 0 ? 0.2 : scoreDelta < 0 ? -0.3 : 0), 2.0, 9.4);

  const conditionsBySeat: Record<SeatKey, string[]> = {
    scale: [
      "Instrument weekly automated unit tracking before scaling beyond the initial pilot cohort.",
      "Keep all partner agreements cleanly reversible inside 60 days.",
    ],
    demand: [
      "Confirm >=32% organic 90-day repeat rate in the test cohort before rolling out pricing or channel shifts.",
      "Validate full-price conversion without temporary launch discounting.",
    ],
    economics: [
      "Require positive CM2 contribution per unit after GST, logistics, returns, and channel fees by Day 30.",
      "Pause expansion automatically if blended CAC payback stretches past 75 days.",
    ],
    brand: [
      "Protect channel price parity using distinct SKU/pack sizing so core brand equity is never undercut.",
      "Pair any price or retail shift with clear visual value cues and customer messaging.",
    ],
    distribution: [
      "Cap distributor credit at 15 days (or bank guarantee) and measure weekly secondary sell-through.",
      "Unlock Phase 2 store expansion only after 70%+ reorder velocity in Pilot Cluster 1.",
    ],
    org: [
      "Appoint one dedicated P&L owner with a written RACI charter before Day 1 launch.",
      "Review KPI scorecards bi-weekly without pulling founders off core revenue operations.",
    ],
    contrarian: ["Name the assumption that would break this plan and test it first."],
    speed: ["Show weekly contribution per order in the pilot cohort before adding cities."],
    bootstrap: ["Fund the first phase from operating cash flow before any outside money."],
    capital: [
      "Ring-fence pilot cash outlay to <=12% of current bank reserves with a hard stop-loss gate.",
      "Maintain >=10 months minimum operating cash runway under a -30% revenue downside case.",
    ],
  };

  return {
    round: 2,
    seat,
    disagreeWith: opponent,
    disagreeSummary: `${oppAdvisor.shortName} over-indexes on ${oppAdvisor.pillar.toLowerCase()} (backing Option ${oppR1.recommendedOptionId}) while discounting ${SEAT_BY_KEY[seat].dimension.toLowerCase()}.`,
    rebuttal: `${oppAdvisor.shortName}'s Round 1 call ("${oppR1.call.slice(0, 90)}") assumes execution friction stays flat. Under ${SEAT_BY_KEY[seat].signatureFrameworks[1] ?? SEAT_BY_KEY[seat].signatureFrameworks[0]}, that gap breaks first in Indian operating conditions unless Option ${newTop.id} enforces staged proof.`,
    concedeTo: concessionPartner,
    concession: `${conAdvisor.shortName} makes a valid point on ${conAdvisor.dimension.toLowerCase()} — I tightened my conditions so ${conAdvisor.pillar.toLowerCase()} stays protected during rollout.`,
    cruxResponses: cruxes.cruxes.map(
      (c) => `${c.dimension}: favor Option ${newTop.id} with explicit Day-30 numeric checkpoints rather than an unhedged leap.`,
    ),
    stance: stanceFromScore(newScores[newTop.id]),
    recommendedOptionId: newTop.id,
    optionScores: newScores,
    pillarScore: newPillar,
    confidence: Math.min(5, Math.max(2, myR1.confidence + (moved ? 0 : 1) - (isUnanimityChallenger ? 1 : 0))),
    ruinRisk,
    moved,
    moveSummary: moved
      ? newTop.id !== myR1.recommendedOptionId
        ? `Shifted from Option ${myR1.recommendedOptionId} to Option ${newTop.id} after Round 1 cross-examination.`
        : `Adjusted Option ${newTop.id} by ${scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta} pts after weighing ${conAdvisor.shortName}'s constraints.`
      : `Held firm on Option ${newTop.id}; Round 1 arguments reinforced my core ${SEAT_BY_KEY[seat].dimension.toLowerCase()} thesis.`,
    scoreDelta,
    conditionsForYes: conditionsBySeat[seat],
  };
}

export function synthesizeDraftResolution(
  setup: CouncilSetup,
  round2: Partial<Record<SeatKey, Round2Card>>,
): DraftResolution {
  const scores = computeWeightedOptionScores(setup.activeSeats, round2, setup.weights, setup.options);
  const top = [...scores].sort((a, b) => b.score - a.score)[0];
  const optDef = setup.options.find((o) => o.id === top.optionId)!;

  // Deduplicate top conditions weighted by seat importance
  const orderedSeats = [...setup.activeSeats].sort((a, b) => setup.weights[b].weight - setup.weights[a].weight);
  const mergedConditions: string[] = [];
  for (const k of orderedSeats) {
    const firstCond = round2[k]?.conditionsForYes[0];
    if (firstCond && mergedConditions.length < 4 && !mergedConditions.includes(firstCond)) {
      mergedConditions.push(firstCond);
    }
  }

  const provisionalBand = optDef.isBaselineHold
    ? "DO NOT PROCEED"
    : top.score >= 7.5
      ? "GO"
      : top.score >= 6.0
        ? "GO WITH CONDITIONS"
        : top.score >= 4.5
          ? "RESHAPE"
          : "DO NOT PROCEED";

  return {
    recommendedOptionId: top.optionId,
    provisionalBand,
    recommendation: `Proceed with Option ${top.optionId} (${top.label}) under strict staged milestones rather than an unhedged commitment, protecting working capital and unit margins while validating demand.`,
    conditions: mergedConditions,
    nextSteps: [
      {
        when: "Days 1–7",
        action: "Lock SKU/channel unit-economics waterfall, ring-fence pilot budget cap, and name a single execution owner.",
        ownerPillar: "economics",
      },
      {
        when: "Days 8–30",
        action: `Execute bounded live pilot for Option ${top.optionId} with weekly secondary off-take, repeat cohort, and collection audits.`,
        ownerPillar: orderedSeats[0] ?? "distribution",
      },
      {
        when: "Day 45 Gate",
        action: "Convene Boardroom review: scale only if every numeric condition passes; otherwise trigger kill criteria cleanly.",
        ownerPillar: "capital",
      },
    ],
    cheapestTest: `Run a 21-day ring-fenced micro-pilot (<=10% of bank cash, single cohort/city) validating real conversion, CM2 margin, and payment collection before signing any multi-quarter commitment.`,
    killCriteria: `Abort or reshape immediately at Day 30 if CM2 contribution falls negative, credit/receivables stretch >10 days past contract, or repeat/conversion lags baseline by >25%.`,
  };
}

export function synthesizeRound3Card(
  setup: CouncilSetup,
  seat: SeatKey,
  round2: Partial<Record<SeatKey, Round2Card>>,
  draft: DraftResolution,
): Round3Card {
  const r2 = round2[seat]!;
  const draftOptScore = r2.optionScores[draft.recommendedOptionId] ?? 6.0;
  const aligned = r2.recommendedOptionId === draft.recommendedOptionId;

  let vote: VoteChoice = "Endorse";
  if (r2.ruinRisk === "likely" && draftOptScore < 6.0) {
    vote = "Dissent";
  } else if (!aligned && draftOptScore < 5.5) {
    vote = "Dissent";
  } else if (!aligned || draftOptScore < 7.2 || r2.ruinRisk === "possible") {
    vote = "Endorse with Amendment";
  }

  const adjustedScores = { ...r2.optionScores };
  if (vote !== "Dissent") {
    adjustedScores[draft.recommendedOptionId] = clampScore(draftOptScore + 0.3, 1.5, 9.6);
  }

  const finalResolutionScore = clampScore(
    vote === "Endorse" ? Math.max(7.6, draftOptScore + 0.4) : vote === "Endorse with Amendment" ? Math.max(6.2, draftOptScore) : Math.min(4.6, draftOptScore),
    2.0,
    9.5,
  );

  const advisor = SEAT_BY_KEY[seat];
  const amendmentOrDissent =
    vote === "Endorse"
      ? ""
      : vote === "Endorse with Amendment"
        ? `Require explicit ${advisor.dimension.toLowerCase()} sign-off at the Day-30 gate before releasing Phase 2 capital.`
        : `Cannot endorse until ${advisor.pillar.toLowerCase()} downside exposure is structurally capped below ruin threshold.`;

  const oneLiners: Record<SeatKey, string> = {
    scale: "Build reversible digital rails first; never lock operational complexity ahead of proven repeatability.",
    demand: "Real demand is what customers reorder at full price after discounts and launch hype fade.",
    economics: "Blended averages lie — audit contribution margin per SKU and per channel every Friday.",
    brand: "Protect pricing power and channel hygiene; once a brand becomes a discount commodity, recovery takes years.",
    distribution: "Primary billing is not a sale until the end consumer pulls inventory off the shelf and cash clears the bank.",
    org: "Strategy without a single accountable P&L owner and clear decision rights turns into founder burnout.",
    contrarian: "Find the assumption everyone shares and test its opposite before you commit.",
    speed: "Speed only helps when each extra order costs less to serve; otherwise it is a faster way to lose.",
    bootstrap: "Patience and a deep product are a funding source; do not sell control for money you may not need.",
    capital: "Survival is prerequisite to scale — never bet your working capital on someone else's payment discipline.",
  };

  return {
    round: 3,
    seat,
    vote,
    optionScores: adjustedScores,
    finalResolutionScore,
    finalPillarScore: clampScore(r2.pillarScore + (vote === "Endorse" ? 0.2 : 0), 2.0, 9.5),
    ruinRisk: r2.ruinRisk,
    amendmentOrDissent,
    oneLineForFounder: oneLiners[seat],
  };
}

export function synthesizeConsultAnswer(
  seat: SeatKey,
  question: string,
  decisionContext: string,
  financials: ParsedFinancials,
): ConsultResponse {
  const advisor = SEAT_BY_KEY[seat];
  const revStr = formatInrLakhs(financials.monthlyRevenueLakhs);
  const cashStr = formatInrLakhs(financials.cashInBankLakhs);
  const frameworkUsed = advisor.signatureFrameworks[0];

  const call = `From a ${advisor.pillar.toLowerCase()} standpoint, tie your answer to verifiable cash and cohort behavior before committing irreversible capital.`;

  const reasoning = [
    `${frameworkUsed}: evaluating "${question.trim().slice(0, 110)}" against your business context (${revStr} monthly revenue, ${cashStr} cash reserves), the decisive constraint is ${advisor.dimension.toLowerCase()}.`,
    `Avoid optimizing for vanity growth signals; isolate a 2–3 week measurable test with an explicit stop-loss threshold before changing company-wide commitments.`,
    decisionContext
      ? `In the context of your boardroom brief, enforce a hard review checkpoint so ${advisor.pillar.toLowerCase()} stays aligned with the weighted council resolution.`
      : `Document baseline numbers today so you can measure true incremental lift cleanly after 30 days.`,
  ];

  const thisWeekAction = `Run a focused 14-day audit on ${advisor.dimension.toLowerCase()} and write down the exact threshold number that flips your decision from no to yes.`;
  const questionBack = advisor.coreQuestion;

  return {
    seat,
    advisorName: advisor.name,
    pillar: advisor.pillar,
    engineMode: "ANALYTICAL_ENGINE",
    call,
    frameworkUsed,
    reasoning,
    thisWeekAction,
    questionBack,
  };
}

export function buildFaultLineStories(
  cruxes: CruxSynthesis,
  verdictOptId: string,
): VerdictPayload["faultLineResolutions"] {
  return cruxes.cruxes.map((c) => ({
    crux: c.question,
    resolution: `Resolved in favor of Option ${verdictOptId} by pairing growth upside with hard Day-30 numeric gates and capped downside exposure across ${c.sides.map((s) => s.seats.map((k) => SEAT_BY_KEY[k].shortName).join(", ")).join(" vs. ")}.`,
  }));
}
