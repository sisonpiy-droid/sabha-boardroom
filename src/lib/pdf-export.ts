import { jsPDF } from "jspdf";
import { DISCLAIMER_CLOSE, DISCLAIMER_OPEN } from "./disclaimer";
import { SEAT_BY_KEY } from "./seats";
import type { CouncilSession } from "./types";

function cleanPdfText(s: string): string {
  // jsPDF standard Helvetica font covers WinAnsi cleanly; replace ₹ with "INR " for guaranteed crisp glyph rendering
  return String(s ?? "")
    .replace(/₹/g, "INR ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, " - ")
    .replace(/•/g, "-")
    .replace(/[^\x20-\x7E\n]/g, " ");
}

export function exportVerdictPdf(session: CouncilSession): void {
  if (!session.verdict) return;
  const v = session.verdict;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentW = pageW - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionHeading = (title: string) => {
    ensureSpace(34);
    y += 10;
    doc.setDrawColor(215, 208, 195);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageW - margin, y);
    y += 16;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(194, 89, 52);
    doc.text(cleanPdfText(title.toUpperCase()), margin, y);
    y += 14;
    doc.setTextColor(25, 23, 20);
  };

  const addWrapped = (text: string, size = 10, style: "normal" | "bold" = "normal", color: [number, number, number] = [34, 31, 27]) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(cleanPdfText(text), contentW);
    ensureSpace(lines.length * (size + 4) + 6);
    doc.text(lines, margin, y);
    y += lines.length * (size + 4) + 4;
  };

  // Header Masthead
  doc.setFillColor(23, 21, 19);
  doc.rect(0, 0, pageW, 82, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(246, 243, 236);
  doc.text("SABHA  |  EXECUTIVE BOARD RESOLUTION", margin, 36);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(184, 149, 82);
  doc.text(
    cleanPdfText(`Session ${session.id}  |  ${new Date(session.createdAt).toLocaleDateString("en-IN")}  |  ${session.setup.mode.toUpperCase()} COUNCIL (${session.setup.activeSeats.length} SEATS)`),
    margin,
    56,
  );
  doc.setTextColor(176, 174, 165);
  doc.text(cleanPdfText(`Engine: ${session.setup.providerLabel}`), margin, 70);
  doc.setTextColor(34, 31, 27);
  doc.setFontSize(8);
  doc.text(cleanPdfText(DISCLAIMER_OPEN), margin, 96);
  y = 112;

  y = 106;

  // Decision Title + Verdict Stamp
  addWrapped(session.setup.title, 16, "bold", [25, 23, 20]);
  y += 2;

  const badgeColor: [number, number, number] =
    v.band === "GO"
      ? [38, 115, 88]
      : v.band === "GO WITH CONDITIONS"
        ? [184, 122, 36]
        : v.band === "RESHAPE"
          ? [194, 89, 52]
          : [184, 59, 46];

  doc.setFillColor(badgeColor[0], badgeColor[1], badgeColor[2]);
  doc.roundedRect(margin, y, 178, 24, 4, 4, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(cleanPdfText(`VERDICT: ${v.band}`), margin + 10, y + 15);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(88, 83, 75);
  doc.text(
    cleanPdfText(
      `Option ${v.recommendedOptionId}  |  Confidence ${v.councilConfidence}/10  |  Spread ${v.spread.toFixed(1)} pts${v.resolutionSupport !== null ? `  |  Resolution Support ${v.resolutionSupport.toFixed(1)}/10` : ""}`,
    ),
    margin + 190,
    y + 15,
  );
  y += 38;

  addWrapped(v.call, 11, "bold", [25, 23, 20]);

  if (v.overrides.length > 0) {
    addSectionHeading("Triggered Deterministic Guardrails");
    for (const ov of v.overrides) {
      addWrapped(`[${ov.code}] ${ov.title}: ${ov.detail}`, 9.5, "normal", [145, 45, 32]);
    }
  }

  addSectionHeading("Weighted Option Scores (Auditable Math)");
  for (const opt of v.optionScores) {
    const marker = opt.optionId === v.recommendedOptionId ? "* " : "  ";
    addWrapped(`${marker}Option ${opt.optionId} (${opt.score.toFixed(1)}/10, spread ${opt.spread.toFixed(1)}): ${opt.label}`, 10, opt.optionId === v.recommendedOptionId ? "bold" : "normal");
    addWrapped(`    Math: ${opt.formula}`, 8.5, "normal", [105, 99, 90]);
  }

  addSectionHeading("Pillar Scorecard");
  for (const p of v.pillarScorecard) {
    const adv = SEAT_BY_KEY[p.seat];
    const flag = p.needsFix ? " [REMEDIATION REQUIRED]" : "";
    const ruin = p.ruinRisk !== "none" ? ` | Ruin Risk: ${p.ruinRisk.toUpperCase()}` : "";
    addWrapped(`${adv.name} (${p.pillar}, weight ${p.weight}/3): ${p.score.toFixed(1)}/10${ruin}${flag}`, 9.5, p.needsFix ? "bold" : "normal");
  }

  addSectionHeading("Arguments That Carried The Room");
  for (const arg of v.carryingArguments) {
    const adv = SEAT_BY_KEY[arg.seat];
    addWrapped(`- ${adv.name} [${arg.framework}]: ${arg.point}`, 9.5);
  }

  addSectionHeading("Strongest Minority Dissent");
  const dissenter = SEAT_BY_KEY[v.minorityDissent.seat];
  addWrapped(`${dissenter.name} (${dissenter.pillar}): "${v.minorityDissent.quote}"`, 9.5, "bold");
  addWrapped(`What would change this view: ${v.minorityDissent.whatWouldHaveToBeTrue}`, 9.5, "normal", [88, 83, 75]);

  addSectionHeading("Conditions, Cheapest Test & Kill Criteria");
  for (const cond of v.conditions) {
    addWrapped(`- ${cond}`, 9.5);
  }
  y += 4;
  addWrapped(`Cheapest Reversible Test: ${v.cheapestTest}`, 9.5, "bold");
  addWrapped(`Kill Criteria: ${v.killCriteria}`, 9.5, "bold", [155, 45, 35]);

  addSectionHeading("Dated Action Roadmap");
  for (const step of v.nextSteps) {
    const owner = SEAT_BY_KEY[step.ownerPillar];
    addWrapped(`${step.when} (${owner.pillar}): ${step.action}`, 9.5);
  }

  // Footer disclaimer on last page
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(134, 127, 116);
  doc.text(
    DISCLAIMER_CLOSE,
    margin,
    pageH - 22,
  );

  const safeSlug = session.setup.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  doc.save(`sabha-verdict-${safeSlug || "resolution"}.pdf`);
}
