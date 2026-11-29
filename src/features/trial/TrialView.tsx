"use client";

import { ArrowLeft, ExternalLink, FileText, Link2, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Disclaimer } from "@/components/ui/Notices";
import { NctPill, PhaseBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { AiPanel } from "@/features/ai/AiPanel";
import type { Assessment } from "@/lib/ai/schemas";
import { ageRangeLabel } from "@/lib/ctgov/age";
import {
  STATUS_META,
  SEX_META,
  STUDY_TYPE_META,
  humanizeEnum,
  interventionTypeLabel,
} from "@/lib/ctgov/labels";
import { officialRecordUrl } from "@/lib/ctgov/parse";
import type { TrialDetail } from "@/lib/ctgov/types";
import { formatDate } from "@/lib/utils/format";

import { EligibilitySection } from "./EligibilitySection";
import { ContactLines, LocationsSection } from "./LocationsSection";
import { CompareToggle, SaveButton } from "./SaveButtons";
import { useTrial } from "./useTrial";

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="card scroll-mt-24 p-5 sm:p-7">
      <h2 id={`${id}-h`} className="text-2xl">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Paragraphs({ text }: { text: string }) {
  const parts = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <div className="prose-registry">
      {parts.map((p, i) => (
        <p key={i}>{p.replace(/\\([.\-*()[\]])/g, "$1")}</p>
      ))}
    </div>
  );
}

function Facts({ trial }: { trial: TrialDetail }) {
  const rows: [string, string][] = [
    ["Status", STATUS_META[trial.status].label],
    ["Study type", trial.studyType ? STUDY_TYPE_META[trial.studyType].label : "Not stated"],
    ["Ages", ageRangeLabel(trial.minAge, trial.maxAge)],
    ["Sex", SEX_META[trial.sex]],
    [
      "Healthy volunteers",
      trial.healthyVolunteers === null
        ? "Not stated"
        : trial.healthyVolunteers
          ? "Accepted"
          : "Not accepted",
    ],
    [
      "Enrollment",
      trial.enrollment === null
        ? "Not stated"
        : `${trial.enrollment.toLocaleString("en-US")} people`,
    ],
    ["Allocation", trial.allocation ? humanizeEnum(trial.allocation) : "Not stated"],
    ["Masking", trial.masking ? humanizeEnum(trial.masking) : "Not stated"],
    ["Start", formatDate(trial.startDate)],
    ["Primary completion", formatDate(trial.primaryCompletionDate)],
    ["Last updated", formatDate(trial.lastUpdated)],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs font-bold tracking-wide text-muted uppercase">{k}</dt>
          <dd className="mt-0.5 font-semibold break-words text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function TrialSkeleton() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Loading study">
      <div className="skeleton h-6 w-40 rounded-full" />
      <div className="skeleton mt-5 h-10 w-full max-w-3xl" />
      <div className="skeleton mt-3 h-10 w-2/3" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="skeleton h-80 rounded-3xl" />
        <div className="skeleton h-80 rounded-3xl" />
      </div>
    </div>
  );
}

export function TrialDetailView({ trial }: { trial: TrialDetail }) {
  const [assessments, setAssessments] = useState<Record<string, Assessment> | null>(null);
  const official = officialRecordUrl(trial.nctId);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/trial?id=${trial.nctId}`);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link.");
    }
  };

  return (
    <article aria-labelledby="trial-title">
      <header className="panel-navy">
        <div aria-hidden className="dot-grid absolute inset-0 text-on-navy/[0.08]" />
        <div
          aria-hidden
          className="absolute -top-20 -right-16 size-64 animate-bob-slow rounded-full bg-electric/30"
        />
        <div className="container-page relative py-10">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-navy/80 hover:text-sun"
          >
            <ArrowLeft aria-hidden className="size-4" /> Back to search
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <NctPill id={trial.nctId} className="bg-sun text-sun-ink" />
            <StatusBadge status={trial.status} />
            <PhaseBadge phases={trial.phases} />
            {trial.acronym ? (
              <span className="rounded-full bg-on-navy/10 px-2.5 py-1 text-xs font-bold text-on-navy">
                {trial.acronym}
              </span>
            ) : null}
          </div>
          <h1
            id="trial-title"
            className="mt-4 max-w-4xl text-3xl leading-tight text-on-navy sm:text-4xl"
          >
            {trial.title}
          </h1>
          {trial.officialTitle && trial.officialTitle !== trial.title ? (
            <p className="mt-3 max-w-4xl text-sm leading-relaxed text-on-navy/75">
              <span className="font-semibold text-on-navy/90">Official title:</span>{" "}
              {trial.officialTitle}
            </p>
          ) : null}
          {trial.sponsor ? (
            <p className="mt-2 text-sm text-on-navy/75">
              Sponsor: <span className="font-semibold text-on-navy">{trial.sponsor}</span>
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-2">
            <SaveButton trial={trial} />
            <CompareToggle trial={trial} />
            <Link href={`/doctor?id=${trial.nctId}`} className="btn btn-sun btn-sm">
              <Stethoscope aria-hidden className="size-4" /> Summary for my doctor
            </Link>
            <a href={official} target="_blank" rel="noreferrer" className="btn btn-on-navy btn-sm">
              <ExternalLink aria-hidden className="size-4" /> Official record
              <span className="sr-only">on ClinicalTrials.gov (opens in a new tab)</span>
            </a>
            <button type="button" className="btn btn-on-navy btn-sm" onClick={() => void share()}>
              <Link2 aria-hidden className="size-4" /> Copy link
            </button>
          </div>
        </div>
      </header>

      <div className="container-page grid gap-6 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <div className="min-w-0 space-y-6">
          <nav aria-label="On this page" className="flex flex-wrap gap-2">
            {[
              ["summary", "Summary"],
              ["eligibility", "Eligibility"],
              ["treatments", "What is tested"],
              ["locations", `Locations (${trial.locations.length})`],
              ["contacts", "Contacts"],
              ["ai-helpers", "AI helpers"],
            ].map(([id, label]) => (
              <a key={id} href={`#${id}`} className="chip text-xs">
                {label}
              </a>
            ))}
          </nav>

          <Section id="summary" title="Summary (official text)">
            {trial.briefSummary ? (
              <Paragraphs text={trial.briefSummary} />
            ) : (
              <p className="text-muted">No summary was provided.</p>
            )}
            {trial.conditions.length > 0 ? (
              <div className="mt-5">
                <h3 className="text-sm font-bold text-muted uppercase">Conditions</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {trial.conditions.map((c) => (
                    <li
                      key={c}
                      className="rounded-full bg-sky-soft px-3 py-1 text-sm font-semibold text-primary"
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {trial.detailedDescription ? (
              <details className="mt-5 rounded-2xl border border-line/25 p-4">
                <summary className="cursor-pointer font-semibold">Detailed description</summary>
                <div className="mt-3">
                  <Paragraphs text={trial.detailedDescription} />
                </div>
              </details>
            ) : null}
          </Section>

          <Section id="eligibility" title="Eligibility (official text)">
            <p className="mb-4 rounded-2xl bg-sun-soft px-4 py-3 text-sm font-semibold text-ink">
              Only the study team decides eligibility. These criteria are as published by the study.
            </p>
            <EligibilitySection text={trial.eligibilityText} assessments={assessments} />
          </Section>

          <Section id="treatments" title="What is being tested">
            {trial.interventions.length > 0 ? (
              <ul className="grid gap-3">
                {trial.interventions.map((i, k) => (
                  <li key={`${i.name}-${k}`} className="card-flat p-4">
                    <p className="text-xs font-bold tracking-wide text-pop-ink uppercase">
                      {interventionTypeLabel(i.type)}
                    </p>
                    <p className="mt-0.5 font-display font-bold">{i.name}</p>
                    {i.description ? (
                      <p className="mt-1 text-sm leading-relaxed text-muted">{i.description}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">
                No interventions are listed (common for observational studies).
              </p>
            )}
            {trial.arms.length > 0 ? (
              <details className="mt-4 rounded-2xl border border-line/25 p-4">
                <summary className="cursor-pointer font-semibold">
                  Study groups ({trial.arms.length})
                </summary>
                <ul className="mt-3 space-y-3">
                  {trial.arms.map((a, k) => (
                    <li key={`${a.label}-${k}`} className="text-sm">
                      <p className="font-semibold">
                        {a.label}
                        {a.type ? (
                          <span className="font-normal text-muted"> · {humanizeEnum(a.type)}</span>
                        ) : null}
                      </p>
                      {a.description ? <p className="mt-0.5 text-muted">{a.description}</p> : null}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
            {trial.primaryOutcomes.length > 0 ? (
              <details className="mt-3 rounded-2xl border border-line/25 p-4">
                <summary className="cursor-pointer font-semibold">
                  What the study measures ({trial.primaryOutcomes.length})
                </summary>
                <ul className="mt-3 space-y-2 text-sm">
                  {trial.primaryOutcomes.map((o, k) => (
                    <li key={k}>
                      <span className="font-semibold">{o.measure}</span>
                      {o.timeFrame ? <span className="text-muted"> · {o.timeFrame}</span> : null}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </Section>

          <Section id="locations" title="Locations">
            <LocationsSection locations={trial.locations} />
          </Section>

          <Section id="contacts" title="Contacts (as published)">
            {trial.centralContacts.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {trial.centralContacts.map((c, k) => (
                  <li key={k} className="card-flat p-4">
                    <ContactLines contact={c} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">
                No central contact is listed. Use the site contacts above or the official record.
              </p>
            )}
            {trial.officials.length > 0 ? (
              <p className="mt-4 text-sm text-muted">
                Study leadership:{" "}
                {trial.officials
                  .map((o) => [o.name, o.affiliation].filter(Boolean).join(", "))
                  .join("; ")}
              </p>
            ) : null}
            <p className="mt-4 text-sm">
              <a
                href={official}
                target="_blank"
                rel="noreferrer"
                className="link inline-flex items-center gap-1"
              >
                <FileText aria-hidden className="size-4" /> Read the full official record on
                ClinicalTrials.gov
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </p>
          </Section>
        </div>

        <aside className="min-w-0 space-y-6" aria-label="Key facts and AI helpers">
          <section aria-labelledby="facts-h" className="card p-5">
            <h2 id="facts-h" className="text-lg">
              Key facts
            </h2>
            <div className="mt-4">
              <Facts trial={trial} />
            </div>
          </section>
          <div id="ai-helpers" className="scroll-mt-24">
            <AiPanel trial={trial} onAssessments={setAssessments} />
          </div>
          <Disclaimer />
        </aside>
      </div>
    </article>
  );
}

export function TrialView() {
  const params = useSearchParams();
  const id = params.get("id")?.trim().toUpperCase() ?? null;
  const state = useTrial(id);

  if (state.status === "loading") return <TrialSkeleton />;
  if (state.status === "error") {
    return (
      <div className="container-page py-16">
        <div role="alert" className="card mx-auto max-w-xl p-8 text-center">
          <h1 className="text-2xl">
            {state.notFound ? "Study not found" : "Couldn't load this study"}
          </h1>
          <p className="mt-2 text-muted">{state.message}</p>
          <Link href="/search" className="btn btn-primary mt-6">
            Search trials
          </Link>
        </div>
      </div>
    );
  }
  return <TrialDetailView trial={state.trial} />;
}
