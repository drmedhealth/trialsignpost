import type { ProviderConfig, ProviderId } from "./providerId";

export interface ModelOption {
  id: string;
  /** Short human hint shown next to the id, e.g. "best quality". */
  note: string;
}

export interface ProviderMeta {
  id: ProviderId;
  label: string;
  defaultModel: string;
  /** Models offered in Settings. Any other id can be typed in as a custom model. */
  modelOptions: readonly ModelOption[];
  keyUrl: string;
  keyPlaceholder: string;
  /** The exact origin the browser talks to (also listed in the CSP `connect-src`). */
  endpoint: string;
  note: string;
}

export const PROVIDER_META: Readonly<Record<ProviderId, ProviderMeta>> = {
  anthropic: {
    id: "anthropic",
    label: "Anthropic",
    defaultModel: "claude-opus-5-5",
    modelOptions: [
      { id: "claude-opus-5-5", note: "best quality" },
      { id: "claude-sonnet-5-5", note: "faster, lower cost" },
      { id: "claude-haiku-5-5", note: "fastest, lowest cost" },
    ],
    keyUrl: "https://platform.claude.com/settings/keys",
    keyPlaceholder: "sk-ant-…",
    endpoint: "https://api.anthropic.com",
    note: "Default. Official SDK with structured JSON outputs.",
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    defaultModel: "gpt-5.5",
    modelOptions: [
      { id: "gpt-5.5", note: "best quality" },
      { id: "gpt-5.4-mini", note: "faster, lower cost" },
    ],
    keyUrl: "https://platform.openai.com/api-keys",
    keyPlaceholder: "sk-…",
    endpoint: "https://api.openai.com",
    note: "Chat Completions with strict JSON schema output.",
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    defaultModel: "gemini-3.8-flash",
    modelOptions: [
      { id: "gemini-3.8-flash", note: "recommended" },
      { id: "gemini-3.5-flash-lite", note: "lowest cost" },
    ],
    keyUrl: "https://aistudio.google.com/apikey",
    keyPlaceholder: "AIza…",
    endpoint: "https://generativelanguage.googleapis.com",
    note: "generateContent with a JSON response schema.",
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    defaultModel: "anthropic/claude-opus-5.5",
    modelOptions: [
      { id: "anthropic/claude-opus-5.5", note: "best quality" },
      { id: "anthropic/claude-sonnet-5.5", note: "faster, lower cost" },
      { id: "openai/gpt-5.5", note: "OpenAI" },
      { id: "google/gemini-3.8-flash", note: "Google" },
    ],
    keyUrl: "https://openrouter.ai/settings/keys",
    keyPlaceholder: "sk-or-…",
    endpoint: "https://openrouter.ai",
    note: "One key, many models.",
  },
};

export const DEFAULT_PROVIDER: ProviderId = "anthropic";

export function defaultProviderConfig(id: ProviderId): ProviderConfig {
  return { model: PROVIDER_META[id].defaultModel };
}
