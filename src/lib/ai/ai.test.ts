import { describe, expect, it, vi } from "vitest";

import studyFixture from "@/lib/ctgov/fixtures/study-NCT05390892.json";
import { parseStudyResponse } from "@/lib/ctgov/parse";

import { buildTrialContext, clip } from "./context";
import { REMOVED_NOTE, containsForbiddenClaim, guardOutput, guardText } from "./guard";
import { parseModelJson } from "./json";
import { explainPrompt, prescreenAssessPrompt } from "./prompts";
import { ExplainSchema, PrescreenQuestionsSchema, PrescreenResultSchema } from "./schemas";
import { explainTrial, prescreenQuestions } from "./tasks";
import type { GenerateJSONRequest, LLMProvider } from "./types";

const trial = parseStudyResponse(studyFixture);

function fakeProvider(reply: unknown) {
  const calls: GenerateJSONRequest<unknown>[] = [];
  const provider: LLMProvider = {
    id: "openai",
    model: "test",
    generateJSON: vi.fn(async (request: GenerateJSONRequest<unknown>) => {
      calls.push(request);
      return request.schema.parse(reply);
    }) as LLMProvider["generateJSON"],
    testConnection: vi.fn(async () => undefined),
  };
  return { provider, calls };
}

const EXPLAIN = {
  overview: "This study tests a medicine. You are eligible if you have diabetes.",
  keyPoints: ["Phase 4."],
  whatHappens: ["Take a pill daily."],
  whoMayJoin: ["Adults 40 to 80 with type 2 diabetes."],
  whoMayNotJoin: ["People with type 1 diabetes."],
  terms: [{ term: "Placebo", meaning: "A pill with no medicine." }],
};

describe("claim guard", () => {
  it.each([
    "You are eligible for this study.",
    "You qualify for this trial.",
    "You're likely a good fit.",
    "You can join this trial today.",
    "You should stop taking metformin.",
    "I recommend taking the study drug.",
  ])("removes: %s", (text) => {
    expect(containsForbiddenClaim(text)).toBe(true);
    expect(guardText(text).text).toBe(REMOVED_NOTE);
  });

  it.each([
    "People with type 2 diabetes may be able to join.",
    "Only the study team can decide eligibility.",
    "Ask whether you can keep seeing your own doctor.",
  ])("keeps: %s", (text) => {
    expect(guardText(text)).toEqual({ text, removed: 0 });
  });

  it("only replaces the offending sentence", () => {
    const { text, removed } = guardText("It tests a pill. You are eligible. It lasts a year.");
    expect(removed).toBe(1);
    expect(text).toContain("It tests a pill.");
    expect(text).toContain("It lasts a year.");
  });

  it("walks nested results", () => {
    const { value, removed } = guardOutput(EXPLAIN);
    expect(removed).toBe(1);
    expect(value.overview).toContain(REMOVED_NOTE);
    expect(value.terms[0]?.term).toBe("Placebo");
  });
});

describe("AI output schemas", () => {
  it("accept valid replies and reject invalid ones", () => {
    expect(ExplainSchema.safeParse(EXPLAIN).success).toBe(true);
    expect(ExplainSchema.safeParse({ ...EXPLAIN, whoMayJoin: "not a list" }).success).toBe(false);
    expect(
      PrescreenResultSchema.safeParse({
        items: [{ criterionId: "I1", assessment: "eligible", explanation: "x" }],
        summary: "s",
      }).success,
    ).toBe(false);
    expect(
      PrescreenQuestionsSchema.safeParse({
        questions: [
          { id: "q1", question: "Q?", answerType: "free_text", options: [], criteria: [] },
        ],
      }).success,
    ).toBe(false);
  });

  it("parses fenced model JSON", () => {
    expect(parseModelJson(`\`\`\`json\n${JSON.stringify(EXPLAIN)}\n\`\`\``, ExplainSchema).ok).toBe(
      true,
    );
  });
});

describe("what is sent", () => {
  it("contains public trial text and criterion ids but no location or contacts", () => {
    const context = buildTrialContext(trial);
    const text = JSON.stringify(context);
    expect(context.nctId).toBe("NCT05390892");
    expect(context.criteria[0]?.id).toBe("I1");
    expect(text).not.toMatch(/geoPoint|"lat"|"lon"|studyteam@example\.org|555-0100/);
    expect(Object.keys(context)).not.toContain("locations");
  });

  it("puts only the shared answers into the pre-screen prompt", () => {
    const prompt = prescreenAssessPrompt(buildTrialContext(trial), [
      { question: "Sex", answer: "Female" },
    ]);
    const userText = prompt.messages[0]?.text ?? "";
    expect(userText).toContain('"answer": "Female"');
    expect(userText).not.toMatch(/Chicago|41\.8/);
  });

  it("asks for another language when chosen", () => {
    expect(explainPrompt(buildTrialContext(trial), "es").system).toContain("Spanish");
    expect(explainPrompt(buildTrialContext(trial), "en").system).toContain("plain English");
  });

  it("clips long text at a sentence boundary", () => {
    const long = "Sentence one is here. ".repeat(50);
    const out = clip(long, 100);
    expect(out.length).toBeLessThanOrEqual(101);
    expect(out.endsWith(".…")).toBe(true);
  });
});

describe("tasks", () => {
  it("explains with the right schema and guards the output", async () => {
    const { provider, calls } = fakeProvider(EXPLAIN);
    const result = await explainTrial(provider, trial, "en");
    expect(calls[0]?.schemaName).toBe("plain_language_explanation");
    expect(result.removed).toBe(1);
  });

  it("drops pre-screen questions that ask for identifiers and adds 'Not sure'", async () => {
    const { provider } = fakeProvider({
      questions: [
        {
          id: "q1",
          question: "What is your date of birth?",
          answerType: "choice",
          options: ["a", "b"],
          criteria: [],
        },
        {
          id: "q2",
          question: "What type of diabetes do you have?",
          answerType: "choice",
          options: ["Type 1", "Type 2"],
          criteria: ["I1"],
        },
      ],
    });
    const { value } = await prescreenQuestions(provider, trial);
    expect(value.questions.map((q) => q.id)).toEqual(["q2"]);
    expect(value.questions[0]?.options).toContain("Not sure");
  });
});
