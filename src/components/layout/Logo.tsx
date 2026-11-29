import { cn } from "@/lib/utils/cn";

/**
 * The TrialSignpost mark: a signpost on a navy tile (a sibling of SignpostCare's "pointing the
 * way" motif) with a blue arrow, a sunshine arrow and a pink "trial node" at the top.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9 shrink-0", className)} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="rgb(var(--c-navy))" />
      <rect x="18.4" y="9" width="3.2" height="23.5" rx="1.6" fill="rgb(var(--c-on-navy))" />
      <path
        d="M9 12.2h17.6l4.4 3.6-4.4 3.6H9a1 1 0 0 1-1-1v-5.2a1 1 0 0 1 1-1Z"
        fill="rgb(var(--c-electric))"
      />
      <path
        d="M31 21.2H13.4L9 24.8l4.4 3.6H31a1 1 0 0 0 1-1v-5.2a1 1 0 0 0-1-1Z"
        fill="rgb(var(--c-sun))"
      />
      <circle cx="20" cy="6.6" r="2.6" fill="rgb(var(--c-pop))" />
      <rect
        x="14.5"
        y="31.4"
        width="11"
        height="2.6"
        rx="1.3"
        fill="rgb(var(--c-on-navy))"
        opacity="0.5"
      />
    </svg>
  );
}

export function Logo({ compact = false, onNavy = false }: { compact?: boolean; onNavy?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span
        className={cn(
          "font-display text-[1.2rem] leading-none font-extrabold tracking-tight",
          compact && "max-[360px]:sr-only",
        )}
      >
        <span className={onNavy ? "text-on-navy" : "text-ink"}>Trial</span>
        <span className={onNavy ? "text-sun" : "text-primary"}>Signpost</span>
      </span>
    </span>
  );
}
