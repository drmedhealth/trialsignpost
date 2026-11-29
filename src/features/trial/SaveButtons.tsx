"use client";

import { Bookmark, BookmarkCheck, Columns3 } from "lucide-react";
import { toast } from "sonner";

import type { TrialSummary } from "@/lib/ctgov/types";
import { cn } from "@/lib/utils/cn";
import { MAX_COMPARE, useSavedStore } from "@/stores/savedStore";

export function SaveButton({ trial, compact = false }: { trial: TrialSummary; compact?: boolean }) {
  const saved = useSavedStore((s) => s.trials.some((t) => t.nctId === trial.nctId));
  const toggle = useSavedStore((s) => s.toggle);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => {
        toggle(trial);
        toast(saved ? "Removed from saved trials" : "Saved to your shortlist");
      }}
      className={cn("btn btn-sm", saved ? "btn-sun" : "btn-outline", compact && "btn-icon size-9")}
      aria-label={
        compact ? (saved ? `Remove ${trial.nctId} from saved` : `Save ${trial.nctId}`) : undefined
      }
      title={saved ? "Saved" : "Save"}
    >
      {saved ? (
        <BookmarkCheck aria-hidden className="size-4" />
      ) : (
        <Bookmark aria-hidden className="size-4" />
      )}
      {compact ? null : saved ? "Saved" : "Save"}
    </button>
  );
}

export function CompareToggle({ trial }: { trial: TrialSummary }) {
  const inCompare = useSavedStore((s) => s.compare.includes(trial.nctId));
  const saved = useSavedStore((s) => s.trials.some((t) => t.nctId === trial.nctId));
  const toggleCompare = useSavedStore((s) => s.toggleCompare);
  const toggleSaved = useSavedStore((s) => s.toggle);
  return (
    <button
      type="button"
      aria-pressed={inCompare}
      onClick={() => {
        // Comparing a trial also shortlists it, so the compare page can list it.
        if (!inCompare && !saved) toggleSaved(trial);
        const ok = toggleCompare(trial.nctId);
        if (!ok) toast(`You can compare up to ${MAX_COMPARE} trials at a time.`);
        else toast(inCompare ? "Removed from compare" : "Added to compare");
      }}
      className={cn("btn btn-sm", inCompare ? "btn-primary" : "btn-outline")}
    >
      <Columns3 aria-hidden className="size-4" />
      {inCompare ? "Comparing" : "Compare"}
    </button>
  );
}
