import { nearest, type LatLon } from "@/lib/geo/distance";
import type { SearchSort } from "@/lib/search/state";

import type { RankedTrial, TrialLocation, TrialSummary } from "./types";

const OPEN_SITE = new Set(["RECRUITING", "NOT_YET_RECRUITING", "ENROLLING_BY_INVITATION"]);

/**
 * Nearest site to `origin`. Sites that are still enrolling win over closed ones, because a closed
 * site down the road is less useful than an open one a little further away.
 */
export function nearestSite(
  locations: readonly TrialLocation[],
  origin: LatLon,
): { site: TrialLocation; distance: number } | null {
  const open = locations.filter((l) => l.status === null || OPEN_SITE.has(l.status));
  const best =
    nearest(origin, open, (l) => l.point ?? undefined) ??
    nearest(origin, locations, (l) => l.point ?? undefined);
  return best ? { site: best.item, distance: best.distance } : null;
}

export function rankTrials(
  trials: readonly TrialSummary[],
  origin: LatLon | null,
  sort: SearchSort,
): RankedTrial[] {
  const ranked = trials.map((trial): RankedTrial => {
    const hit = origin ? nearestSite(trial.locations, origin) : null;
    return { trial, nearestSite: hit?.site ?? null, distance: hit?.distance ?? null };
  });
  if (sort === "distance" && origin) {
    // Stable sort: equal distances keep the API's relevance order.
    return ranked
      .map((r, index) => ({ r, index }))
      .sort((a, b) => {
        const da = a.r.distance ?? Number.POSITIVE_INFINITY;
        const db = b.r.distance ?? Number.POSITIVE_INFINITY;
        return da === db ? a.index - b.index : da - db;
      })
      .map(({ r }) => r);
  }
  return ranked;
}

/** "Chicago, Illinois" / "Toronto, Ontario, Canada" (country omitted for the United States). */
export function placeLabel(location: Pick<TrialLocation, "city" | "state" | "country">): string {
  const parts = [location.city, location.state];
  if (location.country && location.country !== "United States") parts.push(location.country);
  return parts.filter(Boolean).join(", ");
}
