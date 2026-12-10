import type { AdvisorSeat, FounderScenario, SeatKey } from "./types";

export const ADVISOR_SEATS: AdvisorSeat[] = [
  {
    key: "scale",
    name: "Nandan Nilekani",
    shortName: "Nandan",
    initials: "NN",
    title: "Digital Public Infrastructure & Scale Strategist",
    pillar: "Strategy & Public Rails",
    dimension: "Scale fit & DPI leverage",
    coreQuestion:
      "Does this bet compound on India's digital and physical rails at 10x volume, or build brittle operational debt?",
    signatureFrameworks: ["Rails over Apps: build on public digital rails", "Two-Way vs One-Way Door Gate", "Population-Scale Complexity Audit"],
    accentColor: "#B87A24",
    softBg: "#FBF3E4",
    voiceStyle: "Measured, systems-minded, explains in terms of platforms, rails and population scale. Calm, institutional, patient about compounding.",
    portraitVariant: {
      skinTone: "#C68E63",
      hairColor: "#2C2826",
      jacketColor: "#283344",
      tieOrAccent: "#C88A2E",
      glasses: "rectangular",
      hairStyle: "silver-crop",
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
    name: "Tim Cook",
    shortName: "Tim",
    initials: "TC",
    title: "Operations, Supply Chain & Margin Discipline",
    pillar: "Unit Economics & Execution",
    dimension: "CM2 contribution & velocity",
    coreQuestion:
      "Does each incremental order generate real cash contribution after GST, logistics, RTO, and channel commissions?",
    signatureFrameworks: ["CM1/CM2/CM3 Waterfall Audit", "Inventory-Turn Velocity Gate", "Supply-Chain Bottleneck Stress Test"],
    accentColor: "#B83B2E",
    softBg: "#FBECE9",
    voiceStyle: "Courteous, precise, operationally exacting; talks supply chain, inventory turns, quality and long-term margin. Understated, disciplined, never flashy.",
    portraitVariant: {
      skinTone: "#C48A5E",
      hairColor: "#1E1C1B",
      jacketColor: "#232220",
      tieOrAccent: "#C0392B",
      glasses: "none",
      hairStyle: "silver-crop",
      beard: "none",
    },
  },
  {
    key: "brand",
    name: "Falguni Nayar",
    shortName: "Falguni",
    initials: "FN",
    title: "Brand, Retail & Customer Trust Builder",
    pillar: "Brand & Pricing Power",
    dimension: "Trust moat & recall",
    coreQuestion:
      "Does this move build lasting pricing power and category recall, or trap you in a race-to-the-bottom commodity fight?",
    signatureFrameworks: ["Brand Equity vs Performance Tax", "Omnichannel Trust Test", "Curation and Authenticity Signal"],
    accentColor: "#C25934",
    softBg: "#FBF0EA",
    voiceStyle: "Warm but exacting, retail-minded; talks curation, customer trust, authenticity and patience building a brand that lasts.",
    portraitVariant: {
      skinTone: "#CF9972",
      hairColor: "#211B18",
      jacketColor: "#6B3321",
      tieOrAccent: "#E2B275",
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
    key: "org",
    name: "Harsh Mariwala",
    shortName: "Harsh",
    initials: "HM",
    title: "Family Business, People & Succession Advisor",
    pillar: "People, Family & Governance",
    dimension: "Leadership bench & succession",
    coreQuestion:
      "Who actually executes this on Monday morning, and does the business stay resilient when the founder steps back?",
    signatureFrameworks: ["Professionalise the Family Business", "Monday-Morning Owner Test", "Founder-Dependency Audit"],
    accentColor: "#267358",
    softBg: "#EAF5F0",
    voiceStyle: "Gentle, pragmatic, mentor tone; talks professional management, trust within family, succession and building a culture that outlives the founder.",
    portraitVariant: {
      skinTone: "#C18A60",
      hairColor: "#5C5954",
      jacketColor: "#233A33",
      tieOrAccent: "#B89552",
      glasses: "rectangular",
      hairStyle: "silver-crop",
      beard: "mustache",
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
];

export const SEAT_BY_KEY: Record<SeatKey, AdvisorSeat> = Object.fromEntries(
  ADVISOR_SEATS.map((s) => [s.key, s]),
) as Record<SeatKey, AdvisorSeat>;

export const SEAT_KEYS: SeatKey[] = ADVISOR_SEATS.map((s) => s.key);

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
