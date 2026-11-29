import { describe, expect, it } from "vitest";

import { localSuggestions, mergeSuggestions } from "./conditions";
import {
  DEFAULT_SEARCH,
  activeFilterCount,
  searchHref,
  searchStateFromParams,
  searchStateToParams,
} from "./state";

describe("search URL state", () => {
  it("round-trips through the URL", () => {
    const state = {
      ...DEFAULT_SEARCH,
      cond: "breast cancer",
      phases: ["PHASE2" as const, "PHASE3" as const],
      studyType: "INTERVENTIONAL" as const,
      sex: "FEMALE" as const,
      ageGroup: "ADULT" as const,
      radius: 100,
      sort: "updated" as const,
      statuses: [],
    };
    expect(searchStateFromParams(searchStateToParams(state))).toEqual(state);
  });

  it("omits defaults for short links", () => {
    expect(searchHref({ cond: "asthma" })).toBe("/search?cond=asthma");
    expect(searchHref({})).toBe("/search");
  });

  it("never carries location or exact age", () => {
    const query = searchStateToParams({ ...DEFAULT_SEARCH, cond: "x" }).toString();
    expect(query).not.toMatch(/lat|lon|loc|place|zip|age=\d/);
  });

  it("drops invalid values instead of failing", () => {
    const state = searchStateFromParams(
      new URLSearchParams(
        "phase=PHASE9,phase2&type=NOPE&sex=other&radius=7&sort=random&status=RECRUITING,BOGUS",
      ),
    );
    expect(state.phases).toEqual(["PHASE2"]);
    expect(state.studyType).toBeNull();
    expect(state.sex).toBeNull();
    expect(state.radius).toBe(DEFAULT_SEARCH.radius);
    expect(state.sort).toBe("relevance");
    expect(state.statuses).toEqual(["RECRUITING"]);
  });

  it("cleans and caps free text", () => {
    const state = searchStateFromParams(
      new URLSearchParams({ cond: `  a\u0000b   c ${"x".repeat(300)}` }),
    );
    expect(state.cond.startsWith("a b c")).toBe(true);
    expect(state.cond.length).toBeLessThanOrEqual(200);
  });

  it("counts active filters", () => {
    expect(activeFilterCount(DEFAULT_SEARCH)).toBe(0);
    expect(activeFilterCount({ ...DEFAULT_SEARCH, sex: "MALE", phases: ["PHASE1"] })).toBe(2);
  });
});

describe("condition suggestions", () => {
  it("ranks prefix matches first", () => {
    expect(localSuggestions("diab")[0]).toBe("Diabetes Mellitus, Type 1");
    expect(localSuggestions("a")).toEqual([]);
  });

  it("merges live and local without duplicates", () => {
    expect(
      mergeSuggestions(["Asthma", "Asthma in Children"], ["asthma", "Status Asthmaticus"]),
    ).toEqual(["Asthma", "Asthma in Children", "Status Asthmaticus"]);
  });
});
