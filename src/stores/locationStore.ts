/**
 * The place a search is centred on. Kept in memory only: it is never written to the URL,
 * storage or any AI request, and it is gone when the tab closes.
 */
import { create } from "zustand";

import type { LatLon } from "@/lib/geo/distance";

export interface SearchOrigin {
  point: LatLon;
  label: string;
  source: "typed" | "device";
}

interface LocationState {
  placeText: string;
  origin: SearchOrigin | null;
  setPlaceText: (text: string) => void;
  setOrigin: (origin: SearchOrigin | null) => void;
  clear: () => void;
}

export const useLocationStore = create<LocationState>()((set) => ({
  placeText: "",
  origin: null,
  setPlaceText: (placeText) => set({ placeText }),
  setOrigin: (origin) => set({ origin }),
  clear: () => set({ placeText: "", origin: null }),
}));
