"use client";

import { RotateCcw } from "lucide-react";
import { useId, useState } from "react";

import {
  AGE_GROUPS,
  AGE_GROUP_META,
  PHASES,
  PHASE_META,
  STATUS_META,
  STUDY_TYPES,
  STUDY_TYPE_META,
  type TrialStatus,
} from "@/lib/ctgov/labels";
import { DEFAULT_SEARCH, RADIUS_OPTIONS, type SearchState } from "@/lib/search/state";
import { cn } from "@/lib/utils/cn";

const STATUS_CHOICES: TrialStatus[] = [
  "RECRUITING",
  "NOT_YET_RECRUITING",
  "ENROLLING_BY_INVITATION",
  "ACTIVE_NOT_RECRUITING",
  "COMPLETED",
];

function Group({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-line/25 pt-4 first:border-t-0 first:pt-0">
      <legend className="mb-2.5 font-display text-sm font-bold text-ink">{legend}</legend>
      {children}
    </fieldset>
  );
}

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** Every filter is a native control so it works with keyboard and screen readers out of the box. */
export function Filters({
  state,
  onChange,
  hasOrigin,
}: {
  state: SearchState;
  onChange: (patch: Partial<SearchState>) => void;
  hasOrigin: boolean;
}) {
  const termId = useId();
  const radiusId = useId();
  const [term, setTerm] = useState(state.term);
  const [lastTerm, setLastTerm] = useState(state.term);
  if (lastTerm !== state.term) {
    setLastTerm(state.term);
    setTerm(state.term);
  }

  return (
    <div className="space-y-4">
      <Group legend="Recruitment status">
        <ul className="space-y-1.5">
          {STATUS_CHOICES.map((status) => (
            <li key={status}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm font-medium hover:bg-ink/[0.04]">
                <input
                  type="checkbox"
                  className="size-4 accent-[rgb(var(--c-primary))]"
                  checked={state.statuses.includes(status)}
                  onChange={() => onChange({ statuses: toggle(state.statuses, status) })}
                />
                <span className={cn("status", `status-${STATUS_META[status].tone}`)}>
                  {STATUS_META[status].label}
                </span>
              </label>
            </li>
          ))}
        </ul>
        {state.statuses.length === 0 ? (
          <p className="mt-2 text-xs text-muted">No status selected: showing every status.</p>
        ) : null}
      </Group>

      <Group legend="Distance">
        <label htmlFor={radiusId} className="sr-only">
          Search radius
        </label>
        <select
          id={radiusId}
          className="input py-2"
          value={state.radius}
          disabled={!hasOrigin}
          onChange={(e) => onChange({ radius: Number(e.target.value) })}
        >
          {RADIUS_OPTIONS.map((r) => (
            <option key={r} value={r}>
              Within {r} miles
            </option>
          ))}
        </select>
        {!hasOrigin ? (
          <p className="mt-2 text-xs text-muted">
            Add a city, ZIP or your location to use distance.
          </p>
        ) : null}
      </Group>

      <Group legend="Phase">
        <div className="flex flex-wrap gap-1.5">
          {PHASES.map((phase) => (
            <button
              key={phase}
              type="button"
              className="chip text-xs"
              aria-pressed={state.phases.includes(phase)}
              onClick={() => onChange({ phases: toggle(state.phases, phase) })}
            >
              {PHASE_META[phase].label}
            </button>
          ))}
        </div>
      </Group>

      <Group legend="Study type">
        <div className="space-y-1.5">
          {[null, ...STUDY_TYPES].map((type) => (
            <label
              key={type ?? "any"}
              className="flex cursor-pointer items-start gap-2.5 rounded-lg px-1 py-1 text-sm hover:bg-ink/[0.04]"
            >
              <input
                type="radio"
                name="study-type"
                className="mt-0.5 size-4 accent-[rgb(var(--c-primary))]"
                checked={state.studyType === type}
                onChange={() => onChange({ studyType: type })}
              />
              <span>
                <span className="font-semibold">
                  {type ? STUDY_TYPE_META[type].label : "Any type"}
                </span>
                {type ? (
                  <span className="block text-xs text-muted">{STUDY_TYPE_META[type].hint}</span>
                ) : null}
              </span>
            </label>
          ))}
        </div>
      </Group>

      <Group legend="Age group">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className="chip text-xs"
            aria-pressed={state.ageGroup === null}
            onClick={() => onChange({ ageGroup: null })}
          >
            Any age
          </button>
          {AGE_GROUPS.map((group) => (
            <button
              key={group}
              type="button"
              className="chip text-xs"
              aria-pressed={state.ageGroup === group}
              onClick={() => onChange({ ageGroup: state.ageGroup === group ? null : group })}
            >
              {AGE_GROUP_META[group].label} ({AGE_GROUP_META[group].range})
            </button>
          ))}
        </div>
      </Group>

      <Group legend="Sex">
        <div className="flex flex-wrap gap-1.5">
          {([null, "FEMALE", "MALE"] as const).map((sex) => (
            <button
              key={sex ?? "any"}
              type="button"
              className="chip text-xs"
              aria-pressed={state.sex === sex}
              onClick={() => onChange({ sex })}
            >
              {sex === null ? "Any" : sex === "FEMALE" ? "Female" : "Male"}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Studies open to all sexes are always included.</p>
      </Group>

      <Group legend="Other keywords">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onChange({ term: term.trim() });
          }}
          className="flex gap-2"
        >
          <label htmlFor={termId} className="sr-only">
            Other keywords, such as a drug or sponsor
          </label>
          <input
            id={termId}
            className="input py-2"
            placeholder="Drug, sponsor, NCT…"
            value={term}
            maxLength={200}
            onChange={(e) => setTerm(e.target.value)}
          />
          <button type="submit" className="btn btn-outline btn-sm">
            Apply
          </button>
        </form>
      </Group>

      <button
        type="button"
        className="btn btn-ghost btn-sm w-full"
        onClick={() =>
          onChange({
            statuses: [...DEFAULT_SEARCH.statuses],
            phases: [],
            studyType: null,
            sex: null,
            ageGroup: null,
            term: "",
            radius: DEFAULT_SEARCH.radius,
          })
        }
      >
        <RotateCcw aria-hidden className="size-4" /> Reset filters
      </button>
    </div>
  );
}
