import type { ProviderConfig, ProviderId } from "./types";

export interface ResolvedProvider {
  provider: ProviderId;
  apiKey: string;
  model: string;
  baseUrl: string;
  isLive: boolean;
  label: string;
}

const DEFAULT_MODELS: Record<Exclude<ProviderId, "local_analytical">, string> = {
  gemini: "gemini-2.5-flash",
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-sonnet-latest",
  openrouter: "google/gemini-2.5-flash",
  ollama: "llama3.2",
};

const DEFAULT_BASE_URLS: Record<Exclude<ProviderId, "local_analytical">, string> = {
  gemini: "https://generativelanguage.googleapis.com/v1beta",
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
  openrouter: "https://openrouter.ai/api/v1",
  ollama: "http://localhost:11434/v1",
};

function sanitizeError(err: unknown, secret?: string): string {
  let msg = err instanceof Error ? err.message : String(err);
  if (secret && secret.length > 6) {
    msg = msg.split(secret).join("[REDACTED_KEY]");
  }
  return msg.replace(/(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,}|Bearer\s+\S+)/g, "[REDACTED]");
}

function validateBaseUrl(url: string, provider: ProviderId): string {
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Unsupported protocol for provider endpoint.");
  }
  const host = parsed.hostname.toLowerCase();
  const isPrivateHost =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === "169.254.169.254";

  if (provider !== "ollama" && isPrivateHost) {
    throw new Error("Private network endpoints are restricted to local Ollama setups.");
  }
  if (process.env.VERCEL && isPrivateHost) {
    throw new Error("Localhost Ollama endpoints are unreachable from cloud deployments. Use a cloud key or the Built-in Analytical Engine.");
  }
  return parsed.toString().replace(/\/+$/, "");
}

export function resolveProvider(config?: ProviderConfig): ResolvedProvider {
  const reqProvider = config?.provider;

  if (reqProvider === "local_analytical") {
    return {
      provider: "local_analytical",
      apiKey: "",
      model: "sabha-analytical-v1",
      baseUrl: "",
      isLive: false,
      label: "Sabha Analytical Engine (Deterministic + Financial Stress)",
    };
  }

  // If user selected a specific provider in UI
  if (reqProvider) {
    const envKey =
      reqProvider === "gemini"
        ? process.env.GEMINI_API_KEY
        : reqProvider === "openai"
          ? process.env.OPENAI_API_KEY
          : reqProvider === "anthropic"
            ? process.env.ANTHROPIC_API_KEY
            : reqProvider === "openrouter"
              ? process.env.OPENROUTER_API_KEY
              : "";
    const apiKey = (config?.apiKey || envKey || "").trim();
    const model = (config?.model || process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS[reqProvider]).trim();
    const baseUrl = (config?.baseUrl || (reqProvider === "ollama" ? process.env.OPENAI_BASE_URL : "") || DEFAULT_BASE_URLS[reqProvider]).trim();

    if (reqProvider === "ollama" || apiKey.length >= 8) {
      return {
        provider: reqProvider,
        apiKey,
        model,
        baseUrl,
        isLive: true,
        label: `${reqProvider.toUpperCase()} · ${model}`,
      };
    }
  }

  // Auto-detect server-configured provider if no explicit choice passed
  if (!reqProvider) {
    if (process.env.GEMINI_API_KEY) {
      const model = process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS.gemini;
      return {
        provider: "gemini",
        apiKey: process.env.GEMINI_API_KEY.trim(),
        model,
        baseUrl: DEFAULT_BASE_URLS.gemini,
        isLive: true,
        label: `GEMINI · ${model}`,
      };
    }
    if (process.env.OPENROUTER_API_KEY) {
      const model = process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS.openrouter;
      return {
        provider: "openrouter",
        apiKey: process.env.OPENROUTER_API_KEY.trim(),
        model,
        baseUrl: DEFAULT_BASE_URLS.openrouter,
        isLive: true,
        label: `OPENROUTER · ${model}`,
      };
    }
    if (process.env.OPENAI_API_KEY) {
      const model = process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS.openai;
      return {
        provider: "openai",
        apiKey: process.env.OPENAI_API_KEY.trim(),
        model,
        baseUrl: DEFAULT_BASE_URLS.openai,
        isLive: true,
        label: `OPENAI · ${model}`,
      };
    }
    if (process.env.ANTHROPIC_API_KEY) {
      const model = process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS.anthropic;
      return {
        provider: "anthropic",
        apiKey: process.env.ANTHROPIC_API_KEY.trim(),
        model,
        baseUrl: DEFAULT_BASE_URLS.anthropic,
        isLive: true,
        label: `ANTHROPIC · ${model}`,
      };
    }
  }

  return {
    provider: "local_analytical",
    apiKey: "",
    model: "sabha-analytical-v1",
    baseUrl: "",
    isLive: false,
    label: "Sabha Analytical Engine (Zero-Key Deterministic)",
  };
}

export async function callProviderJson<T>(
  resolved: ResolvedProvider,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 11000,
): Promise<{ ok: true; data: T; tokens: number } | { ok: false; error: string }> {
  if (!resolved.isLive) {
    return { ok: false, error: "Provider is in deterministic local mode." };
  }

  try {
    const cleanBase = validateBaseUrl(resolved.baseUrl, resolved.provider);
    const signal = AbortSignal.timeout(timeoutMs);

    if (resolved.provider === "gemini") {
      const endpoint = `${cleanBase}/models/${encodeURIComponent(resolved.model)}:generateContent`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": resolved.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: "application/json",
            maxOutputTokens: 1100,
          },
        }),
        signal,
      });
      if (!res.ok) {
        return { ok: false, error: `Gemini returned HTTP ${res.status}` };
      }
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { totalTokenCount?: number };
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const parsed = extractJsonBlock<T>(rawText);
      if (!parsed) return { ok: false, error: "Model returned non-JSON payload." };
      return { ok: true, data: parsed, tokens: json.usageMetadata?.totalTokenCount ?? Math.ceil(rawText.length / 4) };
    }

    if (resolved.provider === "anthropic") {
      const res = await fetch(`${cleanBase}/messages`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": resolved.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: resolved.model,
          max_tokens: 1100,
          temperature: 0.35,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal,
      });
      if (!res.ok) {
        return { ok: false, error: `Anthropic returned HTTP ${res.status}` };
      }
      const json = (await res.json()) as {
        content?: Array<{ type: string; text?: string }>;
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      const rawText = json.content?.find((b) => b.type === "text")?.text || "";
      const parsed = extractJsonBlock<T>(rawText);
      if (!parsed) return { ok: false, error: "Model returned non-JSON payload." };
      return {
        ok: true,
        data: parsed,
        tokens: (json.usage?.input_tokens ?? 0) + (json.usage?.output_tokens ?? 0),
      };
    }

    // OpenAI / OpenRouter / Ollama compatible endpoint
    const headers: Record<string, string> = {
      "content-type": "application/json",
    };
    if (resolved.apiKey) {
      headers.authorization = `Bearer ${resolved.apiKey}`;
    }
    if (resolved.provider === "openrouter") {
      headers["HTTP-Referer"] = "https://sabha-boardroom.vercel.app";
      headers["X-Title"] = "Sabha Boardroom";
    }

    const res = await fetch(`${cleanBase}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: resolved.model,
        temperature: 0.35,
        max_tokens: 1100,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal,
    });
    if (!res.ok) {
      return { ok: false, error: `${resolved.provider} returned HTTP ${res.status}` };
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };
    const rawText = json.choices?.[0]?.message?.content || "";
    const parsed = extractJsonBlock<T>(rawText);
    if (!parsed) return { ok: false, error: "Model returned non-JSON payload." };
    return {
      ok: true,
      data: parsed,
      tokens: json.usage?.total_tokens ?? Math.ceil(rawText.length / 4),
    };
  } catch (err) {
    return { ok: false, error: sanitizeError(err, resolved.apiKey) };
  }
}

export function extractJsonBlock<T>(raw: string): T | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

export async function testProviderConnection(config: ProviderConfig): Promise<{
  ok: boolean;
  provider: ProviderId;
  model: string;
  latencyMs: number;
  message: string;
}> {
  const t0 = Date.now();
  const resolved = resolveProvider(config);
  if (!resolved.isLive) {
    return {
      ok: true,
      provider: "local_analytical",
      model: resolved.model,
      latencyMs: Date.now() - t0,
      message: "Built-in Sabha Analytical Engine is active and ready (zero external API keys needed).",
    };
  }

  const probe = await callProviderJson<{ status: string }>(
    resolved,
    "Return valid JSON only.",
    'Reply with {"status":"ok"}',
    8000,
  );
  const latencyMs = Date.now() - t0;
  if (!probe.ok) {
    return {
      ok: false,
      provider: resolved.provider,
      model: resolved.model,
      latencyMs,
      message: `Connection failed (${probe.error}). Councils will cleanly fall back to the Built-in Analytical Engine if run.`,
    };
  }
  return {
    ok: true,
    provider: resolved.provider,
    model: resolved.model,
    latencyMs,
    message: `Connected to ${resolved.label} in ${latencyMs}ms.`,
  };
}
