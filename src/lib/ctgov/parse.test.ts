import { describe, expect, it } from "vitest";

import searchFixture from "./fixtures/search-diabetes-chicago.json";
import studyFixture from "./fixtures/study-NCT05390892.json";
import observationalLike from "./fixtures/study-NCT07527650.json";
import {
  CtgovParseError,
  isNctId,
  officialRecordUrl,
  parseSearchResponse,
  parseStudyResponse,
  toTrialSummary,
} from "./parse";

describe("parseSearchResponse (recorded fixture)", () => {
  const page = parseSearchResponse(searchFixture);

  it("reads totals, token and every study", () => {
    expect(page.totalCount).toBe(41);
    expect(page.nextPageToken).toBeTruthy();
    expect(page.trials).toHaveLength(6);
  });

  it("normalises a study for result cards", () => {
    const trial = page.trials.find((t) => t.nctId === "NCT05390892");
    expect(trial).toBeDefined();
    expect(trial?.status).toBe("RECRUITING");
    expect(trial?.phases).toEqual(["PHASE4"]);
    expect(trial?.studyType).toBe("INTERVENTIONAL");
    expect(trial?.minAge).toBe("40 Years");
    expect(trial?.sex).toBe("ALL");
    expect(trial?.locations.length).toBeGreaterThan(0);
    expect(trial?.locations.every((l) => l.point === null || typeof l.point.lat === "number")).toBe(
      true,
    );
  });

  it("rejects a response without a studies array", () => {
    expect(() => parseSearchResponse({ totalCount: 3 })).toThrow(CtgovParseError);
  });
});

describe("parseStudyResponse", () => {
  it("reads the full record", () => {
    const trial = parseStudyResponse(studyFixture);
    expect(trial.title).toMatch(/PREvention of CardIovascular/);
    expect(trial.eligibilityText).toMatch(/Inclusion Criteria/);
    expect(trial.interventions.length).toBeGreaterThan(0);
    expect(trial.primaryOutcomes.length).toBeGreaterThan(0);
    expect(trial.centralContacts[0]?.email).toBe("studyteam@example.org");
  });

  it("tolerates missing modules and unknown enums", () => {
    const trial = toTrialSummary({
      protocolSection: {
        identificationModule: { nctId: "NCT00000001", officialTitle: "Only an official title" },
        statusModule: { overallStatus: "SOMETHING_NEW" },
        designModule: { phases: ["PHASE2", "PHASE9"] },
      },
    });
    expect(trial.title).toBe("Only an official title");
    expect(trial.status).toBe("UNKNOWN");
    expect(trial.phases).toEqual(["PHASE2"]);
    expect(trial.studyType).toBeNull();
    expect(trial.locations).toEqual([]);
  });

  it("parses a second recorded study", () => {
    expect(parseStudyResponse(observationalLike).nctId).toBe("NCT07527650");
  });

  it("throws on a malformed record", () => {
    expect(() => parseStudyResponse({ protocolSection: {} })).toThrow(CtgovParseError);
  });
});

describe("NCT ids", () => {
  it("validates the format", () => {
    expect(isNctId("NCT05390892")).toBe(true);
    expect(isNctId("nct05390892")).toBe(false);
    expect(isNctId("NCT0539089")).toBe(false);
    expect(isNctId(null)).toBe(false);
  });

  it("links to the official record", () => {
    expect(officialRecordUrl("NCT05390892")).toBe("https://clinicaltrials.gov/study/NCT05390892");
  });
});
