import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_SEARCH } from "@/lib/search/state";

import { CtgovError, clearCtgovCache, getTrial, searchTrials, suggestConditions } from "./client";
import searchFixture from "./fixtures/search-diabetes-chicago.json";
import studyFixture from "./fixtures/study-NCT05390892.json";

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

beforeEach(() => clearCtgovCache());

describe("ClinicalTrials.gov client", () => {
  it("sends simple, cookie-less GET requests (no preflight)", async () => {
    const fetchImpl = vi.fn(async () => ok(searchFixture));
    await searchTrials({ state: { ...DEFAULT_SEARCH, cond: "diabetes" }, origin: null, fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("query.cond=diabetes");
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("omit");
    expect(init.headers).toBeUndefined();
  });

  it("caches identical requests for the tab", async () => {
    const fetchImpl = vi.fn(async () => ok(studyFixture));
    await getTrial("NCT05390892", { fetchImpl });
    await getTrial("NCT05390892", { fetchImpl });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("maps HTTP errors to friendly kinds", async () => {
    await expect(
      getTrial("NCT00000000", {
        fetchImpl: async () => new Response("NCT number not found", { status: 404 }),
      }),
    ).rejects.toMatchObject({ kind: "not_found" });
    clearCtgovCache();
    await expect(
      getTrial("NCT00000001", { fetchImpl: async () => new Response("", { status: 429 }) }),
    ).rejects.toMatchObject({ kind: "rate_limit" });
    await expect(
      getTrial("NCT00000002", {
        fetchImpl: async () => {
          throw new TypeError("Failed to fetch");
        },
      }),
    ).rejects.toBeInstanceOf(CtgovError);
  });

  it("returns at most 8 suggestions and none for short input", async () => {
    const fetchImpl = vi.fn(async () => ok(Array.from({ length: 12 }, (_, i) => `Condition ${i}`)));
    expect(await suggestConditions("d", { fetchImpl })).toEqual([]);
    expect(await suggestConditions("diab", { fetchImpl })).toHaveLength(8);
  });
});
