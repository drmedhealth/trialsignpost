"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";

import { StatusBadge } from "@/components/ui/StatusBadge";
import type { MapPin as Pin } from "@/features/search/TrialMap";
import { placeLabel } from "@/lib/ctgov/rank";
import type { TrialContact, TrialLocation } from "@/lib/ctgov/types";
import { formatDistance, haversineDistance } from "@/lib/geo/distance";
import { useLocationStore } from "@/stores/locationStore";

const TrialMap = dynamic(() => import("@/features/search/TrialMap").then((m) => m.TrialMap), {
  ssr: false,
  loading: () => <div aria-hidden className="skeleton h-72 rounded-3xl" />,
});

const PAGE = 8;

export function ContactLines({ contact }: { contact: TrialContact }) {
  return (
    <div className="text-sm">
      {contact.name ? (
        <p className="font-semibold">
          {contact.name}
          {contact.role ? (
            <span className="font-normal text-muted">
              {" "}
              · {contact.role.toLowerCase().replace(/_/g, " ")}
            </span>
          ) : null}
        </p>
      ) : null}
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
        {contact.phone ? (
          <a
            href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
            className="link inline-flex items-center gap-1.5 text-sm"
          >
            <Phone aria-hidden className="size-3.5" /> {contact.phone}
          </a>
        ) : null}
        {contact.email ? (
          <a
            href={`mailto:${contact.email}`}
            className="link inline-flex items-center gap-1.5 text-sm break-all"
          >
            <Mail aria-hidden className="size-3.5" /> {contact.email}
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** Sites as published, nearest first when a search place is set, plus a map of them. */
export function LocationsSection({ locations }: { locations: readonly TrialLocation[] }) {
  const origin = useLocationStore((s) => s.origin);
  const [shown, setShown] = useState(PAGE);
  const sorted = useMemo(() => {
    const withDistance = locations.map((l) => ({
      location: l,
      distance: origin && l.point ? haversineDistance(origin.point, l.point) : null,
    }));
    return origin
      ? withDistance.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
      : withDistance;
  }, [locations, origin]);
  const pins = useMemo<Pin[]>(
    () =>
      sorted.slice(0, 200).flatMap(({ location }, i) =>
        location.point
          ? [
              {
                id: `${i}`,
                label: String(i + 1),
                title: `${i + 1}: ${location.facility || placeLabel(location)}`,
                point: location.point,
              },
            ]
          : [],
      ),
    [sorted],
  );

  if (locations.length === 0) {
    return (
      <p className="text-muted">
        No sites are listed yet. Contact the study team using the details below.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <TrialMap
        pins={pins}
        origin={origin?.point ?? null}
        activeId={null}
        onSelect={(id) => {
          const index = Number(id);
          if (index >= shown) setShown(index + 1);
          requestAnimationFrame(() => document.getElementById(`site-${id}`)?.focus());
        }}
        className="h-72"
      />
      {origin ? (
        <p className="text-sm text-muted">Sorted by distance from {origin.label}.</p>
      ) : null}
      <ol className="grid gap-3 sm:grid-cols-2">
        {sorted.slice(0, shown).map(({ location, distance }, i) => (
          <li
            key={`${location.facility}-${i}`}
            id={`site-${i}`}
            tabIndex={-1}
            className="card-flat p-4 outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="flex items-start gap-2">
              <span
                aria-hidden
                className="grid size-6 shrink-0 place-items-center rounded-full bg-primary font-display text-[11px] font-extrabold text-primary-ink"
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{location.facility || "Study site"}</p>
                <p className="flex items-center gap-1.5 text-sm text-muted">
                  <MapPin aria-hidden className="size-3.5" />
                  {placeLabel(location) || location.country}
                  {location.zip ? ` ${location.zip}` : ""}
                  {distance !== null ? (
                    <strong className="text-ink"> · {formatDistance(distance)}</strong>
                  ) : null}
                </p>
                {location.status ? <StatusBadge status={location.status} className="mt-2" /> : null}
                {location.contacts.slice(0, 2).map((c, k) => (
                  <div key={k} className="mt-2">
                    <ContactLines contact={c} />
                  </div>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {sorted.length > shown ? (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setShown((n) => n + PAGE * 3)}
        >
          Show more sites ({sorted.length - shown} more)
        </button>
      ) : null}
    </div>
  );
}
