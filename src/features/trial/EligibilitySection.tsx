"use client";

import { motion } from "framer-motion";
import { Check, Minus } from "lucide-react";
import { useMemo, useState } from "react";

import { ASSESSMENT_META } from "@/features/ai/PrescreenPanel";
import { useMotionOk } from "@/hooks/useMotionOk";
import type { Assessment } from "@/lib/ai/schemas";
import { splitEligibility, type CriteriaKind } from "@/lib/ctgov/eligibility";
import { cn } from "@/lib/utils/cn";

const PREVIEW = 8;

const KIND_META: Record<
  CriteriaKind,
  { title: string; tone: string; icon: "check" | "minus" | "dot" }
> = {
  inclusion: {
    title: "Who can join (inclusion criteria)",
    tone: "bg-ok text-white dark:text-navy",
    icon: "check",
  },
  exclusion: {
    title: "Who cannot join (exclusion criteria)",
    tone: "bg-danger text-white dark:text-navy",
    icon: "minus",
  },
  other: { title: "Eligibility notes", tone: "bg-primary text-primary-ink", icon: "dot" },
};

/**
 * The official eligibility text, split into lists. Each item's tick animates in as it scrolls
 * into view ("checklist ticks in"); with reduced motion it is simply shown. Pre-screen
 * highlights from the AI appear as labelled badges, never as colour alone.
 */
export function EligibilitySection({
  text,
  assessments,
}: {
  text: string;
  assessments: Record<string, Assessment> | null;
}) {
  const ok = useMotionOk();
  const sections = useMemo(() => splitEligibility(text), [text]);
  const [expanded, setExpanded] = useState(false);
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  // Long lists start collapsed per section; AI highlights always show everything.
  const showAll = expanded || assessments !== null || total <= PREVIEW * 2;

  if (sections.length === 0) {
    return <p className="text-muted">The registry record does not list eligibility criteria.</p>;
  }

  return (
    <div className="space-y-6">
      {sections.map((section, s) => {
        const meta = KIND_META[section.kind];
        return (
          <div key={`${section.kind}-${s}`}>
            <h3 className="text-lg">{section.heading || meta.title}</h3>
            <ul className="mt-3 space-y-2">
              {(showAll ? section.items : section.items.slice(0, PREVIEW)).map((item, i) => {
                const assessment = assessments?.[item.id];
                return (
                  <li
                    key={item.id}
                    id={`crit-${item.id}`}
                    className={cn(
                      "flex scroll-mt-24 items-start gap-3 rounded-2xl px-3 py-2 text-[15px] leading-relaxed",
                      item.depth === 1 && "ml-8",
                      assessment && "ring-2 ring-inset",
                      assessment === "might_match" && "bg-ok-soft ring-ok/40",
                      assessment === "might_not_match" && "bg-danger-soft ring-danger/40",
                      assessment === "unclear" && "bg-warn-soft ring-warn/40",
                    )}
                  >
                    <motion.span
                      aria-hidden
                      initial={ok ? { scale: 0, rotate: -45 } : false}
                      whileInView={{ scale: 1, rotate: 0 }}
                      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 18,
                        delay: Math.min(i, 8) * 0.04,
                      }}
                      className={cn(
                        "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
                        meta.tone,
                        item.depth === 1 && "size-4 opacity-80",
                      )}
                    >
                      {meta.icon === "check" ? (
                        <Check className="size-3" strokeWidth={3.5} />
                      ) : meta.icon === "minus" ? (
                        <Minus className="size-3" strokeWidth={3.5} />
                      ) : (
                        <span className="size-1.5 rounded-full bg-current" />
                      )}
                    </motion.span>
                    <span className="min-w-0 flex-1">
                      <span className="sr-only">
                        {section.kind === "other" ? "" : `${section.kind} criterion ${item.id}: `}
                      </span>
                      {item.text}
                      {assessment ? (
                        <span
                          className={cn(
                            "ml-2 inline-flex rounded-full px-2 py-0.5 align-middle text-xs font-bold",
                            ASSESSMENT_META[assessment].className,
                          )}
                        >
                          AI: {ASSESSMENT_META[assessment].label}
                        </span>
                      ) : null}
                    </span>
                    <span aria-hidden className="mt-1 font-mono text-[10px] text-muted">
                      {item.id}
                    </span>
                  </li>
                );
              })}
            </ul>
            {!showAll && section.items.length > PREVIEW ? (
              <p className="mt-2 pl-3 text-sm text-muted">
                + {section.items.length - PREVIEW} more in this list
              </p>
            ) : null}
          </div>
        );
      })}
      {!showAll ? (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          aria-expanded={false}
          onClick={() => setExpanded(true)}
        >
          Show all {total} criteria
        </button>
      ) : null}
    </div>
  );
}
