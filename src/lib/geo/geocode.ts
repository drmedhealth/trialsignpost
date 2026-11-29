/**
 * Turns a typed city or ZIP code into coordinates with OpenStreetMap Nominatim.
 *
 * - Called once when a search is submitted (never per keystroke), as Nominatim's usage policy
 *   requires (max 1 request/second, no autocomplete).
 * - Only the typed place text is sent. The browser sends just this site's origin as the Referer
 *   (identifying the app, as the policy asks), never the page path or the condition searched.
 * - Results are cached in memory for the tab so repeated searches do not re-query.
 * - "Use my location" never calls this: browser coordinates are used directly after coarsening.
 */
import { z } from "zod";

import type { LatLon } from "./distance";

export const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

const ResultSchema = z.array(
  z.looseObject({ lat: z.string(), lon: z.string(), display_name: z.string() }),
);

export interface GeocodeResult {
  point: LatLon;
  label: string;
}

const cache = new Map<string, GeocodeResult | null>();

export function geocodeUrl(query: string): string {
  const params = new URLSearchParams({
    q: query.trim(),
    format: "jsonv2",
    limit: "1",
    addressdetails: "0",
  });
  // A bare 5-digit ZIP is far more likely American than anything else.
  if (/^\d{5}(?:-\d{4})?$/.test(query.trim())) params.set("countrycodes", "us");
  return `${NOMINATIM_URL}?${params.toString()}`;
}

/** Shortens "Chicago, Cook County, Illinois, United States" to "Chicago, Illinois, United States". */
export function shortPlaceLabel(displayName: string): string {
  const parts = displayName
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p && !/county$/i.test(p));
  return parts.length > 3 ? [parts[0], ...parts.slice(-2)].join(", ") : parts.join(", ");
}

export async function geocodePlace(
  query: string,
  { signal, fetchImpl }: { signal?: AbortSignal; fetchImpl?: typeof fetch } = {},
): Promise<GeocodeResult | null> {
  const key = query.trim().toLowerCase();
  if (!key) return null;
  if (cache.has(key)) return cache.get(key) ?? null;
  const doFetch = fetchImpl ?? globalThis.fetch.bind(globalThis);
  const response = await doFetch(geocodeUrl(query), {
    credentials: "omit",
    referrerPolicy: "origin",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error("The place search service is unavailable. Try again later.");
  const parsed = ResultSchema.safeParse(await response.json());
  const first = parsed.success ? parsed.data[0] : undefined;
  const result: GeocodeResult | null = first
    ? {
        point: { lat: Number(first.lat), lon: Number(first.lon) },
        label: shortPlaceLabel(first.display_name),
      }
    : null;
  cache.set(key, result);
  return result;
}
