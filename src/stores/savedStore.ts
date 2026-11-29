/**
 * The shortlist. By default it lives only in memory and disappears when the tab closes. If the
 * person turns on "Save to this device", it is mirrored to IndexedDB; turning that off (or
 * "Delete everything") wipes the IndexedDB copy immediately. Only public registry fields are
 * kept: no answers, no location, no notes.
 */
import { create } from "zustand";

import type { TrialSummary } from "@/lib/ctgov/types";
import { STORES, isIndexedDbAvailable, withStore } from "@/lib/db/database";

export const MAX_COMPARE = 3;
export const MAX_SAVED = 50;

export interface SavedTrial {
  nctId: string;
  title: string;
  status: TrialSummary["status"];
  phases: TrialSummary["phases"];
  studyType: TrialSummary["studyType"];
  conditions: string[];
  sponsor: string;
  savedAt: string;
}

export function toSavedTrial(trial: TrialSummary, now = new Date()): SavedTrial {
  return {
    nctId: trial.nctId,
    title: trial.title,
    status: trial.status,
    phases: trial.phases,
    studyType: trial.studyType,
    conditions: trial.conditions.slice(0, 6),
    sponsor: trial.sponsor,
    savedAt: now.toISOString(),
  };
}

async function readAll(): Promise<SavedTrial[]> {
  const rows = await withStore<unknown[]>(STORES.saved, "readonly", (os) => os.getAll());
  return rows.filter(
    (row): row is SavedTrial =>
      typeof row === "object" && row !== null && "nctId" in row && "title" in row,
  );
}

async function writeAll(trials: readonly SavedTrial[]): Promise<void> {
  await withStore(STORES.saved, "readwrite", (os) => {
    os.clear();
    let last: IDBRequest = os.count();
    for (const t of trials) last = os.put(t);
    return last;
  });
}

export async function wipeSavedFromDevice(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  await withStore(STORES.saved, "readwrite", (os) => os.clear());
}

interface SavedState {
  trials: SavedTrial[];
  /** NCT ids ticked for side-by-side comparison. */
  compare: string[];
  persist: boolean;
  hydrated: boolean;

  isSaved: (nctId: string) => boolean;
  toggle: (trial: TrialSummary) => void;
  remove: (nctId: string) => void;
  clear: () => Promise<void>;
  toggleCompare: (nctId: string) => boolean;
  setPersist: (value: boolean) => Promise<void>;
  hydrate: (persist: boolean) => Promise<void>;
}

export const useSavedStore = create<SavedState>()((set, get) => {
  const sync = () => {
    const { persist, trials } = get();
    if (persist && isIndexedDbAvailable()) void writeAll(trials).catch(() => undefined);
  };
  return {
    trials: [],
    compare: [],
    persist: false,
    hydrated: false,

    isSaved: (nctId) => get().trials.some((t) => t.nctId === nctId),
    toggle: (trial) => {
      set((state) =>
        state.trials.some((t) => t.nctId === trial.nctId)
          ? {
              trials: state.trials.filter((t) => t.nctId !== trial.nctId),
              compare: state.compare.filter((id) => id !== trial.nctId),
            }
          : { trials: [toSavedTrial(trial), ...state.trials].slice(0, MAX_SAVED) },
      );
      sync();
    },
    remove: (nctId) => {
      set((state) => ({
        trials: state.trials.filter((t) => t.nctId !== nctId),
        compare: state.compare.filter((id) => id !== nctId),
      }));
      sync();
    },
    clear: async () => {
      set({ trials: [], compare: [] });
      await wipeSavedFromDevice().catch(() => undefined);
    },
    toggleCompare: (nctId) => {
      const { compare } = get();
      if (compare.includes(nctId)) {
        set({ compare: compare.filter((id) => id !== nctId) });
        return true;
      }
      if (compare.length >= MAX_COMPARE) return false;
      set({ compare: [...compare, nctId] });
      return true;
    },
    setPersist: async (value) => {
      set({ persist: value });
      if (!isIndexedDbAvailable()) return;
      if (value) await writeAll(get().trials);
      else await wipeSavedFromDevice();
    },
    hydrate: async (persist) => {
      set({ persist });
      if (!persist || !isIndexedDbAvailable()) {
        set({ hydrated: true });
        return;
      }
      try {
        const stored = await readAll();
        set((state) => {
          const ids = new Set(state.trials.map((t) => t.nctId));
          return {
            trials: [...state.trials, ...stored.filter((t) => !ids.has(t.nctId))],
            hydrated: true,
          };
        });
      } catch {
        set({ hydrated: true });
      }
    },
  };
});
