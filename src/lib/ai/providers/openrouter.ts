import type { FetchLike, LLMProvider, ProviderRuntimeConfig } from "../types";
import { createOpenAICompatibleProvider } from "./openai-compatible";

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export function createOpenRouterProvider(
  config: ProviderRuntimeConfig,
  fetchImpl?: FetchLike,
): LLMProvider {
  // Optional app-attribution header documented by OpenRouter. No page URL is sent: the request
  // uses `referrerPolicy: "no-referrer"`, so the trial being read is not revealed by a Referer.
  return createOpenAICompatibleProvider(config, {
    id: "openrouter",
    baseUrl: OPENROUTER_BASE_URL,
    extraHeaders: { "X-Title": "TrialSignpost" },
    // Validates the key without spending tokens.
    testPath: () => "/key",
    fetchImpl,
  });
}
