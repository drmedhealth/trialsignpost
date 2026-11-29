"use client";

import { ClipboardList, ListChecks, Sparkles } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";

import type { Assessment } from "@/lib/ai/schemas";
import { PROVIDER_META } from "@/lib/ai/registry";
import type { TrialDetail } from "@/lib/ctgov/types";
import { cn } from "@/lib/utils/cn";
import { selectIsProviderReady, useSettingsStore } from "@/stores/settingsStore";

import { NeedsKey } from "./AiBits";
import { ExplainPanel } from "./ExplainPanel";
import { PrescreenPanel } from "./PrescreenPanel";
import { QuestionsPanel } from "./QuestionsPanel";

const TABS = [
  { id: "explain", label: "Plain language", icon: Sparkles },
  { id: "questions", label: "Questions to ask", icon: ClipboardList },
  { id: "prescreen", label: "Private pre-screen", icon: ListChecks },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** WAI-ARIA tabs (arrow keys move between tabs) holding the three optional AI helpers. */
export function AiPanel({
  trial,
  onAssessments,
}: {
  trial: TrialDetail;
  onAssessments: (map: Record<string, Assessment> | null) => void;
}) {
  const id = useId();
  const [tab, setTab] = useState<TabId>("explain");
  const ready = useSettingsStore(selectIsProviderReady);
  const keysLoaded = useSettingsStore((s) => s.keysLoaded);
  const provider = useSettingsStore((s) => PROVIDER_META[s.activeProvider].label);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.findIndex((t) => t.id === tab);
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % TABS.length
        : event.key === "ArrowLeft"
          ? (index - 1 + TABS.length) % TABS.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? TABS.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    const nextTab = TABS[next];
    if (!nextTab) return;
    setTab(nextTab.id);
    tabRefs.current[next]?.focus();
  };

  return (
    <section aria-labelledby={`${id}-title`} className="card-sticker overflow-hidden">
      <div className="panel-navy px-5 py-4">
        <div aria-hidden className="dot-grid absolute inset-0 text-on-navy/[0.08]" />
        <h2 id={`${id}-title`} className="relative flex items-center gap-2 text-lg text-on-navy">
          <Sparkles aria-hidden className="size-5 text-sun" /> AI helpers
          <span className="ml-auto rounded-full bg-on-navy/10 px-2.5 py-0.5 text-xs font-bold text-sun">
            {ready ? `Using ${provider}` : "Optional · your own key"}
          </span>
        </h2>
      </div>
      <div
        role="tablist"
        aria-label="AI helpers"
        className="flex gap-1 overflow-x-auto border-b border-line/25 bg-surface-2/60 p-1.5"
        onKeyDown={onKey}
      >
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`${id}-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-[13px] font-bold transition-colors",
              tab === t.id ? "bg-surface text-primary shadow-soft" : "text-muted hover:text-ink",
            )}
          >
            <t.icon aria-hidden className="size-4" />
            {t.label}
          </button>
        ))}
      </div>
      {TABS.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${id}-panel-${t.id}`}
          aria-labelledby={`${id}-tab-${t.id}`}
          hidden={tab !== t.id}
          tabIndex={0}
          className="p-5"
        >
          {!keysLoaded ? null : !ready ? (
            tab !== t.id ? null : (
              <NeedsKey />
            )
          ) : t.id === "explain" ? (
            <ExplainPanel trial={trial} />
          ) : t.id === "questions" ? (
            <QuestionsPanel trial={trial} />
          ) : (
            <PrescreenPanel trial={trial} onAssessments={onAssessments} />
          )}
        </div>
      ))}
    </section>
  );
}
