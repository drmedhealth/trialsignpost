import { expect, test } from "@playwright/test";

import { FIRST_RESULT_ID, addFakeOpenAiKey, installMocks } from "./mocks";

test.beforeEach(async ({ page }) => {
  await installMocks(page);
});

test("home page shows the search, credit and disclaimer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("clinical trials");
  await expect(page.getByRole("search", { name: "Find clinical trials" })).toBeVisible();
  await expect(page.getByText("Developed by")).toContainText("Dr. Nilesh Panchal");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByText("Only the study team decides eligibility.")).toBeVisible();
  await expect(footer.getByText(/not affiliated with or endorsed by NIH/)).toBeVisible();
});

test("condition autocomplete, search with a place, and results never put the place in the URL", async ({
  page,
}) => {
  await page.goto("/");
  const condition = page.getByRole("combobox", { name: "Condition or disease" });
  await condition.fill("diab");
  await expect(page.getByRole("option", { name: "Diabetes Mellitus Type 2" })).toBeVisible();
  await page.getByRole("option", { name: "Diabetes Mellitus Type 2" }).click();
  await page.getByLabel("City or ZIP code (optional)").fill("Chicago");
  await page.getByRole("button", { name: "Find trials" }).click();

  await expect(page).toHaveURL(/\/search\?cond=Diabetes/);
  expect(page.url()).not.toContain("Chicago");
  await expect(page.getByRole("status")).toContainText("41 trials found near Chicago");
  await expect(page.getByRole("list", { name: "Trial results" }).getByRole("listitem")).toHaveCount(
    6,
  );
  await expect(page.getByText(/mi · Chicago, Illinois/).first()).toBeVisible();
});

test("filters sync to the URL", async ({ page, isMobile }) => {
  await page.goto("/search?cond=asthma");
  if (isMobile) await page.getByRole("button", { name: /Filters/ }).click();
  await page.getByRole("button", { name: "Phase 3" }).click();
  await expect(page).toHaveURL(/phase=PHASE3/);
});

test("trial detail shows official text, eligibility and AI panel prompt", async ({ page }) => {
  await page.goto("/trial?id=NCT05390892");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "PREvention of CardIovascular",
  );
  await expect(page.getByRole("heading", { name: "Eligibility (official text)" })).toBeVisible();
  await expect(page.getByText("Type 2 diabetes based on clinical diagnosis")).toBeVisible();
  await expect(page.getByText("Add your own AI key to use this")).toBeVisible();
  await expect(page.getByRole("link", { name: /Official record/ })).toHaveAttribute(
    "href",
    "https://clinicaltrials.gov/study/NCT05390892",
  );
});

test("unknown study shows a not-found message", async ({ page }) => {
  await page.goto("/trial?id=NCT99999999");
  await expect(page.getByRole("heading", { name: "Study not found" })).toBeVisible();
});

test("BYOK: plain-language explanation with the official text alongside", async ({ page }) => {
  await addFakeOpenAiKey(page);
  await page.goto("/trial?id=NCT05390892");
  await page.getByRole("button", { name: "Explain in plain language" }).click();
  const article = page.getByRole("article", { name: "Plain-language explanation" });
  await expect(article).toContainText("SGLT2 inhibitor");
  await expect(article).toContainText("may contain mistakes");
  await expect(page.getByRole("heading", { name: "Summary (official text)" })).toBeVisible();
});

test("compare from results, then shareable compare and doctor pages", async ({
  page,
  isMobile,
}) => {
  await page.goto("/search?cond=diabetes");
  const results = page.getByRole("list", { name: "Trial results" });
  await expect(results.getByRole("listitem")).toHaveCount(6);
  // Each click turns that card's button into "Comparing", so nth(0) moves to the next card.
  await results.getByRole("button", { name: "Compare", exact: true }).nth(0).click();
  await results.getByRole("button", { name: "Compare", exact: true }).nth(0).click();
  await expect(results.getByRole("button", { name: "Comparing" })).toHaveCount(2);

  // Client-side navigation keeps the in-memory shortlist.
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "Compare", exact: true }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: new RegExp(FIRST_RESULT_ID) })).toBeVisible();

  await page.goto("/compare?ids=NCT05390892,NCT07527650");
  await expect(page.getByRole("table")).toContainText("Phase 4");
  await expect(page.getByRole("table")).toContainText("Phase 2");

  await page.goto("/doctor?id=NCT05390892");
  await expect(page.getByRole("heading", { name: "Questions for my doctor" })).toBeVisible();
  await expect(page.getByText("Type 2 diabetes based on clinical diagnosis")).toBeVisible();
});

test("support page lists donation options", async ({ page }) => {
  await page.goto("/support");
  await expect(page.getByRole("link", { name: /GitHub Sponsors/ })).toBeVisible();
  await expect(page.getByText("bc1q9zzd3725w54uxh6wuty4cw2ua0myk8m42hr86t")).toBeVisible();
});

test("404 page", async ({ page }) => {
  const response = await page.goto("/does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This signpost points nowhere" })).toBeVisible();
});
