import { describe, expect, it } from "vitest";

import { DEFAULT_SEARCH, type SearchState } from "@/lib/search/state";

import {
  DISTANCE_PAGE_SIZE,
  PAGE_SIZE,
  buildAdvancedFilter,
  buildSearchParams,
  geoFilter,
  recruitingCountUrl,
  searchUrl,
  studyUrl,
  suggestUrl,
} from "./params";

const state = (patch: Partial<SearchState> = {}): SearchState => ({ ...DEFAULT_SEARCH, ...patch });

describe("buildSearchParams", () => {
  it("maps the condition, statuses, fields and paging", () => {
    const p = buildSearchParams(state({ cond: " asthma " }), { origin: null });
    expect(p.get("query.cond")).toBe("asthma");
    expect(p.get("filter.overallStatus")).toBe("RECRUITING,NOT_YET_RECRUITING");
    expect(p.get("pageSize")).toBe(String(PAGE_SIZE));
    expect(p.get("countTotal")).toBe("true");
    expect(p.get("fields")).toContain("LocationGeoPoint");
    expect(p.has("filter.geo")).toBe(false);
    expect(p.has("sort")).toBe(false);
    expect(p.has("query.term")).toBe(false);
  });

  it("omits the status filter when every status is allowed", () => {
    expect(
      buildSearchParams(state({ statuses: [] }), { origin: null }).has("filter.overallStatus"),
    ).toBe(false);
  });

  it("adds a coarsened geo filter in miles", () => {
    const p = buildSearchParams(state({ radius: 25 }), {
      origin: { lat: 41.878113, lon: -87.629799 },
    });
    expect(p.get("filter.geo")).toBe("distance(41.88,-87.63,25mi)");
  });

  it("uses a bigger page for distance sorting only when there is an origin", () => {
    const origin = { lat: 40, lon: -74 };
    expect(buildSearchParams(state({ sort: "distance" }), { origin }).get("pageSize")).toBe(
      String(DISTANCE_PAGE_SIZE),
    );
    expect(buildSearchParams(state({ sort: "distance" }), { origin: null }).get("pageSize")).toBe(
      String(PAGE_SIZE),
    );
  });

  it("sorts by last update on the server", () => {
    expect(buildSearchParams(state({ sort: "updated" }), { origin: null }).get("sort")).toBe(
      "LastUpdatePostDate:desc",
    );
  });

  it("passes the page token through", () => {
    expect(buildSearchParams(state(), { origin: null, pageToken: "abc" }).get("pageToken")).toBe(
      "abc",
    );
  });
});

describe("buildAdvancedFilter", () => {
  it("is null without filters", () => {
    expect(buildAdvancedFilter(state())).toBeNull();
  });

  it("ANDs Essie AREA clauses and keeps ALL-sex studies", () => {
    expect(
      buildAdvancedFilter(
        state({
          phases: ["PHASE2", "PHASE3"],
          studyType: "INTERVENTIONAL",
          sex: "FEMALE",
          ageGroup: "OLDER_ADULT",
        }),
      ),
    ).toBe(
      "AREA[Phase](PHASE2 OR PHASE3) AND AREA[StudyType]INTERVENTIONAL AND AREA[Sex](FEMALE OR ALL) AND AREA[StdAge]OLDER_ADULT",
    );
  });
});

describe("URLs", () => {
  it("builds the documented endpoints", () => {
    expect(studyUrl("NCT05390892")).toBe(
      "https://clinicaltrials.gov/api/v2/studies/NCT05390892?format=json",
    );
    expect(searchUrl(state({ cond: "copd" }), { origin: null })).toMatch(
      /^https:\/\/clinicaltrials\.gov\/api\/v2\/studies\?format=json&query\.cond=copd/,
    );
    expect(suggestUrl(" diab ")).toBe(
      "https://clinicaltrials.gov/api/int/suggest?input=diab&dictionary=Condition",
    );
    expect(recruitingCountUrl()).toContain("pageSize=1");
  });

  it("formats geo filters", () => {
    expect(geoFilter({ lat: 1.234567, lon: 2.345678 }, 100)).toBe("distance(1.23,2.35,100mi)");
  });
});
