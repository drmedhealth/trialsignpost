import { STATUS_META, phaseLabel, type TrialPhase, type TrialStatus } from "@/lib/ctgov/labels";
import { cn } from "@/lib/utils/cn";

/** Recruitment status. The colour is decorative; the text label always carries the meaning. */
export function StatusBadge({ status, className }: { status: TrialStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span className={cn("status", `status-${meta.tone}`, className)} title={meta.hint}>
      {meta.label}
    </span>
  );
}

export function PhaseBadge({ phases }: { phases: readonly TrialPhase[] }) {
  return (
    <span className="inline-flex items-center rounded-full border border-line/40 bg-surface-2 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-ink">
      {phaseLabel(phases)}
    </span>
  );
}

export function NctPill({ id, className }: { id: string; className?: string }) {
  return (
    <span className={cn("nct-pill", className)} translate="no">
      {id}
    </span>
  );
}
