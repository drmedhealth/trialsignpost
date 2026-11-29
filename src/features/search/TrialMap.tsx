"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import type * as MapLibre from "maplibre-gl";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

import type { LatLon } from "@/lib/geo/distance";

/**
 * MapLibre GL map with OpenFreeMap vector tiles (OpenStreetMap data, no API key, no cookies).
 * Tiles and fonts come from tiles.openfreemap.org, the only map host in the CSP. The map is a
 * visual extra: every pin is also an item in the results list, which is the accessible
 * alternative, and pins are real <button>s so they work with a keyboard too.
 */
export const MAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
} as const;

export const MAP_WORKER_URL = "/vendor/maplibre-gl-worker.mjs";

export interface MapPin {
  id: string;
  label: string;
  /** Accessible name, e.g. "1: Study title, Chicago, Illinois". */
  title: string;
  point: LatLon;
  /** Pixel offset so pins at the same site fan out instead of hiding each other. */
  offset?: [number, number];
}

export function TrialMap({
  pins,
  origin,
  activeId,
  onSelect,
  className,
}: {
  pins: readonly MapPin[];
  origin: LatLon | null;
  activeId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markers = useRef<Map<string, { marker: Marker; el: HTMLButtonElement }>>(new Map());
  const originMarker = useRef<Marker | null>(null);
  const libRef = useRef<typeof MapLibre | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create the map once (the library is loaded on demand: it is large).
  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;
    void import("maplibre-gl")
      .then((lib) => {
        if (cancelled || !container.current) return;
        libRef.current = lib;
        lib.setWorkerUrl(MAP_WORKER_URL);
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        map = new lib.Map({
          container: container.current,
          style: MAP_STYLES[theme],
          center: [-96, 38.5],
          zoom: 3,
          attributionControl: { compact: true },
          cooperativeGestures: true,
          fadeDuration: reduce ? 0 : 300,
        });
        map.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");
        map.on("load", () => setReady(true));
        map.on("error", (event) => {
          // Tile hiccups are recoverable; only a failed style load hides the map.
          if (!map?.isStyleLoaded() && String(event.error?.message ?? "").includes("style")) {
            setFailed(true);
          }
        });
        mapRef.current = map;
      })
      .catch(() => setFailed(true));
    const current = markers.current;
    return () => {
      cancelled = true;
      current.forEach(({ marker }) => marker.remove());
      current.clear();
      map?.remove();
      mapRef.current = null;
    };
    // The style follows the theme in a separate effect; the map itself is created once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const appliedTheme = useRef(theme);
  useEffect(() => {
    if (!ready || appliedTheme.current === theme) return;
    appliedTheme.current = theme;
    mapRef.current?.setStyle(MAP_STYLES[theme]);
  }, [theme, ready]);

  // Sync markers with pins.
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!map || !lib || !ready) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wanted = new Set(pins.map((p) => p.id));
    markers.current.forEach(({ marker }, id) => {
      if (!wanted.has(id)) {
        marker.remove();
        markers.current.delete(id);
      }
    });
    pins.forEach((pin, index) => {
      const existing = markers.current.get(pin.id);
      if (existing) {
        existing.el.textContent = pin.label;
        existing.el.setAttribute("aria-label", pin.title);
        existing.marker.setLngLat([pin.point.lon, pin.point.lat]);
        existing.marker.setOffset(pin.offset ?? [0, 0]);
        return;
      }
      const el = document.createElement("button");
      el.type = "button";
      el.className = "tf-pin";
      el.textContent = pin.label;
      el.setAttribute("aria-label", pin.title);
      el.title = pin.title;
      el.style.animationDelay = reduce ? "0ms" : `${Math.min(index, 20) * 40}ms`;
      el.addEventListener("click", () => onSelectRef.current(pin.id));
      const marker = new lib.Marker({ element: el, anchor: "center", offset: pin.offset ?? [0, 0] })
        .setLngLat([pin.point.lon, pin.point.lat])
        .addTo(map);
      markers.current.set(pin.id, { marker, el });
    });

    originMarker.current?.remove();
    originMarker.current = null;
    if (origin) {
      const el = document.createElement("div");
      el.className = "tf-pin-origin";
      el.setAttribute("aria-hidden", "true");
      originMarker.current = new lib.Marker({ element: el })
        .setLngLat([origin.lon, origin.lat])
        .addTo(map);
    }

    const points = [...pins.map((p) => p.point), ...(origin ? [origin] : [])];
    const first = points[0];
    if (first) {
      const bounds = new lib.LngLatBounds([first.lon, first.lat], [first.lon, first.lat]);
      for (const p of points) bounds.extend([p.lon, p.lat]);
      map.fitBounds(bounds, { padding: 56, maxZoom: 11, duration: reduce ? 0 : 900 });
    }
  }, [pins, origin, ready]);

  // Highlight the active pin.
  useEffect(() => {
    markers.current.forEach(({ el }, id) => {
      el.dataset.active = id === activeId ? "true" : "false";
    });
  }, [activeId, pins]);

  return (
    <div className={className}>
      <div
        role="region"
        aria-label="Map of trial sites. Every site shown here is also in the results list."
        className="relative h-full min-h-[320px] overflow-hidden rounded-3xl border border-line/30 bg-surface-2"
      >
        {/* maplibre-gl.css makes the container position:relative, so size it explicitly. */}
        <div ref={container} className="h-full min-h-[320px] w-full" />
        {!ready && !failed ? (
          <div aria-hidden className="skeleton absolute inset-0 rounded-none" />
        ) : null}
        {failed ? (
          <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">
            The map couldn&apos;t load. All trials are listed in the results.
          </p>
        ) : null}
      </div>
    </div>
  );
}
