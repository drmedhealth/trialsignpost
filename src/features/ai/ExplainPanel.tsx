"use client";

import { motion } from "framer-motion";
import { CheckCircle2, CircleSlash, Sparkles } from "lucide-react";
import { useCallback, useMemo } from "react";

import { AiNotice } from "@/components/ui/Notices";
import { useMotionOk } from "@/hooks/useMotionOk";
import { buildTrialContext } from "@/lib/ai/context";
import { languageOf } from "@/lib/ai/languages";
import { explainPrompt } from "@/lib/ai/prompts";
import { explainTrial } from "@/lib/ai/tasks";
import type { LLMProvider } from "@/lib/ai/types";
import type { TrialDetail } from "@/lib/ctgov/types";
import { useSettingsStore } from "@/stores/settingsStore";

import { AiError, GuardedText, RemovedNotice, Running, WhatIsSent } from "./AiBits";
import { LanguagePicker } from "./LanguagePicker";
import { useAiTask } from "./useAiTask";

function Bullets({ items, icon }: { items: readonly string[]; icon?: "yes" | "no" }) {
  const ok = useMotionOk();
  if (items.length === 0) return <p className="text-sm text-muted">Not stated in the record.</p>;
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <motion.li
          key={`${i}-${item.slice(0, 20)}`}
          initial={ok ? { opacity: 0, x: -8 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.05, duration: 0.35 }}
          className="flex items-start gap-2.5 text-[15px] leading-relaxed"
        >
          {icon === "yes" ? (
            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-ok" />
          ) : icon === "no" ? (
            <CircleSlash aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
          ) : (
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
          )}
          <span>
            <GuardedText text={item} />
          </span>
        </motion.li>
      ))}
    </ul>
  );
}

export function ExplainPanel({ trial }: { trial: TrialDetail }) {
  const language = useSettingsStore((s) => s.language);
  const lang = languageOf(language);
  const run = useCallback(
    (provider: LLMProvider, signal: AbortSignal) => explainTrial(provider, trial, language, signal),
    [trial, language],
  );
  const { state, start, cancel } = useAiTask(run);
  const prompt = useMemo(
    () => explainPrompt(buildTrialContext(trial), language),
    [trial, language],
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Rewrites the summary and who can join at about a 6th to 8th grade reading level. The
        official text stays on this page.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LanguagePicker />
        {state.status !== "running" ? (
          <button type="button" className="btn btn-pop btn-sm" onClick={() => void start()}>
            <Sparkles aria-hidden className="size-4" />
            {state.status === "done" ? "Explain again" : "Explain in plain language"}
          </button>
        ) : null}
      </div>
      <WhatIsSent {...prompt} />

      <div aria-live="polite">
        {state.status === "running" ? (
          <Running label="Writing a plain-language version…" onCancel={cancel} />
        ) : null}
        {state.status === "error" ? (
          <AiError error={state.error} onRetry={() => void start()} />
        ) : null}
        {state.status === "done" ? (
          <article
            lang={lang.code}
            dir={lang.dir}
            className="space-y-5"
            aria-label="Plain-language explanation"
          >
            <AiNotice />
            <RemovedNotice count={state.removed} />
            <section>
              <h3 className="text-base">In short</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed">
                <GuardedText text={state.value.overview} />
              </p>
            </section>
            <section>
              <h3 className="text-base">Key points</h3>
              <div className="mt-2">
                <Bullets items={state.value.keyPoints} />
              </div>
            </section>
            <section>
              <h3 className="text-base">What happens in the study</h3>
              <div className="mt-2">
                <Bullets items={state.value.whatHappens} />
              </div>
            </section>
            <section className="rounded-2xl bg-ok-soft p-4">
              <h3 className="text-base">Who may be able to join</h3>
              <p className="text-xs text-muted">Plain-language version of the inclusion criteria</p>
              <div className="mt-2">
                <Bullets items={state.value.whoMayJoin} icon="yes" />
              </div>
            </section>
            <section className="rounded-2xl bg-danger-soft p-4">
              <h3 className="text-base">Who may not be able to join</h3>
              <p className="text-xs text-muted">Plain-language version of the exclusion criteria</p>
              <div className="mt-2">
                <Bullets items={state.value.whoMayNotJoin} icon="no" />
              </div>
            </section>
            {state.value.terms.length > 0 ? (
              <section>
                <h3 className="text-base">Words to know</h3>
                <dl className="mt-2 grid gap-2">
                  {state.value.terms.map((t) => (
                    <div key={t.term} className="rounded-xl border border-line/25 p-3">
                      <dt className="font-bold">{t.term}</dt>
                      <dd className="text-sm text-muted">
                        <GuardedText text={t.meaning} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </article>
        ) : null}
      </div>
    </div>
  );
}
