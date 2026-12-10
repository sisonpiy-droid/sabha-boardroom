import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runCouncil } from "@/lib/orchestrator";
import { checkEndorsementRequest, checkInjection } from "@/lib/guardrails";
import { checkRateLimit } from "@/lib/rate-limit";
import type { CouncilEvent, SeatKey } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const providerSchema = z
  .object({
    provider: z.enum(["auto", "local_analytical", "gemini", "openai", "anthropic", "openrouter", "ollama"]),
    apiKey: z.string().max(300).optional(),
    model: z.string().max(120).optional(),
    baseUrl: z.string().max(300).optional(),
  })
  .optional();

const seatKey = z.enum(["scale", "demand", "economics", "brand", "distribution", "org", "capital", "speed", "bootstrap"]);
const weightValue = z.union([z.literal(1), z.literal(2), z.literal(3)]);

const requestSchema = z.object({
  prompt: z.string().trim().min(15, "Provide at least 15 characters describing your business decision.").max(5000),
  mode: z.enum(["full", "quick"]).default("full"),
  seats: z.array(seatKey).min(2).max(9).optional(),
  customWeights: z
    .object({
      scale: weightValue.optional(),
      demand: weightValue.optional(),
      economics: weightValue.optional(),
      brand: weightValue.optional(),
      distribution: weightValue.optional(),
      org: weightValue.optional(),
      capital: weightValue.optional(),
      speed: weightValue.optional(),
      bootstrap: weightValue.optional(),
    })
    .optional(),
  financialOverrides: z
    .object({
      monthlyRevenueLakhs: z.number().min(0).max(500_000).nullable().optional(),
      grossMarginPct: z.number().min(0).max(100).nullable().optional(),
      cashInBankLakhs: z.number().min(0).max(500_000).nullable().optional(),
      monthlyBurnLakhs: z.number().min(0).max(100_000).nullable().optional(),
      creditDays: z.number().min(0).max(365).nullable().optional(),
      repeatRatePct: z.number().min(0).max(100).nullable().optional(),
      teamSize: z.number().min(0).max(100_000).nullable().optional(),
    })
    .optional(),
  providerConfig: providerSchema,
});

export async function POST(req: NextRequest) {
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  // One council is ~15 LLM calls: cap per visitor and globally so a shared key cannot be drained.
  const rl = checkRateLimit(`stream:${clientIp}`, 6, 10 * 60_000);
  const global = rl.allowed ? checkRateLimit("stream:global", 300, 60 * 60_000) : null;
  if (!rl.allowed || (global && !global.allowed)) {
    const wait = Math.max(rl.retryAfterSec, global?.retryAfterSec ?? 0);
    return NextResponse.json(
      { error: `The room is busy. Try again in ${Math.ceil(wait / 60) || 1} min.` },
      { status: 429, headers: { "retry-after": String(wait) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid council submission payload." },
      { status: 400 },
    );
  }

  const { prompt, mode, seats, customWeights, financialOverrides, providerConfig } = parsed.data;
  const refusal = checkEndorsementRequest(prompt) || checkInjection(prompt);
  if (refusal) {
    console.warn(JSON.stringify({ evt: "council_refused", ip: clientIp }));
    return NextResponse.json({ error: refusal }, { status: 422 });
  }
  const t0 = Date.now();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (ev: CouncilEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(ev)}\n`));
        } catch {
          // client closed early
        }
      };

      try {
        await runCouncil({
          prompt,
          mode,
          seats,
          customWeights: customWeights as Partial<Record<SeatKey, 1 | 2 | 3>> | undefined,
          financialOverrides,
          providerConfig,
          onEvent: send,
        });
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : "Council execution encountered an unexpected error.",
          t: 0,
        });
      } finally {
        console.log(JSON.stringify({ evt: "council_done", mode, ms: Date.now() - t0 }));
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store, no-transform",
      "x-content-type-options": "nosniff",
    },
  });
}
