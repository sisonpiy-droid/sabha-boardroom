import { NextResponse } from "next/server";
import { resolveProvider } from "@/lib/llm-gateway";
import { ADVISOR_SEATS } from "@/lib/seats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const resolved = resolveProvider();
  return NextResponse.json(
    {
      ok: true,
      service: "sabha-boardroom",
      engineVersion: "1.0.0",
      seatCount: ADVISOR_SEATS.length,
      zeroKeyReady: true,
      defaultEngineMode: resolved.isLive ? "LIVE_LLM" : "ANALYTICAL_ENGINE",
      activeProvider: resolved.provider,
      activeModel: resolved.model,
      keyPoolSize: resolved.apiKeys.length,
      providerLabel: resolved.label,
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: { "cache-control": "no-store" },
    },
  );
}
