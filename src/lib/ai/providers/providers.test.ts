import { describe, expect, it } from "vitest";
import { z } from "zod";

import { createFetchMock, jsonResponse } from "@/test/fetchMock";

import { ProviderError } from "../errors";
import { createGeminiProvider } from "./gemini";
import { createOpenAIProvider } from "./openai";
import { createOpenRouterProvider } from "./openrouter";

const Schema = z.object({ answer: z.string() });
const request = {
  schema: Schema,
  schemaName: "test",
  system: "sys",
  messages: [{ role: "user" as const, text: "hi" }],
};

describe("OpenAI-compatible adapter", () => {
  it("requests strict JSON schema output and never sends cookies or a referrer", async () => {
    const { fetchImpl, requests } = createFetchMock([
      jsonResponse({
        choices: [{ finish_reason: "stop", message: { content: '{"answer":"ok"}' } }],
      }),
    ]);
    const provider = createOpenAIProvider(
      { id: "openai", apiKey: "sk-x", model: "gpt-5.5" },
      fetchImpl,
    );
    await expect(provider.generateJSON(request)).resolves.toEqual({ answer: "ok" });
    const sent = requests[0];
    expect(sent?.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(sent?.init?.credentials).toBe("omit");
    expect(sent?.init?.referrerPolicy).toBe("no-referrer");
    expect(sent?.body).toMatchObject({
      model: "gpt-5.5",
      response_format: { type: "json_schema", json_schema: { name: "test", strict: true } },
    });
  });

  it("re-asks once when the reply fails validation", async () => {
    const { fetchImpl, requests } = createFetchMock([
      jsonResponse({ choices: [{ message: { content: '{"wrong":1}' } }] }),
      jsonResponse({ choices: [{ message: { content: '{"answer":"fixed"}' } }] }),
    ]);
    const provider = createOpenAIProvider({ id: "openai", apiKey: "sk-x", model: "m" }, fetchImpl);
    await expect(provider.generateJSON(request)).resolves.toEqual({ answer: "fixed" });
    expect(requests).toHaveLength(2);
  });

  it("maps refusals and auth errors", async () => {
    const refusal = createFetchMock([jsonResponse({ choices: [{ message: { refusal: "no" } }] })]);
    await expect(
      createOpenAIProvider(
        { id: "openai", apiKey: "k", model: "m" },
        refusal.fetchImpl,
      ).generateJSON(request),
    ).rejects.toMatchObject({ kind: "refusal" });
    const auth = createFetchMock([
      jsonResponse({ error: { message: "bad key" } }, { status: 401 }),
    ]);
    await expect(
      createOpenAIProvider({ id: "openai", apiKey: "k", model: "m" }, auth.fetchImpl).generateJSON(
        request,
      ),
    ).rejects.toMatchObject({ kind: "auth" });
  });

  it("fails fast without a key", async () => {
    const { fetchImpl } = createFetchMock([]);
    await expect(
      createOpenAIProvider({ id: "openai", apiKey: null, model: "m" }, fetchImpl).generateJSON(
        request,
      ),
    ).rejects.toBeInstanceOf(ProviderError);
  });

  it("OpenRouter tests the key without spending tokens and names the app", async () => {
    const { fetchImpl, requests } = createFetchMock([jsonResponse({ data: {} })]);
    await createOpenRouterProvider(
      { id: "openrouter", apiKey: "k", model: "m" },
      fetchImpl,
    ).testConnection();
    expect(requests[0]?.url).toBe("https://openrouter.ai/api/v1/key");
    expect((requests[0]?.init?.headers as Record<string, string>)["X-Title"]).toBe("TrialSignpost");
  });
});

describe("Gemini adapter", () => {
  it("uses responseJsonSchema and the key header", async () => {
    const { fetchImpl, requests } = createFetchMock([
      jsonResponse({
        candidates: [{ finishReason: "STOP", content: { parts: [{ text: '{"answer":"g"}' }] } }],
      }),
    ]);
    const provider = createGeminiProvider(
      { id: "gemini", apiKey: "AIza", model: "gemini-3.8-flash" },
      fetchImpl,
    );
    await expect(provider.generateJSON(request)).resolves.toEqual({ answer: "g" });
    expect(requests[0]?.url).toContain("/models/gemini-3.8-flash:generateContent");
    expect((requests[0]?.init?.headers as Record<string, string>)["x-goog-api-key"]).toBe("AIza");
    expect(requests[0]?.body).toMatchObject({
      generationConfig: { responseMimeType: "application/json" },
    });
  });

  it("treats safety blocks as refusals", async () => {
    const { fetchImpl } = createFetchMock([
      jsonResponse({ promptFeedback: { blockReason: "SAFETY" } }),
    ]);
    await expect(
      createGeminiProvider({ id: "gemini", apiKey: "k", model: "m" }, fetchImpl).generateJSON(
        request,
      ),
    ).rejects.toMatchObject({ kind: "refusal" });
  });
});
