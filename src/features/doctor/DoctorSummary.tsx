"use client";

import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

import { Logo } from "@/components/layout/Logo";
import { trialHref } from "@/features/search/ResultCard";
import { useTrial } from "@/features/trial/useTrial";
import { ageRangeLabel } from "@/lib/ctgov/age";
import { splitEligibility } from "@/lib/ctgov/eligibility";
import {
  SEX_META,
  STATUS_META,
  STUDY_TYPE_META,
  interventionTypeLabel,
  phaseLabel,
} from "@/lib/ctgov/labels";
import { officialRecordUrl } from "@/lib/ctgov/parse";
import { nearestSite, placeLabel } from "@/lib/ctgov/rank";
import type { TrialDetail } from "@/lib/ctgov/types";
import { ATTRIBUTION, DISCLAIMER, SITE } from "@/lib/config/site";
import { formatDistance } from "@/lib/geo/distance";
import { formatDate } from "@/lib/utils/format";
import { useLocationStore } from "@/stores/locationStore";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="print-break grid grid-cols-[150px_1fr] gap-3 border-b border-line/20 py-2 text-sm">
      <dt className="font-bold text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Sheet({ trial }: { trial: TrialDetail }) {
  const origin = useLocationStore((s) => s.origin);
  const sections = useMemo(() => splitEligibility(trial.eligibilityText), [trial.eligibilityText]);
  const near = origin ? nearestSite(trial.locations, origin.point) : null;
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <article className="mx-auto max-w-[820px] rounded-3xl border border-line/30 bg-surface p-6 shadow-soft sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <Logo />
          <p className="mt-2 text-xs text-muted">
            Trial summary to discuss with my doctor · printed {today}
          </p>
        </div>
        <p className="font-mono text-lg font-bold">{trial.nctId}</p>
      </header>

      <h1 className="mt-6 text-2xl leading-tight">{trial.title}</h1>
      {trial.officialTitle && trial.officialTitle !== trial.title ? (
        <p className="mt-1 text-sm text-muted">{trial.officialTitle}</p>
      ) : null}

      <dl className="mt-5">
        <Row label="Status">{STATUS_META[trial.status].label}</Row>
        <Row label="Phase / type">
          {phaseLabel(trial.phases)} ·{" "}
          {trial.studyType ? STUDY_TYPE_META[trial.studyType].label : "Type not stated"}
        </Row>
        <Row label="Conditions">{trial.conditions.join(", ") || "Not stated"}</Row>
        <Row label="What is tested">
          {trial.interventions.length > 0
            ? trial.interventions
                .map((i) => `${interventionTypeLabel(i.type)}: ${i.name}`)
                .join("; ")
            : "No intervention listed"}
        </Row>
        <Row label="Who (published)">
          {ageRangeLabel(trial.minAge, trial.maxAge)} · {SEX_META[trial.sex]}
          {trial.healthyVolunteers ? " · healthy volunteers accepted" : ""}
        </Row>
        <Row label="Sponsor">{trial.sponsor || "Not stated"}</Row>
        <Row label="Dates">
          Start {formatDate(trial.startDate)} · primary completion{" "}
          {formatDate(trial.primaryCompletionDate)} · updated {formatDate(trial.lastUpdated)}
        </Row>
        <Row label="Sites">
          {trial.locations.length} listed
          {near
            ? ` · nearest: ${near.site.facility ? `${near.site.facility}, ` : ""}${placeLabel(near.site)} (${formatDistance(near.distance)})`
            : ""}
        </Row>
        <Row label="Official record">
          <a href={officialRecordUrl(trial.nctId)} className="break-all">
            {officialRecordUrl(trial.nctId)}
          </a>
        </Row>
      </dl>

      <section className="mt-6">
        <h2 className="text-lg">Summary (official text)</h2>
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">
          {trial.briefSummary || "No summary provided."}
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg">Eligibility (official text)</h2>
        {sections.length === 0 ? <p className="mt-2 text-sm text-muted">Not listed.</p> : null}
        {sections.map((s, i) => (
          <div key={i} className="mt-3">
            <h3 className="text-sm font-bold">
              {s.heading ||
                (s.kind === "inclusion"
                  ? "Inclusion criteria"
                  : s.kind === "exclusion"
                    ? "Exclusion criteria"
                    : "Notes")}
            </h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
              {s.items.map((c) => (
                <li key={c.id} className={c.depth === 1 ? "ml-5 list-[circle]" : undefined}>
                  {c.text}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {trial.centralContacts.length > 0 ? (
        <section className="print-break mt-6">
          <h2 className="text-lg">Study contacts (as published)</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {trial.centralContacts.map((c, i) => (
              <li key={i}>{[c.name, c.phone, c.email].filter(Boolean).join(" · ")}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="print-break mt-6">
        <h2 className="text-lg">Questions for my doctor</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>Could this study be a reasonable option for me, compared with my current care?</li>
          <li>What are the possible risks and benefits for someone like me?</li>
          <li>Would joining affect my other treatments or appointments?</li>
          <li>Can you help me contact the study team or share my records with them?</li>
        </ul>
        <p className="mt-4 text-sm font-semibold">My notes:</p>
        <div aria-hidden className="mt-2 space-y-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="border-b border-dashed border-line/60" />
          ))}
        </div>
      </section>

      <footer className="mt-8 border-t border-line/30 pt-4 text-xs leading-relaxed text-muted">
        <p className="font-semibold text-ink">{DISCLAIMER}</p>
        <p className="mt-1">{ATTRIBUTION}</p>
        <p className="mt-1">
          Made with {SITE.name} ({SITE.url}).
        </p>
      </footer>
    </article>
  );
}

export function DoctorSummary() {
  const params = useSearchParams();
  const id = params.get("id")?.trim().toUpperCase() ?? null;
  const state = useTrial(id);
  return (
    <div className="container-page py-8 print:p-0">
      <div className="no-print mb-6 flex flex-wrap items-center gap-2">
        {id ? (
          <Link href={trialHref(id)} className="btn btn-ghost btn-sm">
            <ArrowLeft aria-hidden className="size-4" /> Back to trial
          </Link>
        ) : null}
        <p className="mr-auto text-sm text-muted">
          A one-page summary of the official record to print or save as PDF.
        </p>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => window.print()}
          disabled={state.status !== "ready"}
        >
          <Printer aria-hidden className="size-4" /> Print or save as PDF
        </button>
      </div>
      {state.status === "loading" ? (
        <div className="skeleton mx-auto h-[80vh] max-w-[820px] rounded-3xl" aria-label="Loading" />
      ) : null}
      {state.status === "error" ? (
        <div role="alert" className="card mx-auto max-w-xl p-8 text-center">
          <h1 className="text-2xl">Couldn&apos;t load this study</h1>
          <p className="mt-2 text-muted">{state.message}</p>
        </div>
      ) : null}
      {state.status === "ready" ? <Sheet trial={state.trial} /> : null}
    </div>
  );
}
