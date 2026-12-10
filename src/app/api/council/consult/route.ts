import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { consultSingleSeat } from "@/lib/orchestrator";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const consultSchema = z.object({
  seat: z.enum(["scale", "demand", "economics", "brand", "distribution", "org", "capital", "speed", "bootstrap", "contrarian"]),
  question: z.string().trim().min(5, "Enter a follow-up question of at least 5 characters.").max(1500),
  decisionContext: z.string().max(4000).optional(),
  providerConfig: z
    .object({
      provider: z.enum(["auto", "local_analytical", "gemini", "openai", "anthropic", "openrouter", "ollama"]),
      apiKey: z.string().max(300).optional(),
      model: z.string().max(120).optional(),
      baseUrl: z.string().max(300).optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`consult:${clientIp}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many consult requests. Pause briefly before asking again." },
      { status: 429, headers: { "retry-after": String(rl.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = consultSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid consult request." },
      { status: 400 },
    );
  }

  const answer = await consultSingleSeat(parsed.data);
  return NextResponse.json(answer, {
    status: 200,
    headers: { "cache-control": "no-store" },
  });
}
