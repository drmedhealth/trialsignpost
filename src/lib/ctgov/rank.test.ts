import { describe, expect, it } from "vitest";

import searchFixture from "./fixtures/search-diabetes-chicago.json";
import { parseSearchResponse } from "./parse";
import { nearestSite, placeLabel, rankTrials } from "./rank";
import type { TrialLocation } from "./types";

const CHICAGO = { lat: 41.8781, lon: -87.6298 };

const site = (patch: Partial<TrialLocation>): TrialLocation => ({
  facility: "",
  city: "",
  state: "",
  zip: "",
  country: "United States",
  status: null,
  point: null,
  contacts: [],
  ...patch,
});

describe("nearestSite", () => {
  it("prefers an open site over a closer closed one", () => {
    const closed = site({ city: "Near", status: "COMPLETED", point: { lat: 41.88, lon: -87.63 } });
    const open = site({ city: "Far", status: "RECRUITING", point: { lat: 42.0, lon: -87.9 } });
    expect(nearestSite([closed, open], CHICAGO)?.site.city).toBe("Far");
  });

  it("falls back to closed sites and ignores sites without coordinates", () => {
    const closed = site({ city: "Closed", status: "COMPLETED", point: { lat: 41.9, lon: -87.6 } });
    expect(nearestSite([site({ city: "Nowhere" }), closed], CHICAGO)?.site.city).toBe("Closed");
    expect(nearestSite([site({})], CHICAGO)).toBeNull();
  });
});

describe("rankTrials", () => {
  const { trials } = parseSearchResponse(searchFixture);

  it("keeps API order for relevance and annotates distance", () => {
    const ranked = rankTrials(trials, CHICAGO, "relevance");
    expect(ranked.map((r) => r.trial.nctId)).toEqual(trials.map((t) => t.nctId));
    expect(ranked.every((r) => r.distance !== null)).toBe(true);
  });

  it("sorts nearest first", () => {
    const distances = rankTrials(trials, CHICAGO, "distance").map((r) => r.distance ?? Infinity);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  it("has no distances without an origin", () => {
    expect(rankTrials(trials, null, "distance").every((r) => r.distance === null)).toBe(true);
  });
});

describe("placeLabel", () => {
  it("omits the country for the United States", () => {
    expect(placeLabel({ city: "Chicago", state: "Illinois", country: "United States" })).toBe(
      "Chicago, Illinois",
    );
    expect(placeLabel({ city: "Toronto", state: "Ontario", country: "Canada" })).toBe(
      "Toronto, Ontario, Canada",
    );
  });
});
