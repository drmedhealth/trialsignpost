/**
 * Structured outputs requested from the AI provider. Every reply is validated against these
 * schemas (and repaired or re-asked once) before anything is shown.
 *
 * All fields are required and objects are closed so the same schema works with OpenAI strict
 * mode, Anthropic structured outputs and Gemini response schemas.
 */
import { z } from "zod";

const Bullets = z.array(z.string().min(1).max(600)).max(12);

export const ExplainSchema = z.object({
  overview: z.string().min(1).max(900),
  keyPoints: Bullets,
  whatHappens: Bullets,
  whoMayJoin: Bullets,
  whoMayNotJoin: Bullets,
  terms: z
    .array(z.object({ term: z.string().min(1).max(80), meaning: z.string().min(1).max(300) }))
    .max(10),
});
export type ExplainResult = z.infer<typeof ExplainSchema>;

export const QuestionsSchema = z.object({
  groups: z
    .array(
      z.object({
        topic: z.string().min(1).max(60),
        questions: z.array(z.string().min(1).max(300)).min(1).max(8),
      }),
    )
    .min(1)
    .max(10),
});
export type QuestionsResult = z.infer<typeof QuestionsSchema>;

export const PrescreenQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string().min(1).max(12),
        question: z.string().min(1).max(240),
        /** "yes_no" questions render Yes / No / Not sure; "choice" renders `options`. */
        answerType: z.enum(["yes_no", "choice"]),
        options: z.array(z.string().min(1).max(80)).max(6),
        /** Criterion references from the official text, such as "I2" or "E5". */
        criteria: z.array(z.string().max(8)).max(6),
      }),
    )
    .max(6),
});
export type PrescreenQuestions = z.infer<typeof PrescreenQuestionsSchema>;
export type PrescreenQuestion = PrescreenQuestions["questions"][number];

export const ASSESSMENTS = ["might_match", "might_not_match", "unclear"] as const;
export type Assessment = (typeof ASSESSMENTS)[number];

export const PrescreenResultSchema = z.object({
  items: z
    .array(
      z.object({
        criterionId: z.string().max(8),
        assessment: z.enum(ASSESSMENTS),
        explanation: z.string().min(1).max(400),
      }),
    )
    .max(30),
  summary: z.string().min(1).max(600),
});
export type PrescreenResult = z.infer<typeof PrescreenResultSchema>;
