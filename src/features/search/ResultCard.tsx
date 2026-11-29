"use client";

import { CalendarClock, MapPin, Users } from "lucide-react";
import Link from "next/link";

import { TiltCard } from "@/components/motion/TiltCard";
import { NctPill, PhaseBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { CompareToggle, SaveButton } from "@/features/trial/SaveButtons";
import { ageRangeLabel } from "@/lib/ctgov/age";
import { SEX_META, STUDY_TYPE_META } from "@/lib/ctgov/labels";
import { placeLabel } from "@/lib/ctgov/rank";
import type { RankedTrial } from "@/lib/ctgov/types";
import { formatDistance } from "@/lib/geo/distance";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export function trialHref(nctId: string) {
  return `/trial?id=${encodeURIComponent(nctId)}`;
}

export function ResultCard({
  ranked,
  index,
  active,
}: {
  ranked: RankedTrial;
  index: number;
  active: boolean;
}) {
  const { trial, nearestSite, distance } = ranked;
  const siteCount = trial.locations.length;
  return (
    <TiltCard>
      <article
        aria-labelledby={`title-${trial.nctId}`}
        className={cn(
          "card relative p-5 transition-[box-shadow,border-color] duration-300 hover:shadow-lift sm:p-6",
          active && "border-primary/60 shadow-lift",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-hidden
            className={cn(
              "grid size-7 place-items-center rounded-full font-display text-xs font-extrabold",
              active ? "bg-pop text-navy" : "bg-primary text-primary-ink",
            )}
          >
            {index + 1}
          </span>
          <StatusBadge status={trial.status} />
          <PhaseBadge phases={trial.phases} />
          {trial.studyType ? (
            <span className="text-xs font-semibold text-muted">
              {STUDY_TYPE_META[trial.studyType].label}
            </span>
          ) : null}
          <NctPill id={trial.nctId} className="ml-auto" />
        </div>

        <h3 id={`title-${trial.nctId}`} className="mt-3 text-lg leading-snug sm:text-xl">
          <Link
            href={trialHref(trial.nctId)}
            className="rounded text-ink decoration-primary decoration-2 underline-offset-4 after:absolute after:inset-0 after:rounded-3xl after:content-[''] hover:text-primary hover:underline"
          >
            {trial.title}
          </Link>
        </h3>
        {trial.conditions.length > 0 ? (
          <p className="mt-2 line-clamp-1 text-sm text-muted">
            <span className="sr-only">Conditions: </span>
            {trial.conditions.slice(0, 4).join(" · ")}
          </p>
        ) : null}

        <dl className="mt-4 grid gap-x-5 gap-y-2 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-pop-ink" />
            <dt className="sr-only">Nearest site</dt>
            <dd className="min-w-0">
              {nearestSite ? (
                <>
                  <span className="font-semibold text-ink">
                    {distance !== null ? `${formatDistance(distance)} · ` : ""}
                    {placeLabel(nearestSite)}
                  </span>
                  {siteCount > 1 ? <span className="text-muted"> · {siteCount} sites</span> : null}
                </>
              ) : siteCount > 0 ? (
                <span className="font-semibold text-ink">
                  {siteCount} site{siteCount === 1 ? "" : "s"}
                  {trial.locations[0] ? ` · ${placeLabel(trial.locations[0])}` : ""}
                </span>
              ) : (
                <span className="text-muted">No sites listed yet</span>
              )}
            </dd>
          </div>
          <div className="flex items-start gap-2">
            <Users aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            <dt className="sr-only">Ages and sex</dt>
            <dd>
              {ageRangeLabel(trial.minAge, trial.maxAge)} · {SEX_META[trial.sex]}
            </dd>
          </div>
          <div className="flex items-start gap-2">
            <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" />
            <dt className="sr-only">Last updated</dt>
            <dd className="text-muted">Updated {formatDate(trial.lastUpdated)}</dd>
          </div>
          {trial.sponsor ? (
            <div className="flex items-start gap-2 sm:col-span-1">
              <dt className="sr-only">Sponsor</dt>
              <dd className="line-clamp-1 text-muted">Sponsor: {trial.sponsor}</dd>
            </div>
          ) : null}
        </dl>

        {/* Actions sit above the stretched title link. */}
        <div className="relative z-10 mt-4 flex flex-wrap gap-2">
          <SaveButton trial={trial} />
          <CompareToggle trial={trial} />
        </div>
      </article>
    </TiltCard>
  );
}

export function ResultSkeleton() {
  return (
    <div className="card p-6" aria-hidden>
      <div className="flex gap-2">
        <div className="skeleton h-6 w-24 rounded-full" />
        <div className="skeleton h-6 w-16 rounded-full" />
        <div className="skeleton ml-auto h-6 w-28" />
      </div>
      <div className="skeleton mt-4 h-6 w-11/12" />
      <div className="skeleton mt-2 h-6 w-2/3" />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="skeleton h-4" />
        <div className="skeleton h-4" />
        <div className="skeleton h-4" />
      </div>
    </div>
  );
}
