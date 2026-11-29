import { beforeEach, describe, expect, it } from "vitest";

import searchFixture from "@/lib/ctgov/fixtures/search-diabetes-chicago.json";
import { parseSearchResponse } from "@/lib/ctgov/parse";
import { STORES, resetDatabaseConnection, withStore } from "@/lib/db/database";

import { MAX_COMPARE, toSavedTrial, useSavedStore } from "./savedStore";

const trials = parseSearchResponse(searchFixture).trials;
const countOnDevice = () => withStore<number>(STORES.saved, "readonly", (os) => os.count());

beforeEach(async () => {
  await useSavedStore.getState().clear();
  await useSavedStore.getState().setPersist(false);
  await resetDatabaseConnection();
});

describe("saved trials", () => {
  it("keeps only public registry fields", () => {
    const saved = toSavedTrial(trials[0]!);
    expect(Object.keys(saved).sort()).toEqual(
      [
        "conditions",
        "nctId",
        "phases",
        "savedAt",
        "sponsor",
        "status",
        "studyType",
        "title",
      ].sort(),
    );
  });

  it("stays in memory by default", async () => {
    useSavedStore.getState().toggle(trials[0]!);
    expect(useSavedStore.getState().trials).toHaveLength(1);
    expect(await countOnDevice()).toBe(0);
  });

  it("writes to IndexedDB only when opted in, and wipes on opt-out", async () => {
    useSavedStore.getState().toggle(trials[0]!);
    await useSavedStore.getState().setPersist(true);
    expect(await countOnDevice()).toBe(1);
    await useSavedStore.getState().setPersist(false);
    expect(await countOnDevice()).toBe(0);
  });

  it("limits comparison to three", () => {
    const store = useSavedStore.getState();
    for (const t of trials.slice(0, MAX_COMPARE)) expect(store.toggleCompare(t.nctId)).toBe(true);
    expect(useSavedStore.getState().toggleCompare(trials[3]!.nctId)).toBe(false);
  });
});
