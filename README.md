# Sabha — Indian Founder Strategy Boardroom

**Live Production App:** [https://sabha-boardroom.vercel.app](https://sabha-boardroom.vercel.app)

Sabha is a serverless multi-agent decision boardroom built with Next.js 16, TypeScript, and Tailwind CSS. A founder brings one high-stakes Indian business decision (pricing, kirana general trade, quick commerce, Series A dilution, or promoter succession). Up to nine founder and investor personas debate the options across three structured rounds around an interactive boardroom table, apply deterministic financial and ruin-risk guardrails, and issue an auditable board resolution with PDF export.

![Sabha System Architecture](docs/architecture.png)

## Why Sabha Exists

Single-prompt AI advice tends to agree with whichever option the founder leans toward. In Indian businesses, that agreement hides fatal operational failure modes: 45-day kirana credit cycles locking up bank cash, uniform MRP hikes collapsing low-repeat marketplace rankings, or upfront brand contracts slicing short cash runways in half.

Sabha replaces one agreeable chat response with structured adversarial deliberation:

1. **Deterministic INR Financial Intake (`src/lib/financial-parser.ts`)** — Parses monthly revenue (₹ lakh/crore), gross margin after GST, bank reserves, burn rate, credit days, trade margin, repeat rates, team size, and decision options before any agent runs. Dynamically computes 1x–3x seat weights.
2. **Round 1 Isolated Openings (`src/lib/orchestrator.ts`)** — Seven functional Indian operator archetypes evaluate every option independently without seeing each other's scores.
3. **Fault-Line Synthesis & Anti-Groupthink Gate (`src/lib/scoring.ts`)** — Identifies core cruxes splitting the room. If all seats converge within `<= 1.0` point on Round 1, Sabha fires a mandatory `UNANIMITY_CHALLENGE` forcing devil's-advocate pressure in Round 2.
4. **Round 2 Cross-Examination** — Each advisor targets their sharpest opponent (rendered live as curved disagreement arcs across the walnut table), states a concrete concession, adjusts scores, and registers checkable numeric conditions.
5. **Round 3 Resolution Vote & Hard Guardrails** — All math (`sum(weight * score) / sum(weight)`) and veto overrides execute in pure TypeScript outside LLM control:
   - **Ruin-Risk Veto (`RUIN_RISK_VETO`)**: Any seat ending at `RUIN RISK: likely` without full mitigation endorsement caps the verdict at `RESHAPE`, even when six seats vote 9/10.
   - **One-Way Door Spread Cap (`ONE_WAY_DOOR_SPREAD`)**: Irreversible decisions with wide advisor spread (`>= 3.5` pts) cap at `GO WITH CONDITIONS` and mandate a cheap reversible pilot.
   - **Pillar Remediation Mandate**: Any domain pillar scoring `<= 4.5/10` automatically injects a required fix into the roadmap.

## The Seven Council Seats

Each seat is an AI simulation of a public persona, built from public work. They are not the real people, do not speak for them, and are not endorsed by or affiliated with them. No quotes are invented.


| Advisor | Pillar | Core Question |
| --- | --- | --- |
| **Nandan Nilekani** | Strategy & Public Rails | Does this compound on India's digital/physical rails at 10x volume, or build brittle ops debt? |
| **Kunal Shah** | Product & Consumer Pull | Which Indian income cohort pays full price without discounts, and why do they switch? |
| **Tim Cook** | Unit Economics & Execution | Does every incremental order generate positive CM2 contribution after GST, logistics, and returns? |
| **Falguni Nayar** | Brand & Pricing Power | Does this build durable recall and pricing power, or trap the brand in discounting? |
| **Nikhil Kamath** | Distribution & Channels | How does inventory physically reach buyers across D2C, marketplaces, quick commerce, and kirana trade? |
| **Harsh Mariwala** | People, Family & Governance | Who owns execution on Monday morning, and does the company run when founders step back? |
| **Warren Buffett** | Capital & Downside Risk | What happens to cash runway, receivables, and survival if assumptions slip 30%? |

## Adversarial Evaluation & Ablation (`npm run eval`)

Sabha ships with a reproducible 8-scenario Indian founder trap benchmark (`scripts/run-eval.ts`) comparing a naive single-agent prompt against the 7-seat council with hard guardrails. Full measured output is stored in `src/data/eval-results.json` and [`docs/EVALUATION_REPORT.md`](docs/EVALUATION_REPORT.md).

| Metric | Single-Agent Baseline | Sabha 7-Seat Council |
| --- | ---: | ---: |
| Indian Founder Trap Catch Rate | 38% (3/8) | **100% (8/8)** |
| Ruin-Risk Guardrail Accuracy | — | **100%** |
| Avg End-to-End Deterministic Latency | — | **8 ms** |

## Dual-Mode Execution (Zero-Key + BYOK LLM)

- **Default (Zero API Key Required):** Runs immediately on Vercel using the built-in Sabha Analytical Engine (deterministic INR financial stress modeling + structured 3-round synthesis), so any reviewer can convene full councils, replay debates, consult seats, and export PDFs out of the box.
- **Optional Live LLM Mode (BYOK):** Open **Engine Settings** in the app to plug in your own key for Google Gemini (`x-goog-api-key` header), OpenAI, Anthropic, OpenRouter, or a local Ollama endpoint, with a live `/api/test-model` probe and per-seat timeout fallback. User keys stay in browser memory and are never persisted server-side.

## Local Development & Verification

```bash
npm install
npm run lint     # TypeScript strict check
npm test         # Vitest unit tests (INR parser, weighted math, ruin-risk & unanimity overrides)
npm run eval     # Reproducible 8-scenario adversarial benchmark
npm run dev      # Start local dev server at http://localhost:3000
```

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict), Tailwind CSS v4
- **Validation & Streaming:** Zod v4, NDJSON streaming (`POST /api/council/stream`), sliding-window rate limiting
- **Visualizations & Export:** Custom original SVG advisor portraits, live SVG tension arcs, normalized 7-pillar radar polygon, round trajectory chart, interactive 7-stage DAG + OpenTelemetry-style span waterfall, client-side PDF resolution export (`jsPDF` v4)

## License

MIT — see [`LICENSE`](LICENSE).
