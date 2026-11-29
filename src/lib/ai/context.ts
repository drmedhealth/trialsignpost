/**
 * Builds exactly what is sent to the AI provider, and nothing more.
 *
 * What goes out: the trial's public registry text (title, summary, design, interventions,
 * eligibility criteria) and, for the pre-screen only, the answers the person ticked "share".
 * What never goes out: their location or distance, the search they ran, saved trials, contact
 * details of study sites, or anything else on the device. `buildTrialContext` takes a trial
 * record and copies named public fields, so new fields are never sent by accident.
 */
import { ageRangeLabel } from "@/lib/ctgov/age";
import { flattenCriteria, splitEligibility } from "@/lib/ctgov/eligibility";
import { interventionTypeLabel, phaseLabel, SEX_META, STATUS_META } from "@/lib/ctgov/labels";
import type { TrialDetail } from "@/lib/ctgov/types";

/** Long registry texts are cut at a sentence boundary to keep requests fast and cheap. */
const LIMITS = { summary: 2500, description: 4000, criterion: 600, criteria: 60 } as const;

export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const stop = cut.lastIndexOf(". ");
  return `${stop > max * 0.6 ? cut.slice(0, stop + 1) : cut}…`;
}

export interface TrialContext {
  nctId: string;
  title: string;
  officialTitle: string;
  status: string;
  phase: string;
  studyType: string;
  conditions: string[];
  interventions: string[];
  arms: string[];
  briefSummary: string;
  detailedDescription: string;
  primaryOutcomes: string[];
  ages: string;
  sex: string;
  healthyVolunteers: string;
  criteria: { id: string; kind: string; text: string }[];
}

export function buildTrialContext(trial: TrialDetail): TrialContext {
  const criteria = flattenCriteria(splitEligibility(trial.eligibilityText))
    .slice(0, LIMITS.criteria)
    .map((c) => ({ id: c.id, kind: c.kind, text: clip(c.text, LIMITS.criterion) }));
  return {
    nctId: trial.nctId,
    title: trial.title,
    officialTitle: trial.officialTitle,
    status: STATUS_META[trial.status].label,
    phase: phaseLabel(trial.phases),
    studyType: trial.studyType ?? "Not specified",
    conditions: trial.conditions.slice(0, 15),
    interventions: trial.interventions
      .slice(0, 12)
      .map((i) =>
        [`${interventionTypeLabel(i.type)}: ${i.name}`, clip(i.description, 300)]
          .filter(Boolean)
          .join(" — "),
      ),
    arms: trial.arms
      .slice(0, 8)
      .map((a) => [a.label, a.type, clip(a.description, 300)].filter(Boolean).join(" — ")),
    briefSummary: clip(trial.briefSummary, LIMITS.summary),
    detailedDescription: clip(trial.detailedDescription, LIMITS.description),
    primaryOutcomes: trial.primaryOutcomes
      .slice(0, 6)
      .map(
        (o) =>
          [o.measure, o.timeFrame].filter(Boolean).join(" (time frame: ") +
          (o.timeFrame ? ")" : ""),
      ),
    ages: ageRangeLabel(trial.minAge, trial.maxAge),
    sex: SEX_META[trial.sex],
    healthyVolunteers:
      trial.healthyVolunteers === null ? "Not stated" : trial.healthyVolunteers ? "Yes" : "No",
    criteria,
  };
}

/** One answer the person chose to share for the pre-screen. */
export interface SharedAnswer {
  question: string;
  answer: string;
}

export function trialContextText(context: TrialContext): string {
  return [
    '<trial_record source="ClinicalTrials.gov">',
    JSON.stringify(context, null, 2),
    "</trial_record>",
  ].join("\n");
}
