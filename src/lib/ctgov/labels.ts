/**
 * Enumerations used by the ClinicalTrials.gov API v2, with plain-language labels.
 * Values are the API's own enum strings so they can be sent back as filters unchanged.
 */

export const STATUSES = [
  "RECRUITING",
  "NOT_YET_RECRUITING",
  "ENROLLING_BY_INVITATION",
  "ACTIVE_NOT_RECRUITING",
  "COMPLETED",
  "SUSPENDED",
  "TERMINATED",
  "WITHDRAWN",
  "UNKNOWN",
] as const;
export type TrialStatus = (typeof STATUSES)[number];

/** Visual tone of a status. Always rendered together with its text label, never colour alone. */
export type StatusTone = "recruiting" | "soon" | "active" | "done" | "stopped";

export const STATUS_META: Readonly<
  Record<TrialStatus, { label: string; tone: StatusTone; hint: string }>
> = {
  RECRUITING: {
    label: "Recruiting",
    tone: "recruiting",
    hint: "Looking for participants now.",
  },
  NOT_YET_RECRUITING: {
    label: "Not yet recruiting",
    tone: "soon",
    hint: "Approved but has not started enrolling.",
  },
  ENROLLING_BY_INVITATION: {
    label: "By invitation",
    tone: "soon",
    hint: "Only people invited by the study team can join.",
  },
  ACTIVE_NOT_RECRUITING: {
    label: "Active, not recruiting",
    tone: "active",
    hint: "Running, but no longer enrolling new people.",
  },
  COMPLETED: { label: "Completed", tone: "done", hint: "The study has ended." },
  SUSPENDED: { label: "Suspended", tone: "stopped", hint: "Paused; may resume." },
  TERMINATED: { label: "Terminated", tone: "stopped", hint: "Stopped early." },
  WITHDRAWN: { label: "Withdrawn", tone: "stopped", hint: "Stopped before enrolling anyone." },
  UNKNOWN: { label: "Status unknown", tone: "stopped", hint: "Not updated recently." },
};

/** Statuses a person can still act on; the default search filter. */
export const OPEN_STATUSES: readonly TrialStatus[] = ["RECRUITING", "NOT_YET_RECRUITING"];

export const PHASES = ["EARLY_PHASE1", "PHASE1", "PHASE2", "PHASE3", "PHASE4", "NA"] as const;
export type TrialPhase = (typeof PHASES)[number];

export const PHASE_META: Readonly<Record<TrialPhase, { label: string; short: string }>> = {
  EARLY_PHASE1: { label: "Early phase 1", short: "Early 1" },
  PHASE1: { label: "Phase 1", short: "1" },
  PHASE2: { label: "Phase 2", short: "2" },
  PHASE3: { label: "Phase 3", short: "3" },
  PHASE4: { label: "Phase 4", short: "4" },
  NA: { label: "No phase", short: "N/A" },
};

export const STUDY_TYPES = ["INTERVENTIONAL", "OBSERVATIONAL", "EXPANDED_ACCESS"] as const;
export type StudyType = (typeof STUDY_TYPES)[number];

export const STUDY_TYPE_META: Readonly<Record<StudyType, { label: string; hint: string }>> = {
  INTERVENTIONAL: {
    label: "Interventional",
    hint: "Tests a treatment, device, behaviour or procedure.",
  },
  OBSERVATIONAL: {
    label: "Observational",
    hint: "Watches and measures; no treatment is assigned.",
  },
  EXPANDED_ACCESS: {
    label: "Expanded access",
    hint: "Access to an investigational treatment outside a trial.",
  },
};

export const SEXES = ["ALL", "FEMALE", "MALE"] as const;
export type TrialSex = (typeof SEXES)[number];
export const SEX_META: Readonly<Record<TrialSex, string>> = {
  ALL: "All sexes",
  FEMALE: "Female",
  MALE: "Male",
};

/** CT.gov's own age groups (`stdAges`): used for the search filter instead of an exact age. */
export const AGE_GROUPS = ["CHILD", "ADULT", "OLDER_ADULT"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];
export const AGE_GROUP_META: Readonly<Record<AgeGroup, { label: string; range: string }>> = {
  CHILD: { label: "Child", range: "0–17" },
  ADULT: { label: "Adult", range: "18–64" },
  OLDER_ADULT: { label: "Older adult", range: "65+" },
};

const INTERVENTION_TYPE_LABEL: Readonly<Record<string, string>> = {
  DRUG: "Drug",
  DEVICE: "Device",
  BIOLOGICAL: "Biological",
  PROCEDURE: "Procedure",
  RADIATION: "Radiation",
  BEHAVIORAL: "Behavioural",
  GENETIC: "Genetic",
  DIETARY_SUPPLEMENT: "Dietary supplement",
  COMBINATION_PRODUCT: "Combination product",
  DIAGNOSTIC_TEST: "Diagnostic test",
  OTHER: "Other",
};

export function isStatus(value: string | undefined): value is TrialStatus {
  return value !== undefined && (STATUSES as readonly string[]).includes(value);
}

export function isPhase(value: string): value is TrialPhase {
  return (PHASES as readonly string[]).includes(value);
}

export function isStudyType(value: string | undefined): value is StudyType {
  return value !== undefined && (STUDY_TYPES as readonly string[]).includes(value);
}

export function interventionTypeLabel(type: string | undefined): string {
  if (!type) return "Other";
  return INTERVENTION_TYPE_LABEL[type] ?? humanizeEnum(type);
}

/** "ACTIVE_NOT_RECRUITING" -> "Active not recruiting". */
export function humanizeEnum(value: string): string {
  const words = value.toLowerCase().split("_").filter(Boolean);
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Phase 2/3" style label for a list of phases. */
export function phaseLabel(phases: readonly TrialPhase[]): string {
  if (phases.length === 0) return "Not specified";
  if (phases.length === 1 && phases[0]) return PHASE_META[phases[0]].label;
  const numbers = phases.filter((p) => p !== "NA").map((p) => PHASE_META[p].short);
  return `Phase ${numbers.join("/")}`;
}
