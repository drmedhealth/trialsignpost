"use client";

import { ClipboardCopy, ClipboardList, Printer } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { AiNotice } from "@/components/ui/Notices";
import { buildTrialContext } from "@/lib/ai/context";
import { languageOf } from "@/lib/ai/languages";
import { questionsPrompt } from "@/lib/ai/prompts";
import { questionsForTeam } from "@/lib/ai/tasks";
import type { LLMProvider } from "@/lib/ai/types";
import type { TrialDetail } from "@/lib/ctgov/types";
import { useSettingsStore } from "@/stores/settingsStore";

import { AiError, GuardedText, RemovedNotice, Running, WhatIsSent } from "./AiBits";
import { LanguagePicker } from "./LanguagePicker";
import { useAiTask } from "./useAiTask";

export function QuestionsPanel({ trial }: { trial: TrialDetail }) {
  const language = useSettingsStore((s) => s.language);
  const lang = languageOf(language);
  const run = useCallback(
    (provider: LLMProvider, signal: AbortSignal) =>
      questionsForTeam(provider, trial, language, signal),
    [trial, language],
  );
  const { state, start, cancel } = useAiTask(run);
  const prompt = useMemo(
    () => questionsPrompt(buildTrialContext(trial), language),
    [trial, language],
  );
  const [ticked, setTicked] = useState<Set<string>>(new Set());

  const copy = async () => {
    if (state.status !== "done") return;
    const text = [
      `Questions for the study team: ${trial.title} (${trial.nctId})`,
      ...state.value.groups.flatMap((g) => [``, g.topic, ...g.questions.map((q) => `[ ] ${q}`)]),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Checklist copied");
    } catch {
      toast.error("Couldn't copy the checklist.");
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        A checklist to take to the study team: costs, travel, placebo, time commitment, what happens
        after, and more. Tick questions as you ask them (ticks are not saved).
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LanguagePicker />
        {state.status !== "running" ? (
          <button type="button" className="btn btn-pop btn-sm" onClick={() => void start()}>
            <ClipboardList aria-hidden className="size-4" />
            {state.status === "done" ? "Make a new list" : "Make my question list"}
          </button>
        ) : null}
      </div>
      <WhatIsSent {...prompt} />
      <div aria-live="polite">
        {state.status === "running" ? (
          <Running label="Writing questions…" onCancel={cancel} />
        ) : null}
        {state.status === "error" ? (
          <AiError error={state.error} onRetry={() => void start()} />
        ) : null}
        {state.status === "done" ? (
          <article
            lang={lang.code}
            dir={lang.dir}
            className="space-y-4"
            aria-label="Questions to ask the study team"
          >
            <AiNotice />
            <RemovedNotice count={state.removed} />
            {state.value.groups.map((group) => (
              <fieldset key={group.topic} className="rounded-2xl border border-line/25 p-4">
                <legend className="px-1 font-display font-bold">{group.topic}</legend>
                <ul className="mt-1 space-y-2">
                  {group.questions.map((q) => {
                    const key = `${group.topic}:${q}`;
                    return (
                      <li key={key}>
                        <label className="flex cursor-pointer items-start gap-2.5 text-[15px] leading-relaxed">
                          <input
                            type="checkbox"
                            className="mt-1 size-4 accent-[rgb(var(--c-primary))]"
                            checked={ticked.has(key)}
                            onChange={() =>
                              setTicked((prev) => {
                                const next = new Set(prev);
                                if (next.has(key)) next.delete(key);
                                else next.add(key);
                                return next;
                              })
                            }
                          />
                          <span className={ticked.has(key) ? "text-muted line-through" : undefined}>
                            <GuardedText text={q} />
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => void copy()}>
                <ClipboardCopy aria-hidden className="size-4" /> Copy checklist
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => window.print()}
              >
                <Printer aria-hidden className="size-4" /> Print
              </button>
            </div>
          </article>
        ) : null}
      </div>
    </div>
  );
}
