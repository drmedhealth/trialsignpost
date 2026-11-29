import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import {
  assertUsableMessage,
  createAnthropicProvider,
  mapAnthropicError,
  type AnthropicClient,
} from "./anthropic";

type BetaMessage = Anthropic.Beta.BetaMessage;

function message(patch: Partial<BetaMessage>): BetaMessage {
  return {
    id: "msg",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: [{ type: "text", text: '{"answer":"ok"}', citations: null }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
    ...patch,
  } as BetaMessage;
}

describe("Anthropic adapter", () => {
  it("streams with structured JSON output, refusal fallbacks and the default model", async () => {
    const stream = vi.fn(() => ({ finalMessage: async () => message({}) }));
    const client = { beta: { messages: { stream } }, models: {} } as unknown as AnthropicClient;
    const provider = createAnthropicProvider(
      { id: "anthropic", apiKey: "sk-ant", model: "claude-opus-5-5" },
      () => client,
    );
    await expect(
      provider.generateJSON({
        schema: z.object({ answer: z.string() }),
        schemaName: "t",
        system: "s",
        messages: [{ role: "user", text: "hi" }],
      }),
    ).resolves.toEqual({ answer: "ok" });
    const params = (stream.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(params).toMatchObject({
      model: "claude-opus-5-5",
      fallbacks: "default",
      betas: ["server-side-fallback-2026-07-01"],
      output_config: { format: { type: "json_schema" } },
    });
    expect(params).not.toHaveProperty("temperature");
    expect(params).not.toHaveProperty("thinking");
  });

  it("checks stop_reason before reading content", () => {
    expect(() => assertUsableMessage(message({ stop_reason: "refusal" }))).toThrow(/declined/);
    expect(() => assertUsableMessage(message({ stop_reason: "max_tokens" }))).toThrow(
      /token limit/,
    );
  });

  it("maps SDK errors", () => {
    expect(mapAnthropicError(new Anthropic.APIUserAbortError(), "m").kind).toBe("aborted");
    expect(mapAnthropicError(new Error("boom"), "m").kind).toBe("network");
  });
});
