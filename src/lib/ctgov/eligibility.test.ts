import { describe, expect, it } from "vitest";

import study1 from "./fixtures/study-NCT05390892.json";
import study2 from "./fixtures/study-NCT06964087.json";
import study3 from "./fixtures/study-NCT07527650.json";
import { flattenCriteria, splitEligibility, unescapeRegistryText } from "./eligibility";

describe("unescapeRegistryText", () => {
  it("removes Markdown escapes and entities", () => {
    expect(unescapeRegistryText("1\\. score \\>400 &amp; \\<5%")).toBe("1. score >400 & <5%");
  });
});

describe("splitEligibility", () => {
  it("splits bulleted inclusion and exclusion lists with sub-items", () => {
    const sections = splitEligibility(
      "Inclusion Criteria:\n\n* Adults\n* Diagnosis of asthma:\n\n  * moderate\n  * severe\n\nExclusion Criteria:\n\n* Pregnancy\n* Smoking within\n  the last year",
    );
    expect(sections.map((s) => s.kind)).toEqual(["inclusion", "exclusion"]);
    expect(sections[0]?.items.map((i) => [i.id, i.text, i.depth])).toEqual([
      ["I1", "Adults", 0],
      ["I2", "Diagnosis of asthma:", 0],
      ["I3", "moderate", 1],
      ["I4", "severe", 1],
    ]);
    expect(sections[1]?.items.map((i) => i.text)).toEqual([
      "Pregnancy",
      "Smoking within the last year",
    ]);
  });

  it("handles 'Key ... Criteria' headings without colons and numbered lists", () => {
    const sections = splitEligibility(
      "Key Inclusion Criteria\n\n1. Aged 18 to 75\n2. HbA1c \\>7%\n\nKey Exclusion Criteria\n\n1. Type 1 diabetes",
    );
    expect(sections[0]?.heading).toBe("Key Inclusion Criteria");
    expect(sections[0]?.items.map((i) => i.text)).toEqual(["Aged 18 to 75", "HbA1c >7%"]);
    expect(sections[1]?.items[0]?.id).toBe("E1");
  });

  it("strips numbers after bullets ('* 1. Able to consent')", () => {
    const [section] = splitEligibility("Inclusion Criteria:\n\n* 1\\. Able to consent");
    expect(section?.items[0]?.text).toBe("Able to consent");
  });

  it("keeps free text without headings as 'other'", () => {
    const sections = splitEligibility("Healthy adults who can walk unaided.");
    expect(sections).toHaveLength(1);
    expect(sections[0]?.kind).toBe("other");
  });

  it("returns nothing for empty text", () => {
    expect(splitEligibility("")).toEqual([]);
  });

  it.each([
    ["NCT05390892", study1],
    ["NCT06964087", study2],
    ["NCT07527650", study3],
  ])("parses recorded study %s without dropping text", (_id, study) => {
    const raw = study.protocolSection.eligibilityModule.eligibilityCriteria;
    const sections = splitEligibility(raw);
    expect(sections.some((s) => s.kind === "inclusion")).toBe(true);
    expect(sections.some((s) => s.kind === "exclusion")).toBe(true);
    const all = flattenCriteria(sections);
    // Every criterion id is unique and every word of the original survives.
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    const joined = all.map((c) => c.text).join(" ");
    const sample = unescapeRegistryText(raw)
      .split(/\s+/)
      .filter((w) => /^[a-z]{6,}$/i.test(w) && !/^(inclusion|exclusion|criteria)$/i.test(w))
      .slice(0, 40);
    for (const word of sample) expect(joined).toContain(word);
  });
});
