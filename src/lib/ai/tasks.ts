/**
 * The four AI tasks. Each builds its prompt from public trial text (plus shared pre-screen
 * answers), calls the person's own provider, validates the reply with zod and runs the claim
 * guard over every string before returning it.
 */
import { buildTrialContext, type SharedAnswer } from "./context";
import { guardOutput } from "./guard";
import type { LanguageCode } from "./languages";
import {
  explainPrompt,
  prescreenAssessPrompt,
  prescreenQuestionsPrompt,
  questionsPrompt,
} from "./prompts";
import {
  ExplainSchema,
  PrescreenQuestionsSchema,
  PrescreenResultSchema,
  QuestionsSchema,
  type ExplainResult,
  type PrescreenQuestions,
  type PrescreenResult,
  type QuestionsResult,
} from "./schemas";
import type { LLMProvider } from "./types";
import type { TrialDetail } from "@/lib/ctgov/types";

export interface Guarded<T> {
  value: T;
  /** Sentences removed by the claim guard (shown as a notice when > 0). */
  removed: number;
}

export async function explainTrial(
  provider: LLMProvider,
  trial: TrialDetail,
  language: LanguageCode,
  signal?: AbortSignal,
): Promise<Guarded<ExplainResult>> {
  const prompt = explainPrompt(buildTrialContext(trial), language);
  const value = await provider.generateJSON({
    schema: ExplainSchema,
    schemaName: "plain_language_explanation",
    ...prompt,
    signal,
  });
  return guardOutput(value);
}

export async function questionsForTeam(
  provider: LLMProvider,
  trial: TrialDetail,
  language: LanguageCode,
  signal?: AbortSignal,
): Promise<Guarded<QuestionsResult>> {
  const prompt = questionsPrompt(buildTrialContext(trial), language);
  const value = await provider.generateJSON({
    schema: QuestionsSchema,
    schemaName: "questions_for_study_team",
    ...prompt,
    signal,
  });
  return guardOutput(value);
}

/** Drops questions that would collect identifiers, in case a model ignores the prompt. */
const IDENTIFYING =
  /\b(name|birth|address|zip|postcode|phone|email|social security|ssn|mrn|insurance (?:id|number))\b/i;

export async function prescreenQuestions(
  provider: LLMProvider,
  trial: TrialDetail,
  signal?: AbortSignal,
): Promise<Guarded<PrescreenQuestions>> {
  const prompt = prescreenQuestionsPrompt(buildTrialContext(trial));
  const value = await provider.generateJSON({
    schema: PrescreenQuestionsSchema,
    schemaName: "prescreen_questions",
    ...prompt,
    signal,
  });
  const safe = {
    questions: value.questions
      .filter((q) => !IDENTIFYING.test(q.question))
      .map((q) => ({
        ...q,
        options:
          q.answerType === "yes_no"
            ? []
            : q.options.some((o) => /not sure/i.test(o))
              ? q.options
              : [...q.options, "Not sure"],
      })),
  };
  return guardOutput(safe);
}

export async function prescreenAssess(
  provider: LLMProvider,
  trial: TrialDetail,
  answers: readonly SharedAnswer[],
  signal?: AbortSignal,
): Promise<Guarded<PrescreenResult>> {
  const prompt = prescreenAssessPrompt(buildTrialContext(trial), answers);
  const value = await provider.generateJSON({
    schema: PrescreenResultSchema,
    schemaName: "prescreen_assessment",
    ...prompt,
    signal,
  });
  return guardOutput(value);
}
