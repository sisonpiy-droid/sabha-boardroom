import { SEAT_KEYS } from "./seats";
import type {
  CouncilMode,
  DecisionCategory,
  DecisionOption,
  ParsedFinancials,
  SeatKey,
  SeatWeight,
} from "./types";

function parseInrAmountToLakhs(text: string, regex: RegExp): number | null {
  const m = text.match(regex);
  if (!m) return null;
  const raw = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(raw) || raw < 0) return null;
  const unit = (m[2] || "").toLowerCase();
  if (unit.startsWith("cr")) return Math.round(raw * 100 * 100) / 100;
  if (unit.startsWith("l") || unit.startsWith("lac")) return Math.round(raw * 100) / 100;
  if (unit === "k" || unit.startsWith("thousand")) return Math.round((raw / 100) * 100) / 100;
  return Math.round(raw * 100) / 100;
}

function parsePct(text: string, regex: RegExp): number | null {
  const m = text.match(regex);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return Math.round(n * 10) / 10;
}

function parseIntMatch(text: string, regex: RegExp): number | null {
  const m = text.match(regex);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

export function detectDecisionCategory(prompt: string): DecisionCategory {
  const p = prompt.toLowerCase();
  if (/(kirana|general trade|distributor|super-stockist|retail store|offline store|pan-india distribution)/i.test(p)) {
    return "distribution_gt";
  }
  if (/(quick commerce|blinkit|zepto|instamart|10-minute|dark store)/i.test(p) && !/kirana/.test(p)) {
    return "quick_commerce";
  }
  if (/(vc|series [a-c]|seed round|fundrais|angel|valuation|post-money|pre-money|equity|bootstrap|dilution|term sheet)/i.test(p)) {
    return "fundraising";
  }
  if (/(family business|succession|father|uncle|cousin|professional ceo|hand over|managing director|co-founder split|promoter)/i.test(p)) {
    return "succession_org";
  }
  if (/(go-to-market|gtm|market entry|first customers|icp\b|sales motion|outbound|product-led|plg|launch plan|positioning)/i.test(p)) {
    return "gtm_launch";
  }
  if (/(price|pricing|mrp|raise to ₹|discount|pack size|subscription tier|margin squeeze)/i.test(p)) {
    return "pricing";
  }
  if (/(celebrity|cricketer|endorsement|brand campaign|influencer|creator|meta ads|performance marketing|tv ad|ipl)/i.test(p)) {
    return "brand_marketing";
  }
  if (/(expand|expansion|new city|new market|new product|new line|acquire|acquisition|\bhire\b|open a|open new|invest|₹|\brs\.?\s?\d|revenue|margin)/i.test(p)) {
    return "expansion_product";
  }
  return "open_question";
}

export function parseIndianFinancials(prompt: string): ParsedFinancials {
  // Monthly revenue or MRR
  let monthlyRevenueLakhs =
    parseInrAmountToLakhs(
      prompt,
      /(?:monthly revenue|mrr|does|doing|revenue(?:\s+is|\s+of)?|sales(?:\s+of)?)\s*(?:is|of|at|around|about)?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs|k)?\s*(?:a\s+month|per\s+month|monthly|\/mo|mrr)/i,
    ) ??
    parseInrAmountToLakhs(
      prompt,
      /(?:₹|rs\.?|inr)\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs)\s*(?:a\s+month|per\s+month|monthly|monthly revenue|mrr)/i,
    );

  // Annual revenue fallback (divide by 12)
  if (monthlyRevenueLakhs === null) {
    const annual = parseInrAmountToLakhs(
      prompt,
      /(?:₹|rs\.?|inr)\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs)\s*(?:annual|yearly|arr|turnover|revenue)/i,
    );
    if (annual !== null) {
      monthlyRevenueLakhs = Math.round((annual / 12) * 100) / 100;
    }
  }

  const grossMarginPct =
    parsePct(prompt, /(?:gross margin|net margin|margin(?:\s+after\s+gst[^,\d]{0,25})?)\s*(?:is|of|at|about|around)?\s*(\d[\d.]*)\s*%/i) ??
    parsePct(prompt, /(\d[\d.]*)\s*%\s*(?:gross|net|contribution)?\s*margin/i);

  const cashInBankLakhs =
    parseInrAmountToLakhs(
      prompt,
      /(?:cash(?:\s+in(?:\s+the)?\s+bank)?|bank balance|reserves?)\s*(?:is|of|at)?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs)/i,
    ) ??
    parseInrAmountToLakhs(
      prompt,
      /(?:₹|rs\.?|inr)\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs)\s*(?:in\s+(?:the\s+)?bank|cash)/i,
    );

  const monthlyBurnLakhs =
    parseInrAmountToLakhs(
      prompt,
      /(?:monthly\s+)?burn\s*(?:is|of|at)?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs)/i,
    ) ??
    parseInrAmountToLakhs(
      prompt,
      /(?:₹|rs\.?|inr)\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs)\s*(?:monthly\s+)?burn/i,
    );

  const creditDays =
    parseIntMatch(prompt, /(\d[\d,]*)\s*(?:-|\s)?days?\s*(?:of\s+)?(?:credit|receivables?)/i) ??
    parseIntMatch(prompt, /(?:credit|receivables?)\s*(?:at|of|is)?\s*(\d[\d,]*)\s*days?/i);

  const tradeMarginPct = parsePct(prompt, /(\d[\d.]*)\s*%\s*(?:trade|distributor|retailer|channel)\s*margin/i);

  const repeatRatePct =
    parsePct(prompt, /repeat(?:\s+rate)?\s*(?:is|of|at)?\s*(\d[\d.]*)\s*%/i) ??
    parsePct(prompt, /(\d[\d.]*)\s*%\s*(?:90-day\s+)?(?:repeat|retention)/i);

  const teamSize =
    parseIntMatch(prompt, /team\s*(?:of|size)?\s*(\d[\d,]*)/i) ??
    parseIntMatch(prompt, /(\d[\d,]*)\s*(?:employees|people|staff|members)/i);

  const raiseAmountLakhs =
    parseInrAmountToLakhs(
      prompt,
      /(?:offers?|raise|raising|cheque\s+of|round\s+of|spend)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs)/i,
    );

  const valuationLakhs = parseInrAmountToLakhs(
    prompt,
    /(?:at|valuation\s+of)\s*(?:₹|rs\.?|inr)\s*(\d[\d,.]*)\s*(crore|cr|lakh|lakhs|lac|lacs)\s*(?:post-money|pre-money|valuation)?/i,
  );

  const storeCountTarget = parseIntMatch(prompt, /(\d[\d,]*)\s*(?:kirana|retail|offline)?\s*stores?/i);

  const runwayMonths =
    cashInBankLakhs !== null && monthlyBurnLakhs !== null && monthlyBurnLakhs > 0
      ? Math.round((cashInBankLakhs / monthlyBurnLakhs) * 10) / 10
      : null;

  const monthlyGrossProfitLakhs =
    monthlyRevenueLakhs !== null && grossMarginPct !== null
      ? Math.round(monthlyRevenueLakhs * (grossMarginPct / 100) * 100) / 100
      : null;

  const impliedDilutionPct =
    raiseAmountLakhs !== null && valuationLakhs !== null && valuationLakhs > raiseAmountLakhs
      ? Math.round((raiseAmountLakhs / valuationLakhs) * 1000) / 10
      : null;

  // Working capital lockup estimate if credit days and revenue exist (credit float + 20% safety buffer for inventory)
  const workingCapitalLockupLakhs =
    creditDays !== null && monthlyRevenueLakhs !== null
      ? Math.round(monthlyRevenueLakhs * (creditDays / 30) * 0.75 * 100) / 100
      : null;

  const channels: string[] = [];
  if (/(amazon|flipkart|marketplace)/i.test(prompt)) channels.push("Marketplaces");
  if (/(own site|own website|d2c|shopify)/i.test(prompt)) channels.push("Own D2C");
  if (/(blinkit|zepto|instamart|quick commerce)/i.test(prompt)) channels.push("Quick Commerce");
  if (/(kirana|general trade|distributor|stockist)/i.test(prompt)) channels.push("General Trade / Kirana");
  if (/(modern trade|retail store|malls|offline)/i.test(prompt)) channels.push("Modern Trade / Retail");
  if (/(b2b|saas|enterprise|ca firm|oem|export)/i.test(prompt)) channels.push("B2B / Direct Sales");

  const hasFamilyInvolvement = /(family|father|mother|uncle|brother|sister|cousin|promoter|next generation)/i.test(prompt);

  const leanMatch = prompt.match(/(?:i(?:'m| am)?\s+leaning\s+toward|leaning\s+towards?|i\s+want\s+to)\s+([^.?!\n]{8,140})/i);
  const founderLean = leanMatch ? leanMatch[1].trim() : null;

  return {
    monthlyRevenueLakhs,
    grossMarginPct,
    cashInBankLakhs,
    monthlyBurnLakhs,
    runwayMonths,
    creditDays,
    tradeMarginPct,
    repeatRatePct,
    teamSize,
    raiseAmountLakhs,
    valuationLakhs,
    impliedDilutionPct,
    workingCapitalLockupLakhs,
    monthlyGrossProfitLakhs,
    storeCountTarget,
    hasFamilyInvolvement,
    channels,
    founderLean,
  };
}

export function extractDecisionOptions(prompt: string, category: DecisionCategory): DecisionOption[] {
  const letters: Array<"A" | "B" | "C" | "D"> = ["A", "B", "C", "D"];

  // 1) Explicit (A) ... (B) ... (C) ... extraction
  const explicitMatches = [...prompt.matchAll(/\(([A-D])\)\s*([^(\n;]+?)(?=(?:,\s*(?:or\s+)?\([A-D]\)|;\s*\([A-D]\)|\.\s|$))/gi)];
  if (explicitMatches.length >= 2) {
    const parsed: DecisionOption[] = explicitMatches.slice(0, 4).map((m, idx) => {
      const label = m[2].replace(/[.,;\s]+$/, "").replace(/^or\s+/i, "").trim();
      const isStaged =
        /(pilot|test|small|smaller|partial|phase|phased|coo|250|300|angel|limited|upgrade|upgraded|selective|selectively|cluster|clusters|first|bridge|micro|kiosk|pop-up|hybrid|capped|own website while)/i.test(
          label,
        );
      const isHold =
        !isStaged &&
        /^(keep|stay|hold|pause|stop|don't|do not|wait|status quo|bootstrapped|defer)/i.test(label) ||
        (!isStaged && /(stay online|stay bootstrapped|stay on own|keep current|do not proceed|cut burn|pause brand|stop all)/i.test(label));
      return {
        id: letters[idx],
        label: label.charAt(0).toUpperCase() + label.slice(1),
        isBaselineHold: isHold,
        riskProfile: isHold ? "conservative" : isStaged ? "staged" : "aggressive",
      };
    });
    if (!parsed.some((o) => o.isBaselineHold) && parsed.length < 4) {
      parsed.push({
        id: letters[parsed.length],
        label: "Hold current course and defer major commitment",
        isBaselineHold: true,
        riskProfile: "conservative",
      });
    }
    return parsed;
  }

  // 2) "Should I/we X, Y, or Z?" extraction
  const shouldMatch = prompt.match(/should\s+(?:i|we)\s+([^?\n]{12,260})\??/i);
  if (shouldMatch) {
    const body = shouldMatch[1].trim();
    const rawParts = body
      .split(/,\s*(?:or\s+)?|\s+or\s+/i)
      .map((s) => s.trim().replace(/[?.!,]+$/, ""))
      .filter((s) => s.length >= 6);
    if (rawParts.length >= 2) {
      const parsed: DecisionOption[] = rawParts.slice(0, 3).map((part, idx) => {
        const isHold = /(keep|stay|hold|don't|do not|wait|bootstrapped|status quo)/i.test(part);
        const isStaged = /(pilot|test|small|only|one city|first|smaller|limited|partial)/i.test(part);
        return {
          id: letters[idx],
          label: part.charAt(0).toUpperCase() + part.slice(1),
          isBaselineHold: isHold,
          riskProfile: isHold ? "conservative" : isStaged ? "staged" : "aggressive",
        };
      });
      if (!parsed.some((o) => o.isBaselineHold) && parsed.length < 4) {
        parsed.push({
          id: letters[parsed.length],
          label: "Do not proceed now; protect cash and baseline operations",
          isBaselineHold: true,
          riskProfile: "conservative",
        });
      }
      return parsed;
    }
  }

  // 3) Category-native clean fallback options
  const defaultsByCategory: Record<DecisionCategory, DecisionOption[]> = {
    pricing: [
      { id: "A", label: "Execute full price increase across all channels", riskProfile: "aggressive" },
      { id: "B", label: "Staged price-ladder test on owned channel / upgraded SKU first", riskProfile: "staged" },
      { id: "C", label: "Hold current pricing and cut CAC / fulfillment leakage", isBaselineHold: true, riskProfile: "conservative" },
    ],
    distribution_gt: [
      { id: "A", label: "Commit to full multi-city general trade rollout now", riskProfile: "aggressive" },
      { id: "B", label: "Run a capped single-city pilot with strict 15-day credit limits", riskProfile: "staged" },
      { id: "C", label: "Stay focused on digital channels and avoid credit-heavy offline trade", isBaselineHold: true, riskProfile: "conservative" },
    ],
    quick_commerce: [
      { id: "A", label: "Shift aggressively into quick commerce across top metros", riskProfile: "aggressive" },
      { id: "B", label: "List top-margin hero SKUs selectively in 1-2 dark-store clusters", riskProfile: "staged" },
      { id: "C", label: "Hold current channel mix and protect gross margin", isBaselineHold: true, riskProfile: "conservative" },
    ],
    fundraising: [
      { id: "A", label: "Raise the full institutional VC round immediately", riskProfile: "aggressive" },
      { id: "B", label: "Take a smaller strategic / non-dilutive growth bridge", riskProfile: "staged" },
      { id: "C", label: "Stay bootstrapped and fund growth from operating cash flow", isBaselineHold: true, riskProfile: "conservative" },
    ],
    succession_org: [
      { id: "A", label: "Hire an external professional CEO immediately", riskProfile: "aggressive" },
      { id: "B", label: "Structured phased transition with independent KPI governance & COO", riskProfile: "staged" },
      { id: "C", label: "Keep current leadership structure unchanged for now", isBaselineHold: true, riskProfile: "conservative" },
    ],
    brand_marketing: [
      { id: "A", label: "Commit major upfront budget to flagship celebrity/brand campaign", riskProfile: "aggressive" },
      { id: "B", label: "Deploy measurable creator + cohort performance tests with stage gates", riskProfile: "staged" },
      { id: "C", label: "Preserve cash and focus on organic retention & referral loops", isBaselineHold: true, riskProfile: "conservative" },
    ],
    gtm_launch: [
      { id: "A", label: "Launch broadly across all segments and channels now", riskProfile: "aggressive" },
      { id: "B", label: "Win one narrow customer segment and one channel first, then widen", riskProfile: "staged" },
      { id: "C", label: "Delay the launch and keep refining the product with design partners", isBaselineHold: true, riskProfile: "conservative" },
    ],
    open_question: [
      { id: "A", label: "Launch broadly across all segments and channels now", riskProfile: "aggressive" },
      { id: "B", label: "Win one narrow customer segment and one channel first, then widen", riskProfile: "staged" },
      { id: "C", label: "Delay the launch and keep refining the product with design partners", isBaselineHold: true, riskProfile: "conservative" },
    ],
    expansion_product: [
      { id: "A", label: "Execute the full strategic bet immediately", riskProfile: "aggressive" },
      { id: "B", label: "Run a bounded 4-week reversible pilot with hard kill criteria", riskProfile: "staged" },
      { id: "C", label: "Do not proceed; double down on core profitable line", isBaselineHold: true, riskProfile: "conservative" },
    ],
  };

  return defaultsByCategory[category];
}

export function deriveTitle(prompt: string, category: DecisionCategory): string {
  const clean = prompt.trim().replace(/\s+/g, " ");
  const qMatch = clean.match(/should\s+(?:i|we)\s+([^?.!]{10,64})/i);
  if (qMatch) {
    const words = qMatch[1].trim().split(/\s+/).slice(0, 7).join(" ");
    return words.charAt(0).toUpperCase() + words.slice(1).replace(/[,:;]+$/, "");
  }
  const map: Record<DecisionCategory, string> = {
    pricing: "Channel Pricing & Margin Strategy",
    distribution_gt: "Kirana General Trade Expansion Bet",
    quick_commerce: "Quick Commerce Channel Transition",
    fundraising: "Capital Raise vs Bootstrapped Growth",
    succession_org: "Leadership Succession & Governance Plan",
    brand_marketing: "Brand Spend & Acquisition Allocation",
    expansion_product: "Strategic Growth & Capital Allocation",
    gtm_launch: "Go-to-Market Launch Plan",
    open_question: "Open question",
  };
  return map[category];
}

type CoreSeat = Exclude<SeatKey, "speed" | "bootstrap" | "contrarian">;
const W = (w: 1 | 2 | 3, r: string) => ({ w, r });
const EXTRA_WEIGHTS: Record<DecisionCategory, Record<"speed" | "bootstrap", { w: 1 | 2 | 3; r: string }>> = {
  pricing: { speed: W(1, "Pricing tests are quick but not a speed contest"), bootstrap: W(2, "Self-funded margin discipline favours patient pricing") },
  distribution_gt: { speed: W(2, "Density per route decides if speed pays"), bootstrap: W(2, "Credit-heavy trade tests whether growth can be self-funded") },
  quick_commerce: { speed: W(3, "Hyperlocal density and contribution margin are his home ground"), bootstrap: W(1, "Capital-hungry channel; patience less relevant") },
  fundraising: { speed: W(2, "Capital buys speed, if the margin trend supports it"), bootstrap: W(3, "Whether outside money is needed at all is his core question") },
  succession_org: { speed: W(1, "Not a speed decision"), bootstrap: W(2, "Long-term, self-reliant institution building") },
  brand_marketing: { speed: W(1, "Big-bang spend is not execution speed"), bootstrap: W(2, "Product depth versus paid attention") },
  expansion_product: { speed: W(2, "Learning velocity gates the expansion"), bootstrap: W(2, "Product depth and patience check the bet") },
  gtm_launch: { speed: W(3, "Launch tempo, one city or cohort at a time"), bootstrap: W(2, "Can the product sell itself without a large budget") },
  open_question: { speed: W(3, "Launch tempo, one city or cohort at a time"), bootstrap: W(2, "Can the product sell itself without a large budget") },
};

export function computeSeatWeights(
  category: DecisionCategory,
  financials: ParsedFinancials,
  customOverrides?: Partial<Record<SeatKey, 1 | 2 | 3>>,
): Record<SeatKey, SeatWeight> {
  const baseByCategory: Record<DecisionCategory, Record<CoreSeat, { w: 1 | 2 | 3; r: string }>> = {
    pricing: {
      scale: { w: 1, r: "Long-term category headroom affected indirectly" },
      demand: { w: 3, r: "Decision hinges on consumer elasticity and repeat retention" },
      economics: { w: 3, r: "Directly alters CM2 unit contribution and CAC payback" },
      brand: { w: 2, r: "Price architecture shapes brand credibility and perceived quality" },
      distribution: { w: 2, r: "Channel price parity across marketplaces vs D2C matters" },
      org: { w: 1, r: "Minimal organizational restructuring needed" },
      capital: { w: 2, r: "Margin expansion impacts cash runway and burn rate" },
    },
    distribution_gt: {
      scale: { w: 2, r: "Tests multi-tier Bharat expansion readiness" },
      demand: { w: 2, r: "Tier-2/3 pull may differ sharply from metro quick-commerce buyers" },
      economics: { w: 2, r: "30% trade margins compress per-unit contribution" },
      brand: { w: 1, r: "Shelf visibility helps awareness but secondary to cash math" },
      distribution: { w: 3, r: "Core channel architecture, distributor incentives, and fill-rate bet" },
      org: { w: 2, r: "Field sales oversight and distributor collections strain lean teams" },
      capital: { w: 3, r: "Credit days create acute working-capital lockup and ruin risk" },
    },
    quick_commerce: {
      scale: { w: 2, r: "Piggybacks on India's fast-scaling urban fulfillment rails" },
      demand: { w: 2, r: "Impulse replenishment vs planned discovery alters repeat mix" },
      economics: { w: 3, r: "Take-rates, listing fees, and ad-spend dictate true CM2" },
      brand: { w: 2, r: "Category discovery vs brand dilution in search-led apps" },
      distribution: { w: 3, r: "Direct channel economics and dark-store fill-rate governance" },
      org: { w: 1, r: "Inventory ops complexity manageable with modest staffing" },
      capital: { w: 2, r: "Inventory lockup across dark stores ties up working capital" },
    },
    fundraising: {
      scale: { w: 3, r: "Determines 5-year market-capture pace and category winner odds" },
      demand: { w: 2, r: "Validates whether market pull can absorb rapid capital deployment" },
      economics: { w: 2, r: "Unit economics decide whether capital compounds or subsidizes burn" },
      brand: { w: 1, r: "Secondary signaling benefit from institutional investors" },
      distribution: { w: 1, r: "Sales hiring speed is downstream of capital choice" },
      org: { w: 2, r: "Board governance, ESOPs, and rapid team scaling shift culture" },
      capital: { w: 3, r: "Core dilution, runway optionality, and valuation-overhang call" },
    },
    succession_org: {
      scale: { w: 2, r: "Professionalization unlocks export and multi-plant scale" },
      demand: { w: 1, r: "OEM customer relationships stay steady if transition is smooth" },
      economics: { w: 2, r: "Operating discipline on 9% net margins and receivables" },
      brand: { w: 1, r: "Institutional credibility with large OEM buyers" },
      distribution: { w: 1, r: "Existing B2B accounts need continuity, not channel overhaul" },
      org: { w: 3, r: "Decision lives in promoter governance, succession, and family alignment" },
      capital: { w: 3, r: "Receivables and balance-sheet risk during leadership handover" },
    },
    brand_marketing: {
      scale: { w: 1, r: "Category awareness helps top-of-funnel scale" },
      demand: { w: 2, r: "Repeat pull determines whether awareness converts to lifetime value" },
      economics: { w: 2, r: "CAC payback and gross profit coverage of upfront spend" },
      brand: { w: 3, r: "Core brand equity, attention ROI, and creative leverage decision" },
      distribution: { w: 2, r: "Awareness must convert across stocked retail/digital shelves" },
      org: { w: 1, r: "Execution runs through agencies and lean marketing team" },
      capital: { w: 3, r: "Upfront non-refundable cash outlay directly cuts runway" },
    },
    gtm_launch: {
      scale: { w: 1, r: "Rails matter later; first win a beachhead" },
      demand: { w: 3, r: "Who pays, why they switch, and what behaviour changes decide the launch" },
      economics: { w: 2, r: "Acquisition cost and payback bound how fast you can push" },
      brand: { w: 2, r: "Positioning and trust shape early conversion" },
      distribution: { w: 3, r: "Channel choice and the smallest real bet are the launch" },
      org: { w: 1, r: "Needs a named owner but is not the crux" },
      capital: { w: 2, r: "Launch spend must leave runway" },
    },
    open_question: {
      scale: { w: 1, r: "Rails matter later; first win a beachhead" },
      demand: { w: 3, r: "Who pays, why they switch, and what behaviour changes decide the launch" },
      economics: { w: 2, r: "Acquisition cost and payback bound how fast you can push" },
      brand: { w: 2, r: "Positioning and trust shape early conversion" },
      distribution: { w: 3, r: "Channel choice and the smallest real bet are the launch" },
      org: { w: 1, r: "Needs a named owner but is not the crux" },
      capital: { w: 2, r: "Launch spend must leave runway" },
    },
    expansion_product: {
      scale: { w: 3, r: "Strategic positioning and multi-year compounding leverage" },
      demand: { w: 2, r: "Customer switching pull validates product-market fit" },
      economics: { w: 3, r: "Contribution margin and execution velocity gate viability" },
      brand: { w: 2, r: "Category narrative and differentiation" },
      distribution: { w: 2, r: "Go-to-market channel readiness" },
      org: { w: 1, r: "Team bandwidth check" },
      capital: { w: 2, r: "Runway and downside exposure check" },
    },
  };

  const base = { ...baseByCategory[category], ...EXTRA_WEIGHTS[category] } as Record<SeatKey, { w: 1 | 2 | 3; r: string }>;
  const result = {} as Record<SeatKey, SeatWeight>;

  for (const key of SEAT_KEYS) {
    let weight: 1 | 2 | 3 = base[key].w;
    let reason = base[key].r;

    if (key === "org" && financials.hasFamilyInvolvement && weight < 3) {
      weight = 3;
      reason = "Family/promoter dynamics make governance and decision rights mission-critical";
    }
    if (key === "capital" && financials.runwayMonths !== null && financials.runwayMonths < 9) {
      weight = 3;
      reason = `Short cash runway (${financials.runwayMonths} months) elevates downside protection to priority`;
    }
    if (customOverrides && customOverrides[key]) {
      weight = customOverrides[key]!;
      reason = `${reason} (weight adjusted by founder)`;
    }
    result[key] = { seat: key, weight, reason };
  }

  return result;
}

export function selectActiveSeats(
  mode: CouncilMode,
  weights: Record<SeatKey, SeatWeight>,
  category: DecisionCategory,
): SeatKey[] {
  if (mode === "full") return [...SEAT_KEYS];

  // Quick mode: top 2 weighted seats + downside anchor (capital or scale) + sharpest contrarian pillar
  const sorted = [...SEAT_KEYS].sort((a, b) => weights[b].weight - weights[a].weight);
  const chosen: SeatKey[] = [sorted[0], sorted[1]];

  const downsideAnchor: SeatKey = !chosen.includes("capital") ? "capital" : "scale";
  if (!chosen.includes(downsideAnchor)) chosen.push(downsideAnchor);

  const contrarianByCategory: Record<DecisionCategory, SeatKey> = {
    pricing: "brand",
    distribution_gt: "economics",
    quick_commerce: "demand",
    fundraising: "org",
    succession_org: "economics",
    brand_marketing: "demand",
    expansion_product: "distribution",
    gtm_launch: "economics",
    open_question: "economics",
  };
  const contrarian = contrarianByCategory[category];
  if (SEAT_KEYS.includes(contrarian) && !chosen.includes(contrarian)) chosen.push(contrarian);

  for (const key of sorted) {
    if (chosen.length >= 4) break;
    if (!chosen.includes(key)) chosen.push(key);
  }
  return chosen.slice(0, 4);
}

export function buildMissingAssumptions(financials: ParsedFinancials): string[] {
  const assumptions: string[] = [];
  if (financials.monthlyRevenueLakhs === null) {
    assumptions.push("Monthly revenue not specified (assumed early growth stage ~₹25L/mo for stress bounds).");
  }
  if (financials.grossMarginPct === null) {
    assumptions.push("Gross margin after GST not specified (assumed 40% blended contribution baseline).");
  }
  if (financials.cashInBankLakhs === null) {
    assumptions.push("Cash reserves not stated (assumed 10 months operating liquidity cushion).");
  }
  if (financials.repeatRatePct === null) {
    assumptions.push("Customer repeat / retention rate omitted (assumed moderate 30% cohort retention).");
  }
  if (financials.creditDays === null && financials.channels.includes("General Trade / Kirana")) {
    assumptions.push("Distributor credit terms unstated (assumed standard 30-45 day Indian GT credit cycle).");
  }
  if (assumptions.length === 0) {
    assumptions.push("All core financial figures supplied by founder; macro GST/logistics rates assumed steady over 12 months.");
  }
  return assumptions;
}

export function formatInrLakhs(lakhs: number | null): string {
  if (lakhs === null || !Number.isFinite(lakhs)) return "Not stated";
  if (lakhs >= 100) {
    const cr = Math.round((lakhs / 100) * 100) / 100;
    return `₹${cr.toLocaleString("en-US")} Cr`;
  }
  return `₹${Math.round(lakhs * 10) / 10}L`;
}
