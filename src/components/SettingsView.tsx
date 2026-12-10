"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertCircle, Loader2, Plug, Download, Upload, RotateCcw } from "lucide-react";
import { ADVISOR_SEATS } from "@/lib/seats";
import type { ProviderConfig, ProviderId, SeatKey } from "@/lib/types";

interface SettingsViewProps {
  providerConfig: ProviderConfig;
  onProviderChange: (cfg: ProviderConfig) => void;
  customWeights: Partial<Record<SeatKey, 1 | 2 | 3>>;
  onWeightChange: (seat: SeatKey, weight: 1 | 2 | 3) => void;
  onResetWeights: () => void;
  onImportConfig: (cfg: { providerConfig?: ProviderConfig; customWeights?: Partial<Record<SeatKey, 1 | 2 | 3>> }) => void;
}

const PROVIDERS: Array<{ id: ProviderId; name: string; defaultModel: string; desc: string; needsKey: boolean }> = [
  {
    id: "auto",
    name: "Server Default (Auto Live Gemini)",
    defaultModel: "gemini-3.5-flash-lite",
    desc: "Automatically uses server-configured Gemini with dual-key failover and deterministic override guardrails.",
    needsKey: false,
  },
  {
    id: "local_analytical",
    name: "Built-in Sabha Analytical Engine",
    defaultModel: "sabha-analytical-v1",
    desc: "Zero-key deterministic Indian financial stress model + multi-round debate synthesis. Always instant and free.",
    needsKey: false,
  },
  {
    id: "gemini",
    name: "Google Gemini (BYOK)",
    defaultModel: "gemini-3.5-flash-lite",
    desc: "Enriches seat reasoning via Google AI Studio (x-goog-api-key header) with deterministic override protection.",
    needsKey: true,
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    defaultModel: "google/gemini-2.5-flash",
    desc: "Route seat reasoning to any OpenRouter model while Sabha enforces scoring and guardrails in code.",
    needsKey: true,
  },
  {
    id: "openai",
    name: "OpenAI",
    defaultModel: "gpt-4o-mini",
    desc: "Uses OpenAI JSON mode for seat arguments with per-seat timeout fallback.",
    needsKey: true,
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    defaultModel: "claude-3-5-sonnet-latest",
    desc: "Uses Claude Messages API for nuanced Indian operator debate prose.",
    needsKey: true,
  },
  {
    id: "ollama",
    name: "Local Ollama / OpenAI-Compatible",
    defaultModel: "llama3.2",
    desc: "Connects to your local Ollama server (http://localhost:11434/v1) when running Sabha locally.",
    needsKey: false,
  },
];

export function SettingsView({
  providerConfig,
  onProviderChange,
  customWeights,
  onWeightChange,
  onResetWeights,
  onImportConfig,
}: SettingsViewProps) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const selectedMeta = PROVIDERS.find((p) => p.id === providerConfig.provider) ?? PROVIDERS[0];

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/test-model", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(providerConfig),
      });
      const data = await res.json();
      setTestResult({ ok: Boolean(data.ok), message: String(data.message || "Completed probe.") });
    } catch {
      setTestResult({ ok: false, message: "Network error while probing provider." });
    } finally {
      setTesting(false);
    }
  };

  const handleExport = () => {
    const safePayload = {
      providerConfig: {
        provider: providerConfig.provider,
        model: providerConfig.model,
        baseUrl: providerConfig.baseUrl,
        // Intentionally never export secret API keys into JSON files
      },
      customWeights,
    };
    const blob = new Blob([JSON.stringify(safePayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sabha-workspace-config.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        onImportConfig(parsed);
        setTestResult({ ok: true, message: "Workspace configuration imported cleanly." });
      } catch {
        setTestResult({ ok: false, message: "Could not parse configuration JSON file." });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-medium uppercase tracking-wider text-[#c25934]">
            Model Engine &amp; Governance
          </span>
          <h2 className="font-editorial mt-1 text-2xl font-medium text-[#191714] sm:text-3xl">
            Engine Settings &amp; Council Weights
          </h2>
          <p className="mt-1 text-sm text-[#57524a]">
            Run zero-key via the Built-in Analytical Engine, or bring your own API key (kept in browser session memory only, never persisted on server).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d5cec0] bg-white px-3 py-2 text-xs font-medium text-[#191714] hover:bg-[#ede8dd]"
          >
            <Download className="h-3.5 w-3.5" /> Export Config
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d5cec0] bg-white px-3 py-2 text-xs font-medium text-[#191714] hover:bg-[#ede8dd]">
            <Upload className="h-3.5 w-3.5" /> Import Config
            <input type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>
      </div>

      {/* Provider Selector Grid */}
      <div className="card-elevated rounded-2xl p-5 sm:p-6">
        <h3 className="font-editorial text-xl font-medium text-[#191714]">Deliberation Model Provider</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROVIDERS.map((p) => {
            const active = providerConfig.provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setTestResult(null);
                  onProviderChange({
                    provider: p.id,
                    model: p.defaultModel,
                    apiKey: active ? providerConfig.apiKey : "",
                    baseUrl: p.id === "ollama" ? "http://localhost:11434/v1" : "",
                  });
                }}
                className={`rounded-xl border p-4 text-left transition-all ${
                  active
                    ? "border-[#c25934] bg-[#fbf0ea]/50 shadow-sm"
                    : "border-[#e7e2d7] bg-[#faf8f3] hover:border-[#c9bfb0]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#191714]">{p.name}</span>
                  {active && <span className="h-2 w-2 rounded-full bg-[#c25934]" />}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57524a]">{p.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Dynamic credentials form when external provider selected */}
        {providerConfig.provider !== "local_analytical" && providerConfig.provider !== "auto" && (
          <div className="mt-5 grid gap-4 rounded-xl border border-[#e7e2d7] bg-[#faf8f3] p-4 sm:grid-cols-2">
            {selectedMeta.needsKey && (
              <div>
                <label className="block text-xs font-semibold text-[#191714]">API Key (per-request BYOK)</label>
                <input
                  type="password"
                  value={providerConfig.apiKey || ""}
                  onChange={(e) => onProviderChange({ ...providerConfig, apiKey: e.target.value })}
                  placeholder="Paste key (never stored server-side)"
                  className="mt-1.5 w-full rounded-xl border border-[#d5cec0] bg-white px-3 py-2 font-mono text-xs text-[#191714] focus:border-[#c25934] focus:outline-none"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#191714]">Model ID</label>
              <input
                value={providerConfig.model || selectedMeta.defaultModel}
                onChange={(e) => onProviderChange({ ...providerConfig, model: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#d5cec0] bg-white px-3 py-2 font-mono text-xs text-[#191714] focus:border-[#c25934] focus:outline-none"
              />
            </div>
            {providerConfig.provider === "ollama" && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#191714]">OpenAI-Compatible Base URL</label>
                <input
                  value={providerConfig.baseUrl || "http://localhost:11434/v1"}
                  onChange={(e) => onProviderChange({ ...providerConfig, baseUrl: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#d5cec0] bg-white px-3 py-2 font-mono text-xs text-[#191714] focus:border-[#c25934] focus:outline-none"
                />
              </div>
            )}
          </div>
        )}

        {/* Connectivity Probe */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#191714] px-4 py-2 text-xs font-semibold text-white hover:bg-[#322e29] disabled:opacity-50"
          >
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plug className="h-3.5 w-3.5" />}
            Test Model Connection
          </button>
          {testResult && (
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                testResult.ok ? "text-[#1f624a]" : "text-[#9d2c21]"
              }`}
            >
              {testResult.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
              {testResult.message}
            </span>
          )}
        </div>
      </div>

      {/* Standing Seat Weights */}
      <div className="card-elevated rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-editorial text-xl font-medium text-[#191714]">Default Advisor Weight Overrides</h3>
            <p className="text-xs text-[#57524a]">
              Leave unset to let the Chair assign 1x–3x weights dynamically from your decision category, or pin standing weights for your company stage.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetWeights}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d5cec0] bg-[#faf8f3] px-3 py-1.5 text-xs font-medium text-[#57524a] hover:text-[#191714]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset to Chair Auto
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {ADVISOR_SEATS.map((seat) => {
            const val = customWeights[seat.key];
            return (
              <div
                key={seat.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#ece7dc] bg-[#faf8f3] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#191714]">{seat.name}</div>
                  <div className="truncate text-xs text-[#57524a]">{seat.pillar}</div>
                </div>
                <div className="flex shrink-0 gap-1">
                  {([1, 2, 3] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onWeightChange(seat.key, w)}
                      className={`h-8 w-8 rounded-lg font-mono text-xs font-semibold transition-colors ${
                        val === w
                          ? "bg-[#c25934] text-white"
                          : "border border-[#e2dcd0] bg-white text-[#57524a] hover:border-[#c25934]/60"
                      }`}
                    >
                      {w}x
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
