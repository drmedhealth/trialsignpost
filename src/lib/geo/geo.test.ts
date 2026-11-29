import { describe, expect, it, vi } from "vitest";

import { coarsen, formatDistance, haversineDistance, isValidLatLon, nearest } from "./distance";
import { fanOut } from "./fanOut";
import { geocodePlace, geocodeUrl, shortPlaceLabel } from "./geocode";

const NYC = { lat: 40.7128, lon: -74.006 };
const LA = { lat: 34.0522, lon: -118.2437 };

describe("haversineDistance", () => {
  it("matches the known New York to Los Angeles distance", () => {
    expect(haversineDistance(NYC, LA, "km")).toBeCloseTo(3936, -1);
    expect(haversineDistance(NYC, LA, "mi")).toBeCloseTo(2445, -1);
  });

  it("is zero for the same point and symmetric", () => {
    expect(haversineDistance(NYC, NYC)).toBe(0);
    expect(haversineDistance(NYC, LA)).toBeCloseTo(haversineDistance(LA, NYC), 9);
  });

  it("handles antipodal points without NaN", () => {
    expect(haversineDistance({ lat: 0, lon: 0 }, { lat: 0, lon: 180 }, "km")).toBeCloseTo(
      20015,
      -1,
    );
  });
});

describe("helpers", () => {
  it("coarsens to about 1 km", () => {
    expect(coarsen({ lat: 41.878113, lon: -87.629799 })).toEqual({ lat: 41.88, lon: -87.63 });
  });

  it("validates coordinates", () => {
    expect(isValidLatLon({ lat: 91, lon: 0 })).toBe(false);
    expect(isValidLatLon({ lat: Number.NaN, lon: 0 })).toBe(false);
    expect(isValidLatLon(LA)).toBe(true);
  });

  it("finds the nearest item, skipping missing points", () => {
    const items = [{ p: undefined }, { p: LA }, { p: { lat: 40.73, lon: -73.99 } }];
    expect(nearest(NYC, items, (i) => i.p)?.item).toBe(items[2]);
    expect(nearest(NYC, [], () => undefined)).toBeNull();
  });

  it("formats distances", () => {
    expect(formatDistance(0.42)).toBe("0.4 mi");
    expect(formatDistance(1240.4)).toBe("1,240 mi");
    expect(formatDistance(12, "km")).toBe("12 km");
  });
});

describe("fanOut", () => {
  it("offsets pins that share a location and leaves single pins alone", () => {
    const pins = fanOut<{
      id: string;
      point: { lat: number; lon: number };
      offset?: [number, number];
    }>([
      { id: "a", point: { lat: 41.85, lon: -87.65 } },
      { id: "b", point: { lat: 41.8501, lon: -87.6501 } },
      { id: "c", point: { lat: 42.5, lon: -88 } },
    ]);
    expect(pins[0]?.offset).toBeDefined();
    expect(pins[1]?.offset).toBeDefined();
    expect(pins[0]?.offset).not.toEqual(pins[1]?.offset);
    expect(pins[2]?.offset).toBeUndefined();
  });
});

describe("geocode", () => {
  it("sends only the typed place, adding the US for 5-digit ZIPs", () => {
    expect(geocodeUrl("60601")).toContain("countrycodes=us");
    expect(geocodeUrl("Toronto")).not.toContain("countrycodes");
    expect(new URL(geocodeUrl("Toronto")).searchParams.get("q")).toBe("Toronto");
  });

  it("shortens long place names", () => {
    expect(shortPlaceLabel("Chicago, Cook County, Illinois, United States")).toBe(
      "Chicago, Illinois, United States",
    );
  });

  it("parses results, caches them and never sends cookies", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify([{ lat: "41.87", lon: "-87.62", display_name: "Chicago, Illinois" }]),
        ),
    );
    const first = await geocodePlace("Chicago ", { fetchImpl });
    await geocodePlace("chicago", { fetchImpl });
    expect(first?.point).toEqual({ lat: 41.87, lon: -87.62 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const init = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(init[1].credentials).toBe("omit");
  });

  it("returns null when nothing is found", async () => {
    expect(
      await geocodePlace("zzzz-nowhere", { fetchImpl: async () => new Response("[]") }),
    ).toBeNull();
  });
});
