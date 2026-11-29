/**
 * Network mocks for smoke tests and screenshots. Every external host the app can contact is
 * intercepted, so tests never touch the live ClinicalTrials.gov API, Nominatim, the tile server
 * or an AI provider. Fixtures are real API responses recorded in Nov 2026 (contact details and
 * investigator names replaced with placeholders).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Page, Route } from "@playwright/test";

// Playwright runs from the repository root.
const fixtures = join(process.cwd(), "src", "lib", "ctgov", "fixtures");
const read = (name: string) => readFileSync(join(fixtures, name), "utf8");

export const SEARCH_FIXTURE = read("search-diabetes-chicago.json");
export const STUDY_IDS = ["NCT05390892", "NCT06964087", "NCT07527650"] as const;
export const FIRST_RESULT_ID = "NCT07797335";

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: "application/json",
    headers: { "access-control-allow-origin": "*" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const EXPLAIN = {
  overview:
    "This study compares two kinds of diabetes medicine to see which one better protects the heart and kidneys in adults with type 2 diabetes. One group takes an SGLT2 inhibitor and the other takes a GLP-1 receptor agonist.",
  keyPoints: [
    "Phase 4 study: both kinds of medicine are already approved, and researchers want to compare them.",
    "People are put into one of the two groups by chance (randomised).",
    "Everyone knows which medicine they get (open label). There is no placebo.",
    "The study plans to include about 6,000 people.",
  ],
  whatHappens: [
    "Take the medicine your group is given, as part of your usual care.",
    "The study team follows your health over time, including heart and kidney problems.",
    "Some follow-up may happen through your health records.",
  ],
  whoMayJoin: [
    "Adults with type 2 diabetes.",
    "An HbA1c blood test result of 6% or higher in the last 12 months.",
    "Heart or blood vessel disease, such as a past heart attack or stroke, or a high risk of it.",
  ],
  whoMayNotJoin: [
    "People with type 1 diabetes.",
    "People already taking an SGLT2 inhibitor or a GLP-1 receptor agonist.",
    "People with very low kidney function or on dialysis.",
  ],
  terms: [
    {
      term: "SGLT2 inhibitor",
      meaning: "A diabetes medicine that helps the kidneys remove sugar through urine.",
    },
    {
      term: "GLP-1 receptor agonist",
      meaning: "A diabetes medicine that helps the body release insulin and can lower appetite.",
    },
    {
      term: "HbA1c",
      meaning: "A blood test that shows your average blood sugar over about 3 months.",
    },
  ],
};

const QUESTIONS = {
  groups: [
    {
      topic: "Costs",
      questions: ["Will I have to pay for anything?", "Does the study pay for travel or parking?"],
    },
    { topic: "Time", questions: ["How many visits are there, and how long is each one?"] },
    {
      topic: "Which medicine",
      questions: [
        "How is it decided which medicine I get?",
        "Can I switch if I have side effects?",
      ],
    },
    {
      topic: "After the study",
      questions: ["Can I keep taking the medicine when the study ends?"],
    },
  ],
};

const PRESCREEN_QUESTIONS = {
  questions: [
    {
      id: "q1",
      question: "Do you have type 2 diabetes?",
      answerType: "yes_no",
      options: [],
      criteria: ["I1"],
    },
    {
      id: "q2",
      question: "Have you had a heart attack or stroke?",
      answerType: "yes_no",
      options: [],
      criteria: ["I3"],
    },
  ],
};

const PRESCREEN_RESULT = {
  items: [
    {
      criterionId: "I1",
      assessment: "might_match",
      explanation: "The answer says type 2 diabetes, which this criterion asks for.",
    },
    {
      criterionId: "I3",
      assessment: "unclear",
      explanation: "The answer was not sure, so this cannot be judged.",
    },
  ],
  summary:
    "One criterion might match and one is unclear. This is only a rough guide and may contain mistakes.",
};

const AI_BY_SCHEMA: Record<string, unknown> = {
  plain_language_explanation: EXPLAIN,
  questions_for_study_team: QUESTIONS,
  prescreen_questions: PRESCREEN_QUESTIONS,
  prescreen_assessment: PRESCREEN_RESULT,
};

export interface MockOptions {
  /** Let real map tiles load (for screenshots). Tests always stub the map style. */
  realTiles?: boolean;
}

export async function installMocks(page: Page, options: MockOptions = {}): Promise<void> {
  await page.route("https://clinicaltrials.gov/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/int/suggest") {
      return json(route, read("suggest-diab.json"));
    }
    if (url.pathname === "/api/v2/stats/size") return json(route, { totalStudies: 613799 });
    const study = /^\/api\/v2\/studies\/(NCT\d{8})$/.exec(url.pathname);
    if (study?.[1]) {
      const id = study[1];
      if ((STUDY_IDS as readonly string[]).includes(id))
        return json(route, read(`study-${id}.json`));
      return route.fulfill({
        status: 404,
        body: `NCT number ${id} not found`,
        headers: { "access-control-allow-origin": "*" },
      });
    }
    if (url.pathname === "/api/v2/studies") {
      if (url.searchParams.get("pageSize") === "1") {
        return json(route, { totalCount: 65480, studies: [] });
      }
      return json(route, SEARCH_FIXTURE);
    }
    return route.fulfill({ status: 404, body: "not mocked" });
  });

  await page.route("https://nominatim.openstreetmap.org/**", (route) =>
    json(route, [
      {
        lat: "41.8755616",
        lon: "-87.6244212",
        display_name: "Chicago, Cook County, Illinois, United States",
      },
    ]),
  );

  if (!options.realTiles) {
    await page.route("https://tiles.openfreemap.org/**", (route) =>
      json(route, {
        version: 8,
        sources: {},
        layers: [{ id: "bg", type: "background", paint: { "background-color": "#e8edff" } }],
      }),
    );
  }

  await page.route("https://api.openai.com/**", async (route) => {
    const request = route.request();
    if (request.method() === "GET") return json(route, { id: "gpt-5.5", object: "model" });
    const body = JSON.parse(request.postData() ?? "{}") as {
      response_format?: { json_schema?: { name?: string } };
    };
    const name = body.response_format?.json_schema?.name ?? "";
    const content = AI_BY_SCHEMA[name];
    if (!content) return json(route, { error: { message: "unknown schema" } }, 400);
    return json(route, {
      choices: [{ finish_reason: "stop", message: { content: JSON.stringify(content) } }],
    });
  });
}

/** Saves a fake OpenAI key through the real Settings UI (encrypted like a real one). */
export async function addFakeOpenAiKey(page: Page): Promise<void> {
  await page.goto("/settings");
  await page.getByRole("radio", { name: /OpenAI/ }).check();
  await page.getByLabel("OpenAI API key").fill("sk-test-not-a-real-key");
  await page.getByRole("button", { name: "Save key" }).click();
  await page.getByText("Key saved").first().waitFor();
}
