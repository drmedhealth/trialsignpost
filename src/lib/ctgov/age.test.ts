import { describe, expect, it } from "vitest";

import { ageRangeLabel, checkAge, checkSex, parseAgeToYears } from "./age";

describe("parseAgeToYears", () => {
  it.each([
    ["18 Years", 18],
    ["6 Months", 0.5],
    ["1 Year", 1],
    ["", null],
    ["N/A", null],
  ])("%s -> %s", (input, expected) => {
    const value = parseAgeToYears(input);
    if (expected === null) expect(value).toBeNull();
    else expect(value).toBeCloseTo(expected, 3);
  });
});

describe("ageRangeLabel", () => {
  it("formats ranges", () => {
    expect(ageRangeLabel("18 Years", "75 Years")).toBe("18 to 75 years");
    expect(ageRangeLabel("18 Years", "")).toBe("18 years and older");
    expect(ageRangeLabel("", "17 Years")).toBe("Up to 17 years");
    expect(ageRangeLabel("", "")).toBe("Any age");
  });
});

describe("local checks", () => {
  const trial = { minAge: "40 Years", maxAge: "80 Years", sex: "FEMALE" as const };

  it("flags ages outside the published range as 'might not match'", () => {
    expect(checkAge(trial, 30)?.result).toBe("might_not_match");
    expect(checkAge(trial, 50)?.result).toBe("might_match");
    expect(checkAge(trial, null)).toBeNull();
  });

  it("checks sex, treating ALL as open to everyone", () => {
    expect(checkSex(trial, "MALE")?.result).toBe("might_not_match");
    expect(checkSex({ sex: "ALL" }, "MALE")?.result).toBe("might_match");
  });

  it("never claims eligibility in its wording", () => {
    const texts = [checkAge(trial, 50)?.detail, checkSex(trial, "FEMALE")?.detail].join(" ");
    expect(texts).not.toMatch(/eligible|qualif/i);
  });
});
