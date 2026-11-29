/**
 * Browser client for the ClinicalTrials.gov API v2.
 *
 * - Requests are "simple" CORS GETs (no custom headers): the API answers simple requests with
 *   `Access-Control-Allow-Origin: *`, but rejects OPTIONS preflights with 403, so adding a header
 *   such as `Content-Type` or `Authorization` would break every call.
 * - `credentials: "omit"` stops the NCBI session cookie the API sets from being stored or sent.
 * - The API allows roughly 50 requests per minute per IP. Responses are cached in memory for the
 *   tab's lifetime and autocomplete is debounced by the caller, which keeps normal use far below it.
 */
import { z } from "zod";

import type { LatLon } from "@/lib/geo/distance";
import type { SearchState } from "@/lib/search/state";

import { recruitingCountUrl, searchUrl, statsSizeUrl, studyUrl, suggestUrl } from "./params";
import { parseSearchResponse, parseStudyResponse } from "./parse";
import { StatsSizeSchema, SuggestResponseSchema } from "./schema";
import type { SearchPage, TrialDetail } from "./types";

export type CtgovErrorKind = "not_found" | "rate_limit" | "server" | "network" | "bad_request";

export class CtgovError extends Error {
  readonly kind: CtgovErrorKind;
  readonly status: number | null;

  constructor(kind: CtgovErrorKind, message: string, status: number | null = null) {
    super(message);
    this.name = "CtgovError";
    this.kind = kind;
    this.status = status;
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const CACHE_LIMIT = 80;
const cache = new Map<string, unknown>();

function remember(url: string, value: unknown) {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(url, value);
}

export function clearCtgovCache(): void {
  cache.clear();
}

function errorForStatus(status: number, body: string): CtgovError {
  if (status === 404) return new CtgovError("not_found", "That study was not found.", status);
  if (status === 429) {
    return new CtgovError(
      "rate_limit",
      "ClinicalTrials.gov is receiving too many requests. Please wait a minute and try again.",
      status,
    );
  }
  if (status >= 500) {
    return new CtgovError(
      "server",
      "ClinicalTrials.gov is having trouble right now. Please try again shortly.",
      status,
    );
  }
  const detail = body.trim().slice(0, 200);
  return new CtgovError("bad_request", detail || `Request failed (${status}).`, status);
}

export async function getJson(
  url: string,
  { signal, fetchImpl }: { signal?: AbortSignal; fetchImpl?: FetchLike } = {},
): Promise<unknown> {
  if (cache.has(url)) return cache.get(url);
  const doFetch = fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  let response: Response;
  try {
    response = await doFetch(url, {
      method: "GET",
      credentials: "omit",
      referrerPolicy: "strict-origin-when-cross-origin",
      cache: "default",
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new CtgovError(
      "network",
      "Couldn't reach ClinicalTrials.gov. Check your connection and try again.",
    );
  }
  if (!response.ok) {
    throw errorForStatus(response.status, await response.text().catch(() => ""));
  }
  const json: unknown = await response.json();
  remember(url, json);
  return json;
}

export interface SearchRequest {
  state: SearchState;
  origin: LatLon | null;
  pageToken?: string | null;
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
}

export async function searchTrials({
  state,
  origin,
  pageToken,
  signal,
  fetchImpl,
}: SearchRequest): Promise<SearchPage> {
  const json = await getJson(searchUrl(state, { origin, pageToken }), { signal, fetchImpl });
  return parseSearchResponse(json);
}

export async function getTrial(
  nctId: string,
  options: { signal?: AbortSignal; fetchImpl?: FetchLike } = {},
): Promise<TrialDetail> {
  return parseStudyResponse(await getJson(studyUrl(nctId), options));
}

export async function suggestConditions(
  input: string,
  options: { signal?: AbortSignal; fetchImpl?: FetchLike } = {},
): Promise<string[]> {
  if (input.trim().length < 2) return [];
  const parsed = SuggestResponseSchema.safeParse(await getJson(suggestUrl(input), options));
  return parsed.success ? parsed.data.slice(0, 8) : [];
}

const CountSchema = z.looseObject({ totalCount: z.number() });

export interface RegistryStats {
  totalStudies: number;
  recruiting: number;
}

export async function getRegistryStats(
  options: { signal?: AbortSignal; fetchImpl?: FetchLike } = {},
): Promise<RegistryStats> {
  const [size, recruiting] = await Promise.all([
    getJson(statsSizeUrl(), options),
    getJson(recruitingCountUrl(), options),
  ]);
  return {
    totalStudies: StatsSizeSchema.parse(size).totalStudies,
    recruiting: CountSchema.parse(recruiting).totalCount,
  };
}
