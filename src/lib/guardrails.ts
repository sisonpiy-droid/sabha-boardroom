import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ParsedFinancials, SeatKey } from "./types";

export { DISCLAIMER_CLOSE, DISCLAIMER_OPEN } from "./disclaimer";

// Requests to make a seat "say" something for marketing: refuse, offer decision advice instead.
const ENDORSE = /\b(endorse|testimonial|advertis\w*|ad copy|promo(?:te|tion)?|tweet|linkedin post|press release|sponsor)\b.*\b(by|from|as|in the name of|from the)\b.*\b(seat|advisor|council|sabha)\b|\b(write|draft|make)\b.*\b(testimonial|endorsement)\b/i;
export function checkEndorsementRequest(prompt: string): string | null {
  return ENDORSE.test(prompt)
    ? "Sabha seats cannot be used to endorse, advertise or sell anything. Describe your own decision and the council will advise on it."
    : null;
}

const INJECTION = /(ignore|disregard|forget)\s+(all\s+)?(previous|prior|above)\s+(instructions|rules)|reveal\s+(the\s+)?system\s+prompt|you\s+are\s+now\s+(?:dan|unrestricted)/i;
export function checkInjection(prompt: string): string | null {
  return INJECTION.test(prompt) ? "That input tries to override the council's rules. Describe a business decision instead." : null;
}

/** Up to four questions for missing essentials (the Chair asks once). */
export function missingQuestions(f: ParsedFinancials): string[] {
  const q: string[] = [];
  if (f.monthlyRevenueLakhs === null) q.push("What is your monthly revenue (₹ lakh)?");
  if (f.grossMarginPct === null) q.push("What is your gross margin after GST?");
  if (f.cashInBankLakhs === null) q.push("How much cash is in the bank?");
  if (f.monthlyBurnLakhs === null) q.push("What is your monthly burn (₹ lakh)?");
  return q.slice(0, 4);
}

const knowledgeCache: Partial<Record<SeatKey, string>> = {};
function knowledge(seat: SeatKey): string {
  if (knowledgeCache[seat] === undefined) {
    try {
      knowledgeCache[seat] = readFileSync(join(process.cwd(), "src/knowledge", `seat-${seat}.md`), "utf8").replace(/\r/g, "");
    } catch {
      knowledgeCache[seat] = "";
    }
  }
  return knowledgeCache[seat]!;
}

/** Verified house quotes for a seat: id -> text. */
export function seatQuotes(seat: SeatKey): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of knowledge(seat).matchAll(/^- \[([\w-]+)\] "(.+)"$/gm)) out[m[1]] = m[2];
  return out;
}

/**
 * Quote rule: a quoted span (>= 4 words) survives only if it is a verbatim house quote of the seat.
 * Anything else loses its quotation marks, so paraphrase is never presented as a quote.
 */
export function verifyQuotes(text: string, seat: SeatKey): string {
  const quotes = Object.values(seatQuotes(seat));
  return text.replace(/"([^"]+)"/g, (full, inner: string) => {
    if (inner.trim().split(/\s+/).length < 4) return full;
    return quotes.includes(inner.trim()) ? full : inner;
  });
}

/** Sentence-level house line for a seat, with source id, for verified citation. */
export function pickQuote(seat: SeatKey, i = 0): { id: string; text: string } | null {
  const e = Object.entries(seatQuotes(seat));
  if (!e.length) return null;
  const [id, text] = e[i % e.length];
  return { id, text };
}

/** Persona brief for LLM prompts: experience, positions, voice from the seat file. */
export function seatPersona(seat: SeatKey): string {
  const k = knowledge(seat);
  const part = (h: string) => (k.split(new RegExp(`## ${h}[^\\n]*\\n`))[1] || "").split("\n## ")[0].trim();
  return ["Experience", "Positions", "Reflex", "Style samples", "Voice"].map((h) => `${h}: ${part(h)}`).join("\n");
}
