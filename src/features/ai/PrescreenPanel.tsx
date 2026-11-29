"use client";

import { ListChecks, Lock, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";

import { AiNotice } from "@/components/ui/Notices";
import { buildTrialContext, type SharedAnswer } from "@/lib/ai/context";
import { prescreenAssessPrompt } from "@/lib/ai/prompts";
import type { Assessment, PrescreenQuestion, PrescreenResult } from "@/lib/ai/schemas";
import { prescreenAssess, prescreenQuestions } from "@/lib/ai/tasks";
import type { LLMProvider } from "@/lib/ai/types";
import { checkAge, checkSex, type LocalCheckResult } from "@/lib/ctgov/age";
import type { TrialDetail } from "@/lib/ctgov/types";
import { cn } from "@/lib/utils/cn";

import { AiError, GuardedText, RemovedNotice, Running, WhatIsSent } from "./AiBits";
import { useAiTask } from "./useAiTask";

export const ASSESSMENT_META: Record<Assessment, { label: string; className: string }> = {
  might_match: { label: "Might match", className: "bg-ok-soft text-ok" },
  might_not_match: { label: "Might not match", className: "bg-danger-soft text-danger" },
  unclear: { label: "Unclear", className: "bg-warn-soft text-warn" },
};

export const ONLY_STUDY_TEAM = "Only the study team can decide eligibility.";

function LocalResult({ result }: { result: LocalCheckResult }) {
  const meta = ASSESSMENT_META[result.result];
  return (
    <li className="flex items-start gap-2 text-sm">
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap",
          meta.className,
        )}
      >
        {meta.label}
      </span>
      <span>
        <strong>{result.label}:</strong> {result.detail}
      </span>
    </li>
  );
}

/**
 * Optional private pre-screen. Age and sex are checked on this device against the published
 * limits. Further questions are picked from the criteria by AI; the person answers them, and
 * only the answers they tick "share" are sent. Nothing here is stored: leaving the page or
 * pressing "Clear my answers" discards it.
 */
export function PrescreenPanel({
  trial,
  onAssessments,
}: {
  trial: TrialDetail;
  onAssessments: (map: Record<string, Assessment> | null) => void;
}) {
  const ageId = useId();
  const [age, setAge] = useState("");
  const [sex, setSex] = useState<"FEMALE" | "MALE" | null>(null);
  const [shareAge, setShareAge] = useState(false);
  const [shareSex, setShareSex] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [share, setShare] = useState<Record<string, boolean>>({});

  const ageNumber = age.trim() === "" ? null : Number(age);
  const validAge =
    ageNumber !== null && Number.isFinite(ageNumber) && ageNumber >= 0 && ageNumber <= 120;
  const localChecks = [
    checkAge(trial, validAge ? Math.min(ageNumber, 90) : null),
    checkSex(trial, sex),
  ].filter((r): r is LocalCheckResult => r !== null);

  const questionsRun = useCallback(
    (provider: LLMProvider, signal: AbortSignal) => prescreenQuestions(provider, trial, signal),
    [trial],
  );
  const questions = useAiTask(questionsRun);
  const questionList = useMemo<PrescreenQuestion[]>(
    () => (questions.state.status === "done" ? questions.state.value.questions : []),
    [questions.state],
  );

  const shared: SharedAnswer[] = useMemo(() => {
    const out: SharedAnswer[] = [];
    // Ages over 90 are sent as "90 or older", the same coarsening the registry itself uses.
    if (shareAge && validAge)
      out.push({
        question: "Age in years",
        answer: ageNumber >= 90 ? "90 or older" : String(Math.floor(ageNumber)),
      });
    if (shareSex && sex)
      out.push({ question: "Sex", answer: sex === "FEMALE" ? "Female" : "Male" });
    for (const q of questionList) {
      const answer = answers[q.id];
      if (answer && share[q.id] !== false) out.push({ question: q.question, answer });
    }
    return out;
  }, [shareAge, validAge, ageNumber, shareSex, sex, questionList, answers, share]);

  const assessRun = useCallback(
    (provider: LLMProvider, signal: AbortSignal) =>
      prescreenAssess(provider, trial, shared, signal),
    [trial, shared],
  );
  const assess = useAiTask<PrescreenResult>(assessRun);
  const prompt = useMemo(
    () => prescreenAssessPrompt(buildTrialContext(trial), shared),
    [trial, shared],
  );

  useEffect(() => {
    if (assess.state.status !== "done") {
      onAssessments(null);
      return;
    }
    onAssessments(
      Object.fromEntries(assess.state.value.items.map((i) => [i.criterionId, i.assessment])),
    );
  }, [assess.state, onAssessments]);

  const clearAll = () => {
    setAge("");
    setSex(null);
    setShareAge(false);
    setShareSex(false);
    setAnswers({});
    setShare({});
    questions.cancel();
    assess.cancel();
    onAssessments(null);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border-2 border-ink bg-sun p-4 text-sm text-sun-ink shadow-sticker-sm dark:border-sun">
        <p className="font-display text-base font-extrabold">{ONLY_STUDY_TEAM}</p>
        <p className="mt-1">
          This private check only highlights which published criteria <em>might</em> match. Your
          answers stay on this device and are never stored. Nothing is sent unless you tick “Share
          with AI” and press the button.
        </p>
      </div>

      <section aria-labelledby={`${ageId}-basics`} className="space-y-3">
        <h3 id={`${ageId}-basics`} className="flex items-center gap-2 text-base">
          <Lock aria-hidden className="size-4 text-ok" /> Checked on this device
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={ageId} className="label">
              Age (years)
            </label>
            <input
              id={ageId}
              type="number"
              inputMode="numeric"
              min={0}
              max={120}
              className="input"
              value={age}
              onChange={(e) => setAge(e.target.value.slice(0, 3))}
            />
            <label className="mt-2 flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                className="size-4 accent-[rgb(var(--c-primary))]"
                checked={shareAge}
                onChange={(e) => setShareAge(e.target.checked)}
              />
              Share with AI
            </label>
          </div>
          <fieldset>
            <legend className="label">Sex at birth</legend>
            <div className="flex gap-2">
              {(["FEMALE", "MALE"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip"
                  aria-pressed={sex === s}
                  onClick={() => setSex(sex === s ? null : s)}
                >
                  {s === "FEMALE" ? "Female" : "Male"}
                </button>
              ))}
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                className="size-4 accent-[rgb(var(--c-primary))]"
                checked={shareSex}
                onChange={(e) => setShareSex(e.target.checked)}
              />
              Share with AI
            </label>
          </fieldset>
        </div>
        {localChecks.length > 0 ? (
          <ul className="space-y-2" aria-live="polite">
            {localChecks.map((r) => (
              <LocalResult key={r.label} result={r} />
            ))}
          </ul>
        ) : null}
      </section>

      <section className="space-y-3 border-t border-line/25 pt-5">
        <h3 className="flex items-center gap-2 text-base">
          <ListChecks aria-hidden className="size-4 text-primary" /> Questions from this
          trial&apos;s criteria
        </h3>
        {questions.state.status === "idle" ? (
          <>
            <p className="text-sm text-muted">
              AI reads the public criteria and picks up to 6 short questions. Only the trial text is
              sent for this step.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void questions.start()}
            >
              <Sparkles aria-hidden className="size-4" /> Pick questions
            </button>
          </>
        ) : null}
        {questions.state.status === "running" ? (
          <Running label="Reading the criteria…" onCancel={questions.cancel} />
        ) : null}
        {questions.state.status === "error" ? (
          <AiError error={questions.state.error} onRetry={() => void questions.start()} />
        ) : null}
        {questionList.length > 0 ? (
          <ol className="space-y-3">
            {questionList.map((q, index) => {
              const options = q.answerType === "yes_no" ? ["Yes", "No", "Not sure"] : q.options;
              return (
                <li key={q.id} className="rounded-2xl border border-line/25 p-4">
                  <fieldset>
                    <legend className="text-[15px] font-semibold">
                      {index + 1}. <GuardedText text={q.question} />
                    </legend>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {options.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className="chip text-xs"
                          aria-pressed={answers[q.id] === option}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: option }))}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                      <span>Relates to criteria {q.criteria.join(", ") || "not listed"}</span>
                      <label className="flex items-center gap-2 font-semibold text-ink">
                        <input
                          type="checkbox"
                          className="size-4 accent-[rgb(var(--c-primary))]"
                          checked={share[q.id] !== false}
                          disabled={!answers[q.id]}
                          onChange={(e) =>
                            setShare((prev) => ({ ...prev, [q.id]: e.target.checked }))
                          }
                        />
                        Share with AI
                      </label>
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
        ) : null}
      </section>

      {questionList.length > 0 || shared.length > 0 ? (
        <section className="space-y-3 border-t border-line/25 pt-5">
          <p className="text-sm">
            <strong>{shared.length}</strong> answer{shared.length === 1 ? "" : "s"} will be shared.
            Your location is never sent.
          </p>
          <WhatIsSent {...prompt} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-pop btn-sm"
              disabled={shared.length === 0 || assess.state.status === "running"}
              onClick={() => void assess.start()}
            >
              <Sparkles aria-hidden className="size-4" /> Highlight criteria that might match
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}>
              <Trash2 aria-hidden className="size-4" /> Clear my answers
            </button>
          </div>
          <div aria-live="polite">
            {assess.state.status === "running" ? (
              <Running label="Comparing with the criteria…" onCancel={assess.cancel} />
            ) : null}
            {assess.state.status === "error" ? (
              <AiError error={assess.state.error} onRetry={() => void assess.start()} />
            ) : null}
            {assess.state.status === "done" ? (
              <div className="space-y-3">
                <AiNotice />
                <RemovedNotice count={assess.state.removed} />
                <p className="rounded-2xl bg-sky-soft p-4 text-[15px] leading-relaxed">
                  <GuardedText text={assess.state.value.summary} />{" "}
                  <strong>{ONLY_STUDY_TEAM}</strong>
                </p>
                <ul className="space-y-2">
                  {assess.state.value.items.map((item) => {
                    const meta = ASSESSMENT_META[item.assessment];
                    return (
                      <li
                        key={`${item.criterionId}-${item.explanation.slice(0, 12)}`}
                        className="flex items-start gap-2 text-sm"
                      >
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap",
                            meta.className,
                          )}
                        >
                          {meta.label}
                        </span>
                        <span>
                          <a href={`#crit-${item.criterionId}`} className="link font-mono text-xs">
                            {item.criterionId}
                          </a>{" "}
                          <GuardedText text={item.explanation} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-xs text-muted">
                  Highlights are also shown next to each criterion in the official text.
                </p>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
