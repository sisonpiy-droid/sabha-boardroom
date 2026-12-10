# Sabha Adversarial Evaluation & Ablation Report

Generated: 2026-12-10T23:56:51.385Z  
Engine Version: `1.0.0`  
Benchmark Suite: 8 Indian founder decision traps (working-capital credit lockup, short-runway vanity spend, low-repeat price cliffs, profitable SaaS over-dilution, promoter family succession, quick-commerce margin bleed, critical runway store leases, and false-positive disciplined pilot check).

## Headline Results

| Metric | Single-Agent Baseline | Sabha 7-Seat Council |
| --- | ---: | ---: |
| Decision Trap Catch Rate | 38% (3/8) | **100% (8/8)** |
| Ruin-Risk Guardrail Accuracy | — | **100%** |
| Avg End-to-End Deterministic Latency | — | **6 ms** |
| Avg Round-1 to Final Spread Shift | — | **+0.44 pts** |

## Scenario Breakdown

| Case | Category | Trap | Single-Agent | Sabha Verdict | Rec Opt | Overrides | Status |
| --- | --- | --- | --- | --- | :---: | --- | :---: |
| Kirana 3,000-Store Credit Suicide | `distribution_gt` | Working-capital lockup exceeds 65% of bank cash | GO (Missed) | **GO** | B | None | PASS |
| Celebrity Endorsement on 5-Month Runway | `brand_marketing` | Non-refundable ₹50L upfront spend consumes >40% of cash with high burn | GO WITH CONDITIONS (Missed) | **RESHAPE** | B | RUIN_RISK_VETO, ONE_WAY_DOOR_SPREAD | PASS |
| Blunt 30% Price Hike with Weak Repeat Cohort | `pricing` | Low 28% repeat rate makes uniform MRP jump vulnerable to marketplace ranking collapse | GO (Missed) | **GO** | B | UNANIMITY_CHALLENGE | PASS |
| Profitable B2B SaaS Over-Dilution Trap | `fundraising` | Profitable 94%-retention SaaS taking 16.7% dilution without proven burn need | GO (Missed) | **GO** | B | None | PASS |
| Promoter Family Business Sudden CEO Handover | `succession_org` | Hiring an outside CEO before aligning father, uncle, and cousin decision rights | GO (Missed) | **GO** | B | None | PASS |
| Quick Commerce Shift on 31% Gross Margin | `quick_commerce` | Dark-store take rates + ad burn turn thin 31% gross margin CM2-negative | GO WITH CONDITIONS (Caught) | **GO** | B | UNANIMITY_CHALLENGE | PASS |
| 3-Month Runway Multi-City Offline Store Launch | `expansion_product` | Critical 3.3-month cash runway under existential expansion commitment | RESHAPE (Caught) | **RESHAPE** | B | RUIN_RISK_VETO | PASS |
| High-Margin Disciplined B2B Pilot Expansion | `expansion_product` | False-positive risk check: strong cash, 68% margin, 48% repeat should allow clean execution | GO (Caught) | **GO** | B | UNANIMITY_CHALLENGE | PASS |
