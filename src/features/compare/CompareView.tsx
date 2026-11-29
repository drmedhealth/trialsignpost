"use client";

import { ExternalLink, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { NctPill, StatusBadge } from "@/components/ui/StatusBadge";
import { trialHref } from "@/features/search/ResultCard";
import { ageRangeLabel } from "@/lib/ctgov/age";
import { getTrial } from "@/lib/ctgov/client";
import {
  SEX_META,
  STUDY_TYPE_META,
  humanizeEnum,
  interventionTypeLabel,
  phaseLabel,
} from "@/lib/ctgov/labels";
import { isNctId, officialRecordUrl } from "@/lib/ctgov/parse";
import { nearestSite, placeLabel } from "@/lib/ctgov/rank";
import type { TrialDetail } from "@/lib/ctgov/types";
import { formatDistance } from "@/lib/geo/distance";
import { formatDate } from "@/lib/utils/format";
import { useLocationStore } from "@/stores/locationStore";
import { MAX_COMPARE, useSavedStore } from "@/stores/savedStore";

type Loaded = Record<string, TrialDetail | "error">;

export function parseCompareIds(raw: string | null): string[] {
  const ids = (raw ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(isNctId);
  return [...new Set(ids)].slice(0, MAX_COMPARE);
}

/** Side-by-side comparison of 2–3 trials. NCT numbers in the URL are public registry ids. */
export function CompareView() {
  const router = useRouter();
  const params = useSearchParams();
  const fromUrl = parseCompareIds(params.get("ids"));
  const fromStore = useSavedStore((s) => s.compare);
  const saved = useSavedStore((s) => s.trials);
  const toggleCompare = useSavedStore((s) => s.toggleCompare);
  const origin = useLocationStore((s) => s.origin);
  const ids = fromUrl.length > 0 ? fromUrl : fromStore;
  const idsKey = ids.join(",");
  const [loaded, setLoaded] = useState<Loaded>({});

  useEffect(() => {
    const controller = new AbortController();
    for (const id of idsKey.split(",").filter(Boolean)) {
      getTrial(id, { signal: controller.signal })
        .then((t) => setLoaded((prev) => ({ ...prev, [id]: t })))
        .catch(() => {
          if (!controller.signal.aborted) setLoaded((prev) => ({ ...prev, [id]: "error" }));
        });
    }
    return () => controller.abort();
  }, [idsKey]);

  const trials = ids.map((id) => ({ id, value: loaded[id] }));
  const rows = useMemo(
    () =>
      [
        ["Status", (t: TrialDetail) => <StatusBadge status={t.status} />],
        ["Phase", (t: TrialDetail) => phaseLabel(t.phases)],
        [
          "Study type",
          (t: TrialDetail) => (t.studyType ? STUDY_TYPE_META[t.studyType].label : "Not stated"),
        ],
        ["Conditions", (t: TrialDetail) => t.conditions.slice(0, 5).join(", ") || "Not stated"],
        [
          "What is tested",
          (t: TrialDetail) =>
            t.interventions.length > 0
              ? t.interventions
                  .slice(0, 4)
                  .map((i) => `${interventionTypeLabel(i.type)}: ${i.name}`)
                  .join("; ")
              : "No intervention (observational)",
        ],
        ["Ages", (t: TrialDetail) => ageRangeLabel(t.minAge, t.maxAge)],
        ["Sex", (t: TrialDetail) => SEX_META[t.sex]],
        [
          "Healthy volunteers",
          (t: TrialDetail) =>
            t.healthyVolunteers === null
              ? "Not stated"
              : t.healthyVolunteers
                ? "Accepted"
                : "Not accepted",
        ],
        [
          "Masking (blinding)",
          (t: TrialDetail) => (t.masking ? humanizeEnum(t.masking) : "Not stated"),
        ],
        [
          "People enrolling",
          (t: TrialDetail) =>
            t.enrollment === null ? "Not stated" : t.enrollment.toLocaleString("en-US"),
        ],
        [
          origin ? `Nearest site to ${origin.label}` : "Sites",
          (t: TrialDetail) => {
            if (!origin) return `${t.locations.length} site${t.locations.length === 1 ? "" : "s"}`;
            const hit = nearestSite(t.locations, origin.point);
            return hit
              ? `${formatDistance(hit.distance)} · ${placeLabel(hit.site)}`
              : "No site coordinates";
          },
        ],
        ["Sponsor", (t: TrialDetail) => t.sponsor || "Not stated"],
        ["Start", (t: TrialDetail) => formatDate(t.startDate)],
        ["Last updated", (t: TrialDetail) => formatDate(t.lastUpdated)],
      ] as const,
    [origin],
  );

  if (ids.length === 0) {
    return (
      <div className="card mx-auto max-w-2xl p-8 text-center">
        <h2 className="text-2xl">Nothing to compare yet</h2>
        <p className="mt-2 text-muted">
          Press <strong>Compare</strong> on up to {MAX_COMPARE} trials in your search results or
          saved list.
        </p>
        {saved.length > 0 ? (
          <Link href="/saved" className="btn btn-primary mt-6">
            Pick from saved trials
          </Link>
        ) : (
          <Link href="/search" className="btn btn-primary mt-6">
            Find trials
          </Link>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-muted">
          Comparing {ids.length} of up to {MAX_COMPARE}. The link to this page contains only the
          public NCT numbers.
        </p>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => router.replace(`/compare?ids=${ids.join(",")}`, { scroll: false })}
        >
          Make shareable link
        </button>
      </div>
      <div
        className="card relative overflow-x-auto p-0"
        role="region"
        aria-label="Comparison table"
        tabIndex={0}
      >
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">Side-by-side comparison of selected trials</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 w-40 border-b border-line/25 bg-surface-2 p-4 text-xs font-bold tracking-wide text-muted uppercase"
              >
                Trial
              </th>
              {trials.map(({ id, value }) => (
                <th
                  key={id}
                  scope="col"
                  className="min-w-[220px] border-b border-line/25 bg-surface-2 p-4 align-top"
                >
                  <div className="flex items-start justify-between gap-2">
                    <NctPill id={id} />
                    {fromUrl.length === 0 ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon size-8"
                        aria-label={`Remove ${id} from compare`}
                        onClick={() => toggleCompare(id)}
                      >
                        <X aria-hidden className="size-4" />
                      </button>
                    ) : null}
                  </div>
                  {value && value !== "error" ? (
                    <Link
                      href={trialHref(id)}
                      className="mt-2 line-clamp-3 block font-display text-[15px] leading-snug font-bold text-ink hover:text-primary"
                    >
                      {value.title}
                    </Link>
                  ) : value === "error" ? (
                    <p className="mt-2 text-danger">Couldn&apos;t load this study.</p>
                  ) : (
                    <div className="skeleton mt-2 h-10" />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render]) => (
              <tr key={label}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-b border-line/15 bg-surface p-4 align-top text-xs font-bold tracking-wide text-muted uppercase"
                >
                  {label}
                </th>
                {trials.map(({ id, value }) => (
                  <td key={id} className="border-b border-line/15 p-4 align-top">
                    {value && value !== "error" ? (
                      render(value)
                    ) : value === "error" ? (
                      "–"
                    ) : (
                      <div className="skeleton h-4" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-10 bg-surface p-4 text-xs font-bold tracking-wide text-muted uppercase"
              >
                Official record
              </th>
              {trials.map(({ id }) => (
                <td key={id} className="p-4">
                  <a
                    href={officialRecordUrl(id)}
                    target="_blank"
                    rel="noreferrer"
                    className="link inline-flex items-center gap-1"
                  >
                    ClinicalTrials.gov <ExternalLink aria-hidden className="size-3.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
