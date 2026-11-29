/**
 * Search state and its URL form.
 *
 * Privacy rule: the URL carries only the condition, keywords and coarse filters (status, phase,
 * study type, sex, CT.gov age group, radius, sort). It never carries the person's location or an
 * exact age, so a shared or bookmarked link reveals nothing about where they are.
 */
import { z } from "zod";

import {
  AGE_GROUPS,
  OPEN_STATUSES,
  PHASES,
  STATUSES,
  STUDY_TYPES,
  type AgeGroup,
  type StudyType,
  type TrialPhase,
  type TrialStatus,
} from "@/lib/ctgov/labels";

export const RADIUS_OPTIONS = [10, 25, 50, 100, 250, 500] as const;
export const DEFAULT_RADIUS = 50;

export const SORTS = ["relevance", "distance", "updated"] as const;
export type SearchSort = (typeof SORTS)[number];

export const SORT_LABEL: Readonly<Record<SearchSort, string>> = {
  relevance: "Best match",
  distance: "Nearest first",
  updated: "Recently updated",
};

export interface SearchState {
  cond: string;
  term: string;
  statuses: TrialStatus[];
  phases: TrialPhase[];
  studyType: StudyType | null;
  sex: "FEMALE" | "MALE" | null;
  ageGroup: AgeGroup | null;
  radius: number;
  sort: SearchSort;
}

export const DEFAULT_SEARCH: SearchState = {
  cond: "",
  term: "",
  statuses: [...OPEN_STATUSES],
  phases: [],
  studyType: null,
  sex: null,
  ageGroup: null,
  radius: DEFAULT_RADIUS,
  sort: "relevance",
};

const MAX_TEXT = 200;

const csvOf = <T extends string>(allowed: readonly T[]) =>
  z
    .string()
    .transform((raw) => {
      const seen = new Set<T>();
      for (const part of raw.split(",")) {
        const value = part.trim().toUpperCase();
        if ((allowed as readonly string[]).includes(value)) seen.add(value as T);
      }
      return [...seen];
    })
    .catch([]);

const oneOf = <T extends string>(allowed: readonly T[]) =>
  z
    .string()
    .transform((raw): T | null => {
      const value = raw.trim().toUpperCase();
      return (allowed as readonly string[]).includes(value) ? (value as T) : null;
    })
    .catch(null);

const cleanText = (raw: string | null) =>
  (raw ?? "")
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT);

/** Parses URL search params into a complete, valid state. Bad or unknown values fall back. */
export function searchStateFromParams(params: URLSearchParams): SearchState {
  const statusRaw = params.get("status");
  const statuses =
    statusRaw === null
      ? [...DEFAULT_SEARCH.statuses]
      : statusRaw === "any"
        ? []
        : csvOf(STATUSES).parse(statusRaw);
  const radius = Number(params.get("radius"));
  const sortRaw = params.get("sort");
  return {
    cond: cleanText(params.get("cond")),
    term: cleanText(params.get("term")),
    statuses,
    phases: csvOf(PHASES).parse(params.get("phase") ?? ""),
    studyType: oneOf(STUDY_TYPES).parse(params.get("type") ?? ""),
    sex: oneOf(["FEMALE", "MALE"] as const).parse(params.get("sex") ?? ""),
    ageGroup: oneOf(AGE_GROUPS).parse(params.get("age") ?? ""),
    radius: (RADIUS_OPTIONS as readonly number[]).includes(radius) ? radius : DEFAULT_RADIUS,
    sort: (SORTS as readonly string[]).includes(sortRaw ?? "")
      ? (sortRaw as SearchSort)
      : "relevance",
  };
}

function sameSet<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((v) => b.includes(v));
}

/** Serialises state to URL params, omitting defaults so links stay short and readable. */
export function searchStateToParams(state: SearchState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.cond) params.set("cond", state.cond);
  if (state.term) params.set("term", state.term);
  if (!sameSet(state.statuses, DEFAULT_SEARCH.statuses)) {
    params.set("status", state.statuses.length === 0 ? "any" : state.statuses.join(","));
  }
  if (state.phases.length > 0) params.set("phase", state.phases.join(","));
  if (state.studyType) params.set("type", state.studyType);
  if (state.sex) params.set("sex", state.sex);
  if (state.ageGroup) params.set("age", state.ageGroup);
  if (state.radius !== DEFAULT_RADIUS) params.set("radius", String(state.radius));
  if (state.sort !== "relevance") params.set("sort", state.sort);
  return params;
}

export function searchHref(state: Partial<SearchState>): string {
  const query = searchStateToParams({ ...DEFAULT_SEARCH, ...state }).toString();
  return query ? `/search?${query}` : "/search";
}

/** Number of non-default filters, for the "Filters (3)" badge. */
export function activeFilterCount(state: SearchState): number {
  let count = 0;
  if (!sameSet(state.statuses, DEFAULT_SEARCH.statuses)) count++;
  if (state.phases.length > 0) count++;
  if (state.studyType) count++;
  if (state.sex) count++;
  if (state.ageGroup) count++;
  if (state.term) count++;
  return count;
}
