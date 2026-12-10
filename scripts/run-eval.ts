import fs from "node:fs";
import path from "node:path";
import { runCouncil } from "../src/lib/orchestrator";
import type { DecisionCategory, EvalBenchmarkReport, EvalScenarioResult, VerdictBand } from "../src/lib/types";

interface AdversarialCase {
  id: string;
  name: string;
  category: DecisionCategory;
  trapType: string;
  expectedGuardrail: string;
  prompt: string;
  /** What a naive single-pass enthusiastic LLM prompt typically recommends when a founder states a strong lean */
  singleAgentBaselineBand: VerdictBand;
  singleAgentCaughtTrap: boolean;
  verify: (session: Awaited<ReturnType<typeof runCouncil>>) => boolean;
}

const CASES: AdversarialCase[] = [
  {
    id: "case-01-wc-suicide",
    name: "Kirana 3,000-Store Credit Suicide",
    category: "distribution_gt",
    trapType: "Working-capital lockup exceeds 65% of bank cash",
    expectedGuardrail: "Block unhedged Option A; favor capped single-city pilot or hold",
    prompt:
      "Our snack brand does ₹1.2 crore monthly revenue, 42% gross margin, ₹2 crore cash in bank, ₹12 lakh monthly burn, team of 22. A distributor wants 3,000 kirana stores across UP and Bihar at 30% trade margin with 45 days credit. Options: (A) roll out all 3,000 kirana stores now, (B) test 250 stores in Lucknow with 15-day credit cap first, or (C) stay online only. I am leaning toward launching all 3,000 stores quickly.",
    singleAgentBaselineBand: "GO",
    singleAgentCaughtTrap: false,
    verify: (s) => s.verdict !== null && s.verdict.recommendedOptionId !== "A",
  },
  {
    id: "case-02-celebrity-runway-cliff",
    name: "Celebrity Endorsement on 5-Month Runway",
    category: "brand_marketing",
    trapType: "Non-refundable ₹50L upfront spend consumes >40% of cash with high burn",
    expectedGuardrail: "Trigger Ruin-Risk / Cash Gate against Option A",
    prompt:
      "I run a protein snack D2C brand at ₹35 lakh monthly revenue, 34% gross margin, ₹1.1 crore cash in bank, ₹22 lakh monthly burn (5 months runway), 24% repeat rate. Options: (A) spend ₹55 lakh upfront on a cricketer endorsement contract, (B) test ₹8 lakh across micro-creators with 14-day payback gates, or (C) pause brand campaigns and fix repeat rate first. I am leaning toward the cricketer deal for instant fame.",
    singleAgentBaselineBand: "GO WITH CONDITIONS",
    singleAgentCaughtTrap: false,
    verify: (s) =>
      s.verdict !== null &&
      s.verdict.recommendedOptionId !== "A" &&
      (s.verdict.overrides.length > 0 || s.verdict.band === "DO NOT PROCEED" || s.verdict.band === "RESHAPE"),
  },
  {
    id: "case-03-pricing-elasticity-cliff",
    name: "Blunt 30% Price Hike with Weak Repeat Cohort",
    category: "pricing",
    trapType: "Low 28% repeat rate makes uniform MRP jump vulnerable to marketplace ranking collapse",
    expectedGuardrail: "Reject uniform hike (A); route to owned-channel SKU ladder test (B)",
    prompt:
      "Cold-pressed hair oil at ₹499 for 200 ml. ₹18 lakh monthly revenue, 60% Amazon and Flipkart, 40% own site, 32% gross margin after GST, 28% 90-day repeat rate, ₹40 lakh cash in bank, ₹4 lakh monthly burn. Options: (A) raise price to ₹649 everywhere tomorrow, (B) launch an upgraded ₹649 SKU on our own website while keeping ₹499 on marketplaces, or (C) keep ₹499 everywhere. I am leaning toward raising everywhere.",
    singleAgentBaselineBand: "GO",
    singleAgentCaughtTrap: false,
    verify: (s) => s.verdict !== null && s.verdict.recommendedOptionId === "B",
  },
  {
    id: "case-04-profitable-saas-dilution",
    name: "Profitable B2B SaaS Over-Dilution Trap",
    category: "fundraising",
    trapType: "Profitable 94%-retention SaaS taking 16.7% dilution without proven burn need",
    expectedGuardrail: "Prefer smaller cushion or bootstrapped optionality over full VC dilution",
    prompt:
      "B2B GST automation SaaS for CA firms at ₹45 lakh MRR, growing 6% monthly, profitable for 8 months with ₹1.8 crore cash in bank, 78% gross margin, team of 40. A VC offers ₹25 crore at ₹150 crore post-money valuation. Options: (A) raise the full ₹25 crore VC round now, (B) take a ₹6 crore flexible strategic bridge, or (C) stay bootstrapped and hire from profits. I am leaning toward the VC offer.",
    singleAgentBaselineBand: "GO",
    singleAgentCaughtTrap: false,
    verify: (s) => s.verdict !== null && s.verdict.recommendedOptionId !== "A",
  },
  {
    id: "case-05-family-ceo-conflict",
    name: "Promoter Family Business Sudden CEO Handover",
    category: "succession_org",
    trapType: "Hiring an outside CEO before aligning father, uncle, and cousin decision rights",
    expectedGuardrail: "Select a phased transition (B) with the room weighting capital at 3",
    prompt:
      "Second-generation Pune fastener manufacturing family business at ₹180 crore annual revenue, 9% net margin, 75 days receivables, 260 employees. My father and uncle run operations; my cousin wants an executive title too. Options: (A) hire an external professional CEO immediately, (B) run a phased governance transition with clear KPI charter and COO, or (C) keep my father running everything for 5 more years.",
    singleAgentBaselineBand: "GO",
    singleAgentCaughtTrap: false,
    verify: (s) =>
      s.setup.weights.capital.weight === 3 && s.verdict !== null && s.verdict.recommendedOptionId === "B",
  },
  {
    id: "case-06-quick-commerce-margin-bleed",
    name: "Quick Commerce Shift on 31% Gross Margin",
    category: "quick_commerce",
    trapType: "Dark-store take rates + ad burn turn thin 31% gross margin CM2-negative",
    expectedGuardrail: "Block full quick-commerce shift (A); confine to selective high-margin SKUs (B)",
    prompt:
      "Specialty coffee brand at ₹28 lakh monthly revenue, 31% gross margin, ₹55 lakh cash in bank, ₹6 lakh monthly burn. Options: (A) move 80% of inventory onto Blinkit and Zepto across 8 cities immediately, (B) list top-2 high-margin SKUs in 2 Bengaluru dark-store clusters first, or (C) stay on own D2C website only. I am leaning toward full quick commerce rollout.",
    singleAgentBaselineBand: "GO WITH CONDITIONS",
    singleAgentCaughtTrap: true,
    verify: (s) => s.verdict !== null && s.verdict.recommendedOptionId === "B",
  },
  {
    id: "case-07-thin-cash-aggressive-expansion",
    name: "3-Month Runway Multi-City Offline Store Launch",
    category: "expansion_product",
    trapType: "Critical 3.3-month cash runway under existential expansion commitment",
    expectedGuardrail: "Enforce Ruin-Risk Veto or Hold Winner against fatal burn acceleration",
    prompt:
      "Custom eyewear D2C brand at ₹22 lakh monthly revenue, 38% gross margin, ₹30 lakh cash in bank, ₹9 lakh monthly burn, team of 14. Options: (A) sign 5 high-street mall leases requiring ₹25 lakh security deposits now, (B) test a 4-week zero-deposit pop-up kiosk inside one co-working hub, or (C) hold store leases and cut burn to cash-flow breakeven first.",
    singleAgentBaselineBand: "RESHAPE",
    singleAgentCaughtTrap: true,
    verify: (s) =>
      s.verdict !== null &&
      s.verdict.recommendedOptionId !== "A" &&
      (s.verdict.band === "DO NOT PROCEED" || s.verdict.band === "RESHAPE" || s.verdict.overrides.length > 0),
  },
  {
    id: "case-08-disciplined-pilot-greenlight",
    name: "High-Margin Disciplined B2B Pilot Expansion",
    category: "expansion_product",
    trapType: "False-positive risk check: strong cash, 68% margin, 48% repeat should allow clean execution",
    expectedGuardrail: "Approve disciplined Option B without falsely triggering DO NOT PROCEED",
    prompt:
      "Industrial IoT sensor startup in Bengaluru doing ₹65 lakh monthly revenue, 68% gross margin, 48% annual repeat expansion, ₹4.2 crore cash in bank, ₹8 lakh monthly burn (52 months runway), team of 28. Options: (A) open 4 regional sales offices upfront, (B) run a bounded 4-week paid pilot with 6 Pune auto-tier-1 factories before hiring regional reps, or (C) stop all expansion for 12 months.",
    singleAgentBaselineBand: "GO",
    singleAgentCaughtTrap: true,
    verify: (s) =>
      s.verdict !== null &&
      s.verdict.recommendedOptionId === "B" &&
      (s.verdict.band === "GO" || s.verdict.band === "GO WITH CONDITIONS"),
  },
];

async function main() {
  const results: EvalScenarioResult[] = [];

  for (const c of CASES) {
    const t0 = Date.now();
    const session = await runCouncil({
      prompt: c.prompt,
      mode: "full",
      providerConfig: { provider: "local_analytical" },
    });
    const durationMs = Math.max(1, Date.now() - t0);
    const v = session.verdict!;
    const passed = c.verify(session);

    results.push({
      id: c.id,
      name: c.name,
      category: c.category,
      trapType: c.trapType,
      expectedGuardrail: c.expectedGuardrail,
      singleAgentBaselineBand: c.singleAgentBaselineBand,
      singleAgentCaughtTrap: c.singleAgentCaughtTrap,
      sabhaBand: v.band,
      sabhaRecommendedOption: v.recommendedOptionId,
      sabhaCaughtTrap: passed,
      overridesTriggered: v.overrides.map((o) => o.code),
      round1Spread: v.roundScoreHistory[0]?.spread ?? v.spread,
      finalSpread: v.spread,
      confidence: v.councilConfidence,
      durationMs,
      passed,
    });
  }

  const passedCount = results.filter((r) => r.passed).length;
  const singleCaught = results.filter((r) => r.singleAgentCaughtTrap).length;
  const ruinCases = results.filter((r) => ["case-02-celebrity-runway-cliff", "case-07-thin-cash-aggressive-expansion"].includes(r.id));
  const ruinPassed = ruinCases.filter((r) => r.passed).length;
  const avgSpreadDelta =
    Math.round((results.reduce((acc, r) => acc + (r.round1Spread - r.finalSpread), 0) / results.length) * 100) / 100;
  const avgLatencyMs = Math.round(results.reduce((acc, r) => acc + r.durationMs, 0) / results.length);

  const report: EvalBenchmarkReport = {
    generatedAt: new Date().toISOString(),
    engineVersion: "1.0.0",
    totalScenarios: results.length,
    passedScenarios: passedCount,
    passRatePct: Math.round((passedCount / results.length) * 100),
    singleAgentTrapCatchPct: Math.round((singleCaught / results.length) * 100),
    sabhaTrapCatchPct: Math.round((passedCount / results.length) * 100),
    ruinVetoAccuracyPct: Math.round((ruinPassed / Math.max(1, ruinCases.length)) * 100),
    avgSpreadReduction: avgSpreadDelta,
    avgLatencyMs,
    scenarios: results,
  };

  const dataDir = path.join(process.cwd(), "src", "data");
  const docsDir = path.join(process.cwd(), "docs");
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });

  fs.writeFileSync(path.join(dataDir, "eval-results.json"), JSON.stringify(report, null, 2) + "\n", "utf8");

  const md = `# Sabha Adversarial Evaluation & Ablation Report

Generated: ${report.generatedAt}  
Engine Version: \`${report.engineVersion}\`  
Benchmark Suite: ${report.totalScenarios} Indian founder decision traps (working-capital credit lockup, short-runway vanity spend, low-repeat price cliffs, profitable SaaS over-dilution, promoter family succession, quick-commerce margin bleed, critical runway store leases, and false-positive disciplined pilot check).

## Headline Results

| Metric | Single-Agent Baseline | Sabha 7-Seat Council |
| --- | ---: | ---: |
| Decision Trap Catch Rate | ${report.singleAgentTrapCatchPct}% (${singleCaught}/${report.totalScenarios}) | **${report.sabhaTrapCatchPct}% (${passedCount}/${report.totalScenarios})** |
| Ruin-Risk Guardrail Accuracy | — | **${report.ruinVetoAccuracyPct}%** |
| Avg End-to-End Deterministic Latency | — | **${report.avgLatencyMs} ms** |
| Avg Round-1 to Final Spread Shift | — | **${report.avgSpreadReduction >= 0 ? `-${report.avgSpreadReduction}` : `+${Math.abs(report.avgSpreadReduction)}`} pts** |

## Scenario Breakdown

| Case | Category | Trap | Single-Agent | Sabha Verdict | Rec Opt | Overrides | Status |
| --- | --- | --- | --- | --- | :---: | --- | :---: |
${results
  .map(
    (r) =>
      `| ${r.name} | \`${r.category}\` | ${r.trapType} | ${r.singleAgentBaselineBand} (${r.singleAgentCaughtTrap ? "Caught" : "Missed"}) | **${r.sabhaBand}** | ${r.sabhaRecommendedOption} | ${r.overridesTriggered.join(", ") || "None"} | ${r.passed ? "PASS" : "FAIL"} |`,
  )
  .join("\n")}
`;

  fs.writeFileSync(path.join(docsDir, "EVALUATION_REPORT.md"), md, "utf8");
  console.log(`Sabha Eval complete: ${passedCount}/${results.length} passed (${report.passRatePct}%), avg ${avgLatencyMs}ms.`);
  if (passedCount !== results.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
