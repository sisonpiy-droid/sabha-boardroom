import type { ProviderConfig, ProviderId } from "./types";

export interface ResolvedProvider {
  provider: Exclude<ProviderId, "auto">;
  apiKey: string;
  apiKeys: string[];
  model: string;
  fallbackModels: string[];
  baseUrl: string;
  isLive: boolean;
  label: string;
}

const DEFAULT_MODELS: Record<Exclude<ProviderId, "auto" | "local_analytical">, string> = {
  gemini: "gemini-3.5-flash-lite",
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-sonnet-latest",
  openrouter: "google/gemini-2.5-flash",
  ollama: "llama3.2",
};

const GEMINI_FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-flash-latest"];

const DEFAULT_BASE_URLS: Record<Exclude<ProviderId, "auto" | "local_analytical">, string> = {
  gemini: "https://generativelanguage.googleapis.com/v1beta",
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
  openrouter: "https://openrouter.ai/api/v1",
  ollama: "http://localhost:11434/v1",
};

/** OPENROUTER_API_KEY plus the comma-separated OPENROUTER_API_KEYS, de-duplicated. */
export function collectOpenRouterServerKeys(): string[] {
  const raw = `${process.env.OPENROUTER_API_KEY ?? ""},${process.env.OPENROUTER_API_KEYS ?? ""}`;
  return Array.from(new Set(raw.split(/[\s,;]+/).filter(Boolean)));
}

export function collectGeminiServerKeys(): string[] {
  const rawList: string[] = [];
  if (process.env.GEMINI_API_KEY) rawList.push(process.env.GEMINI_API_KEY);
  if (process.env.GEMINI_API_KEY_FALLBACK) rawList.push(process.env.GEMINI_API_KEY_FALLBACK);
  if (process.env.GEMINI_API_KEYS) {
    rawList.push(...process.env.GEMINI_API_KEYS.split(/[\s,;]+/));
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawList) {
    const clean = item.trim();
    if (clean.length >= 12 && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

export function sanitizeProviderError(err: unknown, secrets: string[] = []): string {
  let msg = err instanceof Error ? err.message : String(err);
  for (const secret of secrets) {
    if (secret && secret.length > 6) {
      msg = msg.split(secret).join("[REDACTED_KEY]");
    }
  }
  return msg.replace(
    /(AQ\.[A-Za-z0-9_.-]{10,}|sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,}|Bearer\s+\S+)/g,
    "[REDACTED]",
  );
}

function validateBaseUrl(url: string, provider: Exclude<ProviderId, "auto">): string {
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
      apiKeys: [],
      model: "sabha-analytical-v1",
      fallbackModels: [],
      baseUrl: "",
      isLive: false,
      label: "Sabha Analytical Engine (Zero-Key Deterministic)",
    };
  }

  // Explicit external provider selected in UI (except "auto")
  if (reqProvider && reqProvider !== "auto") {
    const serverGeminiKeys = reqProvider === "gemini" ? collectGeminiServerKeys() : [];
    const envKey =
      reqProvider === "gemini"
        ? serverGeminiKeys[0] || ""
        : reqProvider === "openai"
          ? process.env.OPENAI_API_KEY || ""
          : reqProvider === "anthropic"
            ? process.env.ANTHROPIC_API_KEY || ""
            : reqProvider === "openrouter"
              ? process.env.OPENROUTER_API_KEY || ""
              : "";

    const supplied = (config?.apiKey || "").trim();
    const apiKeys =
      reqProvider === "gemini"
        ? Array.from(new Set([supplied, ...serverGeminiKeys].filter((k) => k.length >= 12)))
        : reqProvider === "openrouter" && !supplied
          ? collectOpenRouterServerKeys().filter((k) => k.length >= 8)
          : [supplied || envKey.trim()].filter((k) => k.length >= 8);

    const apiKey = apiKeys[0] || "";
    const model = (config?.model || process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS[reqProvider]).trim();
    const baseUrl = (
      config?.baseUrl ||
      (reqProvider === "ollama" ? process.env.OPENAI_BASE_URL : "") ||
      DEFAULT_BASE_URLS[reqProvider]
    ).trim();

    if (reqProvider === "ollama" || apiKey.length >= 8) {
      const fallbackModels =
        reqProvider === "gemini"
          ? Array.from(new Set([model, ...GEMINI_FALLBACK_MODELS]))
          : [model];
      return {
        provider: reqProvider,
        apiKey,
        apiKeys,
        model,
        fallbackModels,
        baseUrl,
        isLive: true,
        label:
          reqProvider === "gemini"
            ? `Gemini · ${model}${apiKeys.length > 1 ? ` (${apiKeys.length}-key failover)` : ""}`
            : `${reqProvider.toUpperCase()} · ${model}`,
      };
    }
  }

  // Auto-detect server-configured provider ("auto" or omitted)
  const serverGeminiKeys = collectGeminiServerKeys();
  if (serverGeminiKeys.length > 0) {
    const model = (process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS.gemini).trim();
    return {
      provider: "gemini",
      apiKey: serverGeminiKeys[0],
      apiKeys: serverGeminiKeys,
      model,
      fallbackModels: Array.from(new Set([model, ...GEMINI_FALLBACK_MODELS])),
      baseUrl: DEFAULT_BASE_URLS.gemini,
      isLive: true,
      label: `Gemini · ${model}${serverGeminiKeys.length > 1 ? ` (${serverGeminiKeys.length}-key failover)` : ""}`,
    };
  }
  const orKeys = collectOpenRouterServerKeys();
  if (orKeys.length) {
    const model = process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS.openrouter;
    return {
      provider: "openrouter",
      apiKey: orKeys[0],
      apiKeys: orKeys,
      model,
      fallbackModels: [model],
      baseUrl: DEFAULT_BASE_URLS.openrouter,
      isLive: true,
      label: `OPENROUTER · ${model}`,
    };
  }
  if (process.env.OPENAI_API_KEY) {
    const model = process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS.openai;
    const k = process.env.OPENAI_API_KEY.trim();
    return {
      provider: "openai",
      apiKey: k,
      apiKeys: [k],
      model,
      fallbackModels: [model],
      baseUrl: DEFAULT_BASE_URLS.openai,
      isLive: true,
      label: `OPENAI · ${model}`,
    };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    const model = process.env.SABHA_DEFAULT_MODEL || DEFAULT_MODELS.anthropic;
    const k = process.env.ANTHROPIC_API_KEY.trim();
    return {
      provider: "anthropic",
      apiKey: k,
      apiKeys: [k],
      model,
      fallbackModels: [model],
      baseUrl: DEFAULT_BASE_URLS.anthropic,
      isLive: true,
      label: `ANTHROPIC · ${model}`,
    };
  }

  return {
    provider: "local_analytical",
    apiKey: "",
    apiKeys: [],
    model: "sabha-analytical-v1",
    fallbackModels: [],
    baseUrl: "",
    isLive: false,
    label: "Sabha Analytical Engine (Zero-Key Deterministic)",
  };
}

let rrCursor = 0;

function orderedKeysForCall(keys: string[]): string[] {
  if (keys.length <= 1) return keys;
  const start = rrCursor % keys.length;
  rrCursor = (rrCursor + 1) % keys.length;
  return [...keys.slice(start), ...keys.slice(0, start)];
}

export async function callProviderJson<T>(
  resolved: ResolvedProvider,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 12000,
): Promise<{ ok: true; data: T; tokens: number; modelUsed: string } | { ok: false; error: string }> {
  if (!resolved.isLive) {
    return { ok: false, error: "Provider is in deterministic local mode." };
  }

  try {
    const cleanBase = validateBaseUrl(resolved.baseUrl, resolved.provider);

    if (resolved.provider === "gemini") {
      const keysToTry = orderedKeysForCall(resolved.apiKeys.length ? resolved.apiKeys : [resolved.apiKey]);
      const modelsToTry = resolved.fallbackModels.length ? resolved.fallbackModels : [resolved.model];
      let lastErr = "Gemini request failed.";

      for (const model of modelsToTry) {
        const endpoint = `${cleanBase}/models/${encodeURIComponent(model)}:generateContent`;
        for (const key of keysToTry) {
          try {
            const res = await fetch(endpoint, {
              method: "POST",
              headers: {
                "content-type": "application/json",
                "x-goog-api-key": key,
              },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents: [{ role: "user", parts: [{ text: userPrompt }] }],
                generationConfig: {
                  temperature: 0.35,
                  responseMimeType: "application/json",
                  maxOutputTokens: 2048,
                },
              }),
              signal: AbortSignal.timeout(timeoutMs),
            });

            if (!res.ok) {
              lastErr = `Gemini (${model}) returned HTTP ${res.status}`;
              if (res.status === 404) break;
              continue;
            }

            const json = (await res.json()) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
              usageMetadata?: { totalTokenCount?: number };
            };
            const parts = json.candidates?.[0]?.content?.parts || [];
            const rawText = parts
              .filter((p) => !p.thought && typeof p.text === "string")
              .map((p) => p.text)
              .join("");

            const parsed = extractJsonBlock<T>(rawText);
            if (!parsed) {
              lastErr = `Gemini (${model}) returned non-JSON payload.`;
              continue;
            }
            return {
              ok: true,
              data: parsed,
              tokens: json.usageMetadata?.totalTokenCount ?? Math.ceil(rawText.length / 4),
              modelUsed: model,
            };
          } catch (innerErr) {
            lastErr = sanitizeProviderError(innerErr, keysToTry);
          }
        }
      }
      return { ok: false, error: lastErr };
    }

    const signal = AbortSignal.timeout(timeoutMs);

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
          max_tokens: 1400,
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
        modelUsed: resolved.model,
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
        max_tokens: 1400,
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
      modelUsed: resolved.model,
    };
  } catch (err) {
    return { ok: false, error: sanitizeProviderError(err, resolved.apiKeys) };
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
  provider: Exclude<ProviderId, "auto">;
  model: string;
  keyPoolSize: number;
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
      keyPoolSize: 0,
      latencyMs: Date.now() - t0,
      message: "Built-in Sabha Analytical Engine is active and ready (zero external API keys needed).",
    };
  }

  const probe = await callProviderJson<{ status: string }>(
    resolved,
    "Return strict JSON only.",
    'Reply with {"status":"ok"}',
    9000,
  );
  const latencyMs = Date.now() - t0;
  if (!probe.ok) {
    return {
      ok: false,
      provider: resolved.provider,
      model: resolved.model,
      keyPoolSize: resolved.apiKeys.length,
      latencyMs,
      message: `Connection failed (${probe.error}). Councils will cleanly fall back to the Built-in Analytical Engine if run.`,
    };
  }
  return {
    ok: true,
    provider: resolved.provider,
    model: probe.modelUsed,
    keyPoolSize: resolved.apiKeys.length,
    latencyMs,
    message: `Connected to ${resolved.provider.toUpperCase()} (${probe.modelUsed}${resolved.apiKeys.length > 1 ? `, ${resolved.apiKeys.length}-key failover` : ""}) in ${latencyMs}ms.`,
  };
}
