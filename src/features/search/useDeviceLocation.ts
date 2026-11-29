"use client";

import { useCallback, useState } from "react";

import { coarsen } from "@/lib/geo/distance";
import { useLocationStore } from "@/stores/locationStore";

export type DeviceLocationState = "idle" | "asking" | "locating" | "denied" | "unavailable";

/**
 * "Use my location": two-step consent (our explanation first, then the browser's own prompt).
 * The position is rounded to about 1 km immediately and only ever kept in memory.
 */
export function useDeviceLocation() {
  const setOrigin = useLocationStore((s) => s.setOrigin);
  const setPlaceText = useLocationStore((s) => s.setPlaceText);
  const [state, setState] = useState<DeviceLocationState>("idle");

  const ask = useCallback(() => setState("asking"), []);
  const cancel = useCallback(() => setState("idle"), []);

  const confirm = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setState("unavailable");
      return;
    }
    setState("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({
          point: coarsen({ lat: position.coords.latitude, lon: position.coords.longitude }),
          label: "Your location",
          source: "device",
        });
        setPlaceText("");
        setState("idle");
      },
      (error) => setState(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, maximumAge: 10 * 60 * 1000, timeout: 15_000 },
    );
  }, [setOrigin, setPlaceText]);

  return { state, ask, cancel, confirm };
}
