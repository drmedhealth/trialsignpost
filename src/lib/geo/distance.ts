/** Great-circle distance helpers (haversine). Pure, unit-tested, no network. */

export interface LatLon {
  lat: number;
  lon: number;
}

export type DistanceUnit = "mi" | "km";

const EARTH_RADIUS_KM = 6371.0088;
const KM_PER_MILE = 1.609344;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Distance between two points along the earth's surface, in the requested unit. */
export function haversineDistance(a: LatLon, b: LatLon, unit: DistanceUnit = "mi"): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  return unit === "km" ? km : km / KM_PER_MILE;
}

export function isValidLatLon(point: LatLon): boolean {
  return (
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lon) &&
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lon) <= 180
  );
}

/**
 * Rounds coordinates to 2 decimals (about 1 km). The precise position from "use my location" is
 * never needed: coarsening it before it leaves the device limits what ClinicalTrials.gov sees.
 */
export function coarsen(point: LatLon, decimals = 2): LatLon {
  const factor = 10 ** decimals;
  return {
    lat: Math.round(point.lat * factor) / factor,
    lon: Math.round(point.lon * factor) / factor,
  };
}

/** Returns the item closest to `origin`, with its distance, or null if none have coordinates. */
export function nearest<T>(
  origin: LatLon,
  items: readonly T[],
  pointOf: (item: T) => LatLon | undefined,
  unit: DistanceUnit = "mi",
): { item: T; distance: number } | null {
  let best: { item: T; distance: number } | null = null;
  for (const item of items) {
    const point = pointOf(item);
    if (!point || !isValidLatLon(point)) continue;
    const distance = haversineDistance(origin, point, unit);
    if (!best || distance < best.distance) best = { item, distance };
  }
  return best;
}

/** "0.4 mi", "12 mi", "1,240 mi". */
export function formatDistance(distance: number, unit: DistanceUnit = "mi"): string {
  if (!Number.isFinite(distance)) return "";
  if (distance < 1) return `${distance.toFixed(1)} ${unit}`;
  return `${Math.round(distance).toLocaleString("en-US")} ${unit}`;
}
