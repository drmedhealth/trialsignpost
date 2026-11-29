"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Link2, List, Map as MapIcon, SlidersHorizontal, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { Disclaimer } from "@/components/ui/Notices";
import { useMotionOk } from "@/hooks/useMotionOk";
import { CtgovError, searchTrials } from "@/lib/ctgov/client";
import { placeLabel, rankTrials } from "@/lib/ctgov/rank";
import type { SearchPage, TrialSummary } from "@/lib/ctgov/types";
import {
  SORTS,
  SORT_LABEL,
  activeFilterCount,
  searchStateFromParams,
  searchStateToParams,
  type SearchSort,
  type SearchState,
} from "@/lib/search/state";
import { plural } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { useLocationStore } from "@/stores/locationStore";

import { Filters } from "./Filters";
import { ResultCard, ResultSkeleton } from "./ResultCard";
import { SearchBox } from "./SearchBox";
import type { MapPin } from "./TrialMap";
import { fanOut } from "@/lib/geo/fanOut";

const TrialMap = dynamic(() => import("./TrialMap").then((m) => m.TrialMap), {
  ssr: false,
  loading: () => <div aria-hidden className="skeleton h-full min-h-[320px] rounded-3xl" />,
});

type Status =
  { kind: "idle" } | { kind: "loading" } | { kind: "ready" } | { kind: "error"; message: string };

interface Results {
  key: string;
  trials: TrialSummary[];
  totalCount: number | null;
  nextPageToken: string | null;
}

export function SearchView() {
  const router = useRouter();
  const params = useSearchParams();
  const paramsKey = params.toString();
  const state = useMemo(() => searchStateFromParams(new URLSearchParams(paramsKey)), [paramsKey]);
  const origin = useLocationStore((s) => s.origin);
  const motionOk = useMotionOk();
  const filtersId = useId();

  const [results, setResults] = useState<Results | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "map">("list");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const originKey = origin ? `${origin.point.lat},${origin.point.lon}` : "none";
  const requestKey = `${paramsKey}|${originKey}`;
  const hasQuery = Boolean(state.cond || state.term || origin);

  const update = useCallback(
    (patch: Partial<SearchState>) => {
      const next = searchStateToParams({ ...state, ...patch }).toString();
      router.replace(next ? `/search?${next}` : "/search", { scroll: false });
    },
    [router, state],
  );

  useEffect(() => {
    if (!hasQuery) return;
    const controller = new AbortController();
    // Showing the loading state for a new request is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus({ kind: "loading" });
    searchTrials({ state, origin: origin?.point ?? null, signal: controller.signal })
      .then((page: SearchPage) => {
        setResults({ key: requestKey, ...page });
        setStatus({ kind: "ready" });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setStatus({
          kind: "error",
          message:
            error instanceof CtgovError
              ? error.message
              : "Something went wrong loading trials. Please try again.",
        });
      });
    return () => controller.abort();
  }, [requestKey, hasQuery, state, origin, attempt]);

  const loadMore = async () => {
    if (!results?.nextPageToken) return;
    setLoadingMore(true);
    try {
      const page = await searchTrials({
        state,
        origin: origin?.point ?? null,
        pageToken: results.nextPageToken,
      });
      setResults((prev) =>
        prev
          ? { ...prev, trials: [...prev.trials, ...page.trials], nextPageToken: page.nextPageToken }
          : prev,
      );
    } catch (error) {
      toast.error(error instanceof CtgovError ? error.message : "Couldn't load more trials.");
    } finally {
      setLoadingMore(false);
    }
  };

  const current = results && results.key === requestKey ? results : null;
  const ranked = useMemo(
    () => (current ? rankTrials(current.trials, origin?.point ?? null, state.sort) : []),
    [current, origin, state.sort],
  );
  const pins = useMemo<MapPin[]>(
    () =>
      fanOut(
        ranked.flatMap((r, i) => {
          const site = r.nearestSite ?? r.trial.locations.find((l) => l.point);
          if (!site?.point) return [];
          return [
            {
              id: r.trial.nctId,
              label: String(i + 1),
              title: `${i + 1}: ${r.trial.title}, ${placeLabel(site)}`,
              point: site.point,
            },
          ];
        }),
      ),
    [ranked],
  );

  const share = async () => {
    const url = `${window.location.origin}/search${paramsKey ? `?${paramsKey}` : ""}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied. It includes your condition and filters, never your location.");
    } catch {
      toast.error("Couldn't copy the link. You can copy it from the address bar.");
    }
  };

  const filterCount = activeFilterCount(state);
  const loading = status.kind === "loading";
  const announcement =
    status.kind === "ready" && current
      ? `${current.totalCount === null ? plural(ranked.length, "trial") : plural(current.totalCount, "trial")} found${origin ? ` near ${origin.label}` : ""}.`
      : status.kind === "error"
        ? status.message
        : loading
          ? "Searching ClinicalTrials.gov…"
          : "";

  const scrollToCard = (id: string) => {
    setActiveId(id);
    setView("list");
    requestAnimationFrame(() => {
      const el = document.getElementById(`card-${id}`);
      el?.scrollIntoView({ block: "center", behavior: motionOk ? "smooth" : "auto" });
      el?.querySelector<HTMLAnchorElement>("h3 a")?.focus({ preventScroll: true });
    });
  };

  return (
    <div className="pb-8">
      <section className="border-b border-line/25 bg-surface/60">
        <div className="container-page py-6">
          <h1 className="sr-only">Search clinical trials</h1>
          <SearchBox key={state.cond} variant="bar" initial={state} />
          {origin ? (
            <p className="mt-3 text-sm text-muted">
              Showing trials with a site within{" "}
              <strong className="text-ink">{state.radius} miles</strong> of{" "}
              <strong className="text-ink">{origin.label}</strong>. Your location stays on this
              device.
            </p>
          ) : null}
        </div>
      </section>

      <div className="container-page grid gap-6 pt-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Filters: sidebar on desktop, disclosure on mobile */}
        <aside aria-label="Filters" className="lg:sticky lg:top-20 lg:self-start">
          <button
            type="button"
            className="btn btn-outline w-full lg:hidden"
            aria-expanded={filtersOpen}
            aria-controls={filtersId}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            {filtersOpen ? (
              <X aria-hidden className="size-4" />
            ) : (
              <SlidersHorizontal aria-hidden className="size-4" />
            )}
            Filters{filterCount > 0 ? ` (${filterCount})` : ""}
          </button>
          <div
            id={filtersId}
            className={cn(
              "card mt-3 p-5 lg:mt-0 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto",
              filtersOpen ? "block" : "hidden",
            )}
          >
            <Filters state={state} onChange={update} hasOrigin={origin !== null} />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <p className="mr-auto font-display text-lg font-bold" aria-hidden="true">
              {status.kind === "ready" && current ? (
                <>
                  {current.totalCount === null
                    ? ranked.length
                    : current.totalCount.toLocaleString("en-US")}{" "}
                  <span className="text-muted">
                    {(current.totalCount ?? ranked.length) === 1 ? "trial" : "trials"}
                  </span>
                </>
              ) : loading ? (
                <span className="text-muted">Searching…</span>
              ) : null}
            </p>
            <label className="flex items-center gap-2 text-sm font-semibold">
              Sort
              <select
                className="input w-auto py-2"
                value={state.sort}
                onChange={(e) => update({ sort: e.target.value as SearchSort })}
              >
                {SORTS.map((s) => (
                  <option key={s} value={s} disabled={s === "distance" && !origin}>
                    {SORT_LABEL[s]}
                    {s === "distance" && !origin ? " (add a location)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <div
              className="flex rounded-full border border-line/40 bg-surface p-1 xl:hidden"
              role="group"
              aria-label="Results view"
            >
              <button
                type="button"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
                className={cn("btn btn-sm", view === "list" ? "btn-primary" : "btn-ghost")}
              >
                <List aria-hidden className="size-4" /> List
              </button>
              <button
                type="button"
                aria-pressed={view === "map"}
                onClick={() => setView("map")}
                className={cn("btn btn-sm", view === "map" ? "btn-primary" : "btn-ghost")}
              >
                <MapIcon aria-hidden className="size-4" /> Map
              </button>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void share()}>
              <Link2 aria-hidden className="size-4" /> Share search
            </button>
          </div>

          <p aria-live="polite" role="status" className="sr-only">
            {announcement}
          </p>

          {!hasQuery ? (
            <div className="card mt-6 p-8 text-center">
              <p className="font-display text-xl font-bold">Start with a condition or a place</p>
              <p className="mt-2 text-muted">
                Type a condition such as “asthma”, add a city or ZIP code, or use your location.
              </p>
            </div>
          ) : null}

          {status.kind === "error" ? (
            <div
              role="alert"
              className="mt-6 rounded-3xl border border-danger/30 bg-danger-soft p-6"
            >
              <p className="font-bold text-danger">{status.message}</p>
              <button
                type="button"
                className="btn btn-outline btn-sm mt-3"
                onClick={() => setAttempt((n) => n + 1)}
              >
                Try again
              </button>
            </div>
          ) : null}

          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
            <div className={cn(view === "map" && "max-xl:hidden")}>
              {loading ? (
                <div className="grid gap-4" aria-hidden>
                  <ResultSkeleton />
                  <ResultSkeleton />
                  <ResultSkeleton />
                </div>
              ) : status.kind === "ready" && ranked.length === 0 ? (
                <div className="card p-8 text-center">
                  <p className="font-display text-xl font-bold">No trials match these filters</p>
                  <p className="mt-2 text-muted">
                    Try a broader condition, a larger distance, or include more recruitment
                    statuses.
                  </p>
                </div>
              ) : (
                <ol className="grid gap-4" aria-label="Trial results">
                  <AnimatePresence initial={motionOk}>
                    {ranked.map((r, i) => (
                      <motion.li
                        key={r.trial.nctId}
                        id={`card-${r.trial.nctId}`}
                        // Highlights the matching map pin (mouse and keyboard).
                        onPointerEnter={() => setActiveId(r.trial.nctId)}
                        onPointerLeave={() => setActiveId(null)}
                        onFocus={() => setActiveId(r.trial.nctId)}
                        initial={motionOk ? { opacity: 0, y: 18 } : false}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.45,
                          delay: Math.min(i % 20, 10) * 0.05,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        <ResultCard ranked={r} index={i} active={activeId === r.trial.nctId} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ol>
              )}
              {current?.nextPageToken && !loading ? (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => void loadMore()}
                    disabled={loadingMore}
                  >
                    {loadingMore ? "Loading…" : "Load more trials"}
                  </button>
                  {state.sort === "distance" ? (
                    <p className="mt-2 text-xs text-muted">
                      “Nearest first” sorts the trials loaded so far.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div
              className={cn(
                "xl:sticky xl:top-20 xl:self-start",
                view === "list" && "max-xl:hidden",
              )}
            >
              {hasQuery ? (
                <TrialMap
                  pins={pins}
                  origin={origin?.point ?? null}
                  activeId={activeId}
                  onSelect={scrollToCard}
                  className="h-[60dvh] min-h-[340px] xl:h-[calc(100dvh-7rem)]"
                />
              ) : null}
            </div>
          </div>
          <Disclaimer className="mt-8" />
        </div>
      </div>
    </div>
  );
}
