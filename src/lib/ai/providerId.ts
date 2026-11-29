import { z } from "zod";

/** AI providers the browser can call directly with the user's own key (BYOK). */
export const PROVIDER_IDS = ["anthropic", "openai", "gemini", "openrouter"] as const;
export const ProviderIdSchema = z.enum(PROVIDER_IDS);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const ProviderConfigSchema = z.object({
  model: z.string().trim().min(1, "Model name is required"),
});
export type ProviderConfig = z.infer<typeof ProviderConfigSchema>;
