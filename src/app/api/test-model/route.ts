import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { testProviderConnection } from "@/lib/llm-gateway";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const testSchema = z.object({
  provider: z.enum(["auto", "local_analytical", "gemini", "openai", "anthropic", "openrouter", "ollama"]),
  apiKey: z.string().max(300).optional(),
  model: z.string().max(120).optional(),
  baseUrl: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = testSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid provider configuration." }, { status: 400 });
  }

  const result = await testProviderConnection(parsed.data);
  return NextResponse.json(result, {
    status: 200,
    headers: { "cache-control": "no-store" },
  });
}
