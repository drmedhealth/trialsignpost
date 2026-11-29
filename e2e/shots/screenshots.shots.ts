/**
 * Visual review screenshots (not part of CI). Runs against a served build with mocked APIs and
 * a mocked AI reply, at 1280 and 390 px in light and dark. Usage:
 *   SHOTS_DIR=/path/to/dir SHOTS_BASE=http://localhost:3202 npx playwright test -c e2e/shots
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { addFakeOpenAiKey, installMocks } from "../mocks";

const OUT = process.env.SHOTS_DIR ?? "test-results/shots";
mkdirSync(OUT, { recursive: true });

const WIDTHS = [1280, 390] as const;
const THEMES = ["light", "dark"] as const;

async function noOverflow(page: Page, name: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, `${name} overflows horizontally by ${overflow}px`).toBeLessThanOrEqual(0);
}

async function shot(page: Page, name: string, fullPage = true) {
  await page.waitForTimeout(600);
  await noOverflow(page, name);
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage });
}

for (const width of WIDTHS) {
  for (const theme of THEMES) {
    test.describe(`${width} ${theme}`, () => {
      test.use({
        viewport: { width, height: width > 500 ? 860 : 844 },
        colorScheme: theme,
        deviceScaleFactor: width > 500 ? 1 : 2,
        hasTouch: width < 500,
      });

      test("hero (3D, motion on)", async ({ page }) => {
        await installMocks(page, { realTiles: true });
        await page.goto("/");
        await page.waitForTimeout(2500);
        await shot(page, `home-hero-${width}-${theme}`, false);
      });

      test.describe("reduced motion", () => {
        test.use({ reducedMotion: "reduce" });

        test("home", async ({ page }) => {
          await installMocks(page, { realTiles: true });
          await page.goto("/");
          await page.getByText("studies on ClinicalTrials.gov").waitFor();
          await shot(page, `home-${width}-${theme}`);
        });

        test("results", async ({ page }) => {
          await installMocks(page, { realTiles: true });
          await page.goto("/");
          await page
            .getByRole("combobox", { name: "Condition or disease" })
            .fill("Type 2 diabetes");
          await page.getByLabel("City or ZIP code (optional)").fill("Chicago");
          await page.getByRole("button", { name: "Find trials" }).click();
          await page.getByRole("list", { name: "Trial results" }).waitFor();
          await page
            .locator(".tf-pin")
            .first()
            .waitFor({ timeout: 20_000 })
            .catch(() => undefined);
          await page.waitForTimeout(2500);
          await shot(page, `results-${width}-${theme}`);
          if (width < 500) {
            await page.getByRole("button", { name: "Map" }).click();
            await page.waitForTimeout(2500);
            await shot(page, `results-map-${width}-${theme}`, false);
          }
        });

        test("trial detail with AI", async ({ page }) => {
          await installMocks(page, { realTiles: true });
          await addFakeOpenAiKey(page);
          await page.goto("/trial?id=NCT05390892");
          await page.getByRole("button", { name: "Explain in plain language" }).click();
          await page.getByRole("article", { name: "Plain-language explanation" }).waitFor();
          await page.waitForTimeout(1500);
          await shot(page, `trial-${width}-${theme}`);
          await page
            .getByRole("article", { name: "Plain-language explanation" })
            .scrollIntoViewIfNeeded();
          await page.evaluate(() => window.scrollBy(0, -160));
          await shot(page, `trial-ai-${width}-${theme}`, false);
          await page.evaluate(() => window.scrollTo(0, 0));
          await shot(page, `trial-top-${width}-${theme}`, false);
        });

        test("compare", async ({ page }) => {
          await installMocks(page, { realTiles: true });
          await page.goto("/compare?ids=NCT05390892,NCT07527650,NCT06964087");
          await expect(page.getByRole("table")).toContainText("Phase 4");
          await shot(page, `compare-${width}-${theme}`);
        });
      });
    });
  }
}
