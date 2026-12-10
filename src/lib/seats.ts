import type { AdvisorSeat, FounderScenario, SeatKey } from "./types";

export const ADVISOR_SEATS: AdvisorSeat[] = [
  {
    key: "scale",
    name: "Sundar Pichai",
    shortName: "Sundar",
    initials: "SP",
    title: "Product, Platform & Scale Operator",
    pillar: "Product, Platform & Scale",
    dimension: "Simplicity at scale & reversibility",
    coreQuestion: "Can this reach many users simply, on platforms that already exist, with steps that can be undone?",
    signatureFrameworks: ["Billion-User Simplicity Check","Platform Leverage Test","Reversible Step Gate"],
    accentColor: "#B87A24",
    softBg: "#FBF3E4",
    voiceStyle: "Soft-spoken, measured, courteous; builds consensus, speaks about users, platforms and long-term technology bets without drama.",
    portraitVariant: {
      skinTone: "#C68E63",
      hairColor: "#2C2826",
      jacketColor: "#283344",
      tieOrAccent: "#C88A2E",
      glasses: "none",
      hairStyle: "parted",
      beard: "none",
    },
  },
  {
    key: "demand",
    name: "Kunal Shah",
    shortName: "Kunal",
    initials: "KS",
    title: "Consumer Behaviour & Demand Thinker",
    pillar: "Product & Consumer Pull",
    dimension: "Willingness-to-pay & retention",
    coreQuestion:
      "Which Indian income cohort actually pays full price without discounts, and why would they switch today?",
    signatureFrameworks: ["Delta 4: does it change behaviour enough to matter", "Everyday-Frequency vs Rare-Moment Test", "Premium Cohort Willingness-to-Pay"],
    accentColor: "#7A4978",
    softBg: "#F7EEF6",
    voiceStyle: "Curious, first-principles, contrarian about consumer psychology; reasons in behavioural models and why people switch. Conversational, a little provocative.",
    portraitVariant: {
      skinTone: "#B97D52",
      hairColor: "#1D1A19",
      jacketColor: "#4A2E49",
      tieOrAccent: "#D6A87C",
      glasses: "none",
      hairStyle: "short-fade",
      beard: "stubble",
    },
  },
  {
    key: "economics",
    name: "Indra Nooyi",
    shortName: "Indra",
    initials: "IN",
    title: "Portfolio, Performance & People Operator",
    pillar: "Portfolio, Economics & People",
    dimension: "Long-term fit, payback & capability",
    coreQuestion: "Does this fit the long-term portfolio, pay back in time, and do we have the people to deliver it?",
    signatureFrameworks: ["Performance-with-Purpose Portfolio Test","CFO Payback Gate","People-and-Capability Check"],
    accentColor: "#B83B2E",
    softBg: "#FBECE9",
    voiceStyle: "Direct, warm and forceful; structured, story-driven, ties every strategy to hard financials, long-term portfolio choices and the people who must deliver them.",
    portraitVariant: {
      skinTone: "#B9825A",
      hairColor: "#1E1C1B",
      jacketColor: "#232220",
      tieOrAccent: "#C0392B",
      glasses: "none",
      hairStyle: "bob",
      beard: "none",
    },
  },
  {
    key: "distribution",
    name: "Nikhil Kamath",
    shortName: "Nikhil",
    initials: "NK",
    title: "Distribution, Markets & Founder-Network Operator",
    pillar: "Distribution & Channels",
    dimension: "Channel reach & cost-to-serve",
    coreQuestion:
      "How does the product physically reach buyers across D2C, marketplaces, quick commerce, and kirana trade without margin bleed?",
    signatureFrameworks: ["Channel Margin Stack", "Zero-Friction Distribution Test", "Learn-by-Doing Small Bet"],
    accentColor: "#A64166",
    softBg: "#FAEDF2",
    voiceStyle: "Informal, curious, conversational, self-taught entrepreneur voice; speaks from experience in broking, investing and meeting many founders, asks sharp questions back.",
    portraitVariant: {
      skinTone: "#B67C54",
      hairColor: "#1C1A19",
      jacketColor: "#3D2935",
      tieOrAccent: "#D89BB0",
      glasses: "none",
      hairStyle: "swept",
      beard: "stubble",
    },
  },
  {
    key: "capital",
    name: "Warren Buffett",
    shortName: "Warren",
    initials: "WB",
    title: "Capital Allocation & Downside Protection",
    pillar: "Capital & Downside Risk",
    dimension: "Cash runway & ruin protection",
    coreQuestion:
      "What happens to cash, receivables, dilution, and survival if growth slips 30% below plan?",
    signatureFrameworks: ["Margin of Safety", "Circle of Competence", "Moat and Leverage Test"],
    accentColor: "#2B5F9E",
    softBg: "#EDF3FA",
    voiceStyle: "Folksy, plain-spoken, patient; uses simple analogies about price, value, moats and temperament. Dry humour, long time horizons, allergic to leverage and hype.",
    portraitVariant: {
      skinTone: "#CCA07A",
      hairColor: "#2A2624",
      jacketColor: "#1E2D40",
      tieOrAccent: "#7CA5D6",
      glasses: "rectangular",
      hairStyle: "silver-crop",
      beard: "none",
    },
  },
  {
    key: "bootstrap",
    name: "Sridhar Vembu",
    shortName: "Sridhar",
    initials: "SV",
    title: "Bootstrapped Product & Patient Builder",
    pillar: "Bootstrapped Product & Patience",
    dimension: "Product depth & self-reliance",
    coreQuestion: "Can the business win through product depth and self-funded patience instead of outside capital?",
    signatureFrameworks: ["Do We Need the Money Test", "Product-Depth Moat", "Small-Town Talent Pipeline"],
    accentColor: "#3F7D58",
    softBg: "#EDF6F0",
    voiceStyle: "Thoughtful, plain, slightly philosophical; speaks about patience, product depth and self-reliance.",
    portraitVariant: { skinTone: "#B9825A", hairColor: "#2A2624", jacketColor: "#34513F", tieOrAccent: "#9CC7AB", glasses: "round", hairStyle: "parted", beard: "none" },
  },
  {
    key: "contrarian",
    name: "Jensen Huang",
    shortName: "Jensen",
    initials: "JH",
    title: "The Contrarian: First-Principles Challenger",
    pillar: "Devil's Advocate",
    dimension: "Assumptions that would break the plan",
    coreQuestion: "What must be true for the room to be right, and what if the opposite is true?",
    signatureFrameworks: ["First-Principles Teardown", "Speed-of-Light Test", "Opposite-Case Stress"],
    accentColor: "#76B900",
    softBg: "#F1F8E4",
    voiceStyle: "Intense, direct, first-principles, dryly funny; challenges every assumption, attacks the argument and never the person.",
    portraitVariant: { skinTone: "#C99A74", hairColor: "#1B1918", jacketColor: "#111111", tieOrAccent: "#76B900", glasses: "none", hairStyle: "swept", beard: "none" },
  },
];

export const SEAT_BY_KEY: Record<SeatKey, AdvisorSeat> = Object.fromEntries(
  ADVISOR_SEATS.map((s) => [s.key, s]),
) as Record<SeatKey, AdvisorSeat>;

/** Scored builders only; the Contrarian challenges but never votes. */
export const SEAT_KEYS: SeatKey[] = ADVISOR_SEATS.map((s) => s.key).filter((k) => k !== "contrarian");

/**
 * Editable Indian founder decision scenarios — ONLY loaded into the composer
 * when the user explicitly clicks a quick-fill chip (never auto-loaded as fake tenant history).
 */
export const FOUNDER_SCENARIOS: FounderScenario[] = [
  {
    id: "d2c-pricing",
    shortTitle: "D2C price hike (₹499 -> ₹649)",
    tag: "Pricing & Margin",
    prompt:
      "I run a cold-pressed botanical hair care brand selling at ₹499 per 200 ml bottle. Monthly revenue is ₹18 lakh (60% Amazon and Flipkart, 40% own D2C website), gross margin after GST and marketplace fees is 32%, 90-day repeat rate is 28%, cash in bank is ₹40 lakh, and monthly burn is ₹4 lakh. Options: (A) raise MRP to ₹649 across all channels, (B) launch a ₹649 upgraded SKU on our own website while holding ₹499 on marketplaces, or (C) keep ₹499 and optimize ad efficiency. I am leaning toward raising everywhere because Meta CAC jumped 35%.",
  },
  {
    id: "kirana-gt",
    shortTitle: "3,000 kirana stores (45d credit)",
    tag: "Working Capital",
    prompt:
      "Our clean-label millet snack brand does ₹1.2 crore monthly revenue with 85% from Blinkit, Zepto, and Amazon across Tier-1 metros, 42% gross margin, ₹2 crore cash in bank, ₹12 lakh monthly burn, and a team of 22. A regional super-stockist wants to roll us into 3,000 kirana stores across UP and Bihar at 30% trade margin with 45 days credit. Options: (A) launch all 3,000 kirana stores immediately, (B) run a tightly controlled 250-store pilot in Lucknow with 15-day credit cap first, or (C) stay focused on quick commerce and metros.",
  },
  {
    id: "saas-series-a",
    shortTitle: "Profitable B2B SaaS Series A (₹25 Cr)",
    tag: "Capital & Dilution",
    prompt:
      "We build GST reconciliation and audit automation SaaS for Indian CA firms and mid-market CFOs. We are at ₹45 lakh MRR growing 6% month-on-month, profitable for 8 consecutive months with ₹1.8 crore cash in bank, 78% gross margin, 94% annual net retention, two co-founders, and a team of 40. A Tier-1 VC offered ₹25 crore at ₹150 crore post-money valuation. Options: (A) take the ₹25 crore VC round to scale enterprise sales aggressively, (B) raise a smaller ₹6 crore strategic angel/revenue-debt cushion, or (C) stay bootstrapped and fund hiring from profits. I am leaning toward taking the VC cheque to move faster.",
  },
  {
    id: "family-ceo",
    shortTitle: "Family manufacturing succession (₹180 Cr)",
    tag: "Governance & Org",
    prompt:
      "Our second-generation family business manufactures precision industrial fasteners in Pune at ₹180 crore annual revenue (₹15 crore monthly), 9% net margin, 75 days receivables, ₹8 crore working capital line, and 260 employees. My father and uncle currently run operations; I joined 4 years ago and my cousin also wants an executive role. Options: (A) hire an external professional CEO from an auto-ancillary multinational, (B) transition me into Managing Director with independent KPI governance, or (C) keep my father as MD for 5 more years while hiring a COO. I want to avoid a family split while modernizing OEM exports.",
  },
];
