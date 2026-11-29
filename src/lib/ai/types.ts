import type { z } from "zod";

import type { ProviderId } from "./providerId";

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export interface GenerateJSONRequest<T> {
  /** zod schema: converted to JSON Schema for the provider and used to validate the reply. */
  schema: z.ZodType<T>;
  /** Short identifier for the schema (some providers require a name). */
  schemaName: string;
  system: string;
  messages: readonly ChatMessage[];
  signal?: AbortSignal;
}

/** Common interface every provider adapter implements. */
export interface LLMProvider {
  readonly id: ProviderId;
  readonly model: string;
  /** Structured output, validated with zod (with one automatic repair attempt). */
  generateJSON<T>(request: GenerateJSONRequest<T>): Promise<T>;
  /** Cheap authenticated request to verify the key and model. */
  testConnection(signal?: AbortSignal): Promise<void>;
}

export interface ProviderRuntimeConfig {
  id: ProviderId;
  apiKey: string | null;
  model: string;
}

/** Raw JSON request: adapters return model text; validation is shared. */
export interface RawJSONRequest {
  jsonSchema: Record<string, unknown>;
  schemaName: string;
  system: string;
  messages: readonly ChatMessage[];
  signal?: AbortSignal;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;
