/**
 * Builds ClinicalTrials.gov API v2 query strings from the app's search state.
 *
 * Verified against the live API (v2.0.5, Nov 2026):
 * - `query.cond`, `query.term` are full-text Essie queries (single value each).
 * - `filter.overallStatus` takes a comma-separated list of status enums.
 * - `filter.geo=distance(lat,lon,50mi)` keeps studies with at least one site in range.
 * - `filter.advanced` takes Essie AREA[] expressions; we AND the phase/type/sex/age filters.
 * - `sort` accepts `@relevance` or `Field:asc|desc`. There is no server-side distance sort, so
 *   "nearest first" is computed on the device from each site's `geoPoint`.
 * - `pageSize` max is 1000; `pageToken` continues; `countTotal=true` adds `totalCount`.
 * - `fields` limits the payload (search) to the pieces listed in `SEARCH_FIELDS`.
 */
import type { LatLon } from "@/lib/geo/distance";
import { coarsen } from "@/lib/geo/distance";
import type { SearchState } from "@/lib/search/state";

export const CTGOV_API = "https://clinicaltrials.gov/api/v2";

/** Fields needed for result cards, the map and distance sort (keeps responses small). */
export const SEARCH_FIELDS = [
  "NCTId",
  "BriefTitle",
  "OfficialTitle",
  "Acronym",
  "OverallStatus",
  "Phase",
  "StudyType",
  "Condition",
  "InterventionName",
  "InterventionType",
  "LeadSponsorName",
  "BriefSummary",
  "MinimumAge",
  "MaximumAge",
  "Sex",
  "HealthyVolunteers",
  "EnrollmentCount",
  "StartDate",
  "LastUpdatePostDate",
  "LocationFacility",
  "LocationCity",
  "LocationState",
  "LocationZip",
  "LocationCountry",
  "LocationStatus",
  "LocationGeoPoint",
] as const;

export const PAGE_SIZE = 20;
/** Larger page when sorting by distance on the device, so "nearest" is meaningful. */
export const DISTANCE_PAGE_SIZE = 60;

/** One Essie AREA[] clause. Only API enum values are passed in, so no escaping is needed. */
function area(field: string, values: readonly string[]): string {
  return values.length === 1
    ? `AREA[${field}]${values[0]}`
    : `AREA[${field}](${values.join(" OR ")})`;
}

export function buildAdvancedFilter(state: SearchState): string | null {
  const parts: string[] = [];
  if (state.phases.length > 0) parts.push(area("Phase", state.phases));
  if (state.studyType) parts.push(area("StudyType", [state.studyType]));
  // A study open to "ALL" sexes is open to either sex the person picks.
  if (state.sex) parts.push(area("Sex", [state.sex, "ALL"]));
  if (state.ageGroup) parts.push(area("StdAge", [state.ageGroup]));
  return parts.length > 0 ? parts.join(" AND ") : null;
}

export function geoFilter(origin: LatLon, radiusMiles: number): string {
  const { lat, lon } = coarsen(origin);
  return `distance(${lat},${lon},${radiusMiles}mi)`;
}

export interface BuildSearchOptions {
  origin: LatLon | null;
  pageToken?: string | null;
  pageSize?: number;
}

export function buildSearchParams(
  state: SearchState,
  options: BuildSearchOptions,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("format", "json");
  if (state.cond.trim()) params.set("query.cond", state.cond.trim());
  if (state.term.trim()) params.set("query.term", state.term.trim());
  if (state.statuses.length > 0) params.set("filter.overallStatus", state.statuses.join(","));
  if (options.origin) params.set("filter.geo", geoFilter(options.origin, state.radius));
  const advanced = buildAdvancedFilter(state);
  if (advanced) params.set("filter.advanced", advanced);
  if (state.sort === "updated") params.set("sort", "LastUpdatePostDate:desc");
  params.set("fields", SEARCH_FIELDS.join(","));
  const distanceSort = state.sort === "distance" && options.origin !== null;
  params.set(
    "pageSize",
    String(options.pageSize ?? (distanceSort ? DISTANCE_PAGE_SIZE : PAGE_SIZE)),
  );
  params.set("countTotal", "true");
  if (options.pageToken) params.set("pageToken", options.pageToken);
  return params;
}

export function searchUrl(state: SearchState, options: BuildSearchOptions): string {
  return `${CTGOV_API}/studies?${buildSearchParams(state, options).toString()}`;
}

export function studyUrl(nctId: string): string {
  return `${CTGOV_API}/studies/${encodeURIComponent(nctId)}?format=json`;
}

/**
 * Condition autocomplete. `/api/int/suggest` is the endpoint the ClinicalTrials.gov website itself
 * uses; it is not part of the documented v2 API, so the UI falls back to a bundled list if it fails.
 */
export function suggestUrl(input: string): string {
  const params = new URLSearchParams({ input: input.trim(), dictionary: "Condition" });
  return `https://clinicaltrials.gov/api/int/suggest?${params.toString()}`;
}

/** Recruiting count for the home page stats (pageSize=0 means "default 10", so ask for 1). */
export function recruitingCountUrl(): string {
  const params = new URLSearchParams({
    "filter.overallStatus": "RECRUITING",
    countTotal: "true",
    pageSize: "1",
    fields: "NCTId",
  });
  return `${CTGOV_API}/studies?${params.toString()}`;
}

export function statsSizeUrl(): string {
  return `${CTGOV_API}/stats/size`;
}
