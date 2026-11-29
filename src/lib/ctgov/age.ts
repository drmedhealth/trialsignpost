/**
 * Local age/sex checks against the trial's published limits. Runs entirely on the device: the
 * person's age and sex are compared here and are never sent anywhere for this check.
 */
import type { TrialSex } from "./labels";
import type { TrialSummary } from "./types";

const UNIT_IN_YEARS: Readonly<Record<string, number>> = {
  year: 1,
  month: 1 / 12,
  week: 1 / 52.1775,
  day: 1 / 365.25,
  hour: 1 / 8766,
  minute: 1 / 525960,
};

/** "18 Years" -> 18, "6 Months" -> 0.5, "" or "N/A" -> null. */
export function parseAgeToYears(value: string): number | null {
  const match = /^\s*(\d+(?:\.\d+)?)\s*([a-z]+?)s?\s*$/i.exec(value);
  if (!match?.[1] || !match[2]) return null;
  const factor = UNIT_IN_YEARS[match[2].toLowerCase()];
  return factor === undefined ? null : Number(match[1]) * factor;
}

/** "18 to 75 years", "18 years and older", "Up to 17 years", "Any age". */
export function ageRangeLabel(minAge: string, maxAge: string): string {
  const min = minAge.trim();
  const max = maxAge.trim();
  const lower = (s: string) => s.replace(/Years?/, "years").replace(/Months?/, "months");
  if (min && max) {
    const [minN, minU] = min.split(" ");
    const [maxN, maxU] = max.split(" ");
    if (minU === maxU && minN && maxN) return `${minN} to ${lower(max)}`;
    return `${lower(min)} to ${lower(max)}`;
  }
  if (min) return `${lower(min)} and older`;
  if (max) return `Up to ${lower(max)}`;
  return "Any age";
}

export type LocalCheck = "might_match" | "might_not_match" | "unclear";

export interface LocalCheckResult {
  label: string;
  result: LocalCheck;
  detail: string;
}

export function checkAge(
  trial: Pick<TrialSummary, "minAge" | "maxAge">,
  age: number | null,
): LocalCheckResult | null {
  if (age === null || !Number.isFinite(age)) return null;
  const min = parseAgeToYears(trial.minAge);
  const max = parseAgeToYears(trial.maxAge);
  const range = ageRangeLabel(trial.minAge, trial.maxAge);
  const below = min !== null && age < min;
  const above = max !== null && age > max;
  return {
    label: "Age",
    result: below || above ? "might_not_match" : "might_match",
    detail:
      below || above
        ? `The published age range is ${range}. The age you entered is outside it.`
        : `The published age range is ${range}. The age you entered is inside it.`,
  };
}

export function checkSex(
  trial: Pick<TrialSummary, "sex">,
  sex: Exclude<TrialSex, "ALL"> | null,
): LocalCheckResult | null {
  if (!sex) return null;
  if (trial.sex === "ALL") {
    return { label: "Sex", result: "might_match", detail: "The study is open to all sexes." };
  }
  const matches = trial.sex === sex;
  return {
    label: "Sex",
    result: matches ? "might_match" : "might_not_match",
    detail: `The study lists "${trial.sex === "FEMALE" ? "female" : "male"}" participants only.`,
  };
}
