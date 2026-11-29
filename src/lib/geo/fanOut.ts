import type { LatLon } from "./distance";

export interface FanPin {
  point: LatLon;
  offset?: [number, number];
}

/**
 * Spreads map pins that share (almost) the same coordinates around a small circle, so trials at
 * the same hospital don't hide each other. Pins on their own keep no offset.
 */
export function fanOut<T extends FanPin>(pins: readonly T[]): T[] {
  const keyOf = (p: FanPin) => `${p.point.lat.toFixed(3)},${p.point.lon.toFixed(3)}`;
  const totals = new Map<string, number>();
  for (const p of pins) totals.set(keyOf(p), (totals.get(keyOf(p)) ?? 0) + 1);
  const seen = new Map<string, number>();
  return pins.map((p) => {
    const key = keyOf(p);
    const total = totals.get(key) ?? 1;
    if (total === 1) return p;
    const index = seen.get(key) ?? 0;
    seen.set(key, index + 1);
    const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
    const radius = 14 + total * 3;
    return {
      ...p,
      offset: [Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)],
    };
  });
}
