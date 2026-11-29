import { Info, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { DISCLAIMER } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm font-semibold text-ink",
        className,
      )}
    >
      <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" />
      <span>{DISCLAIMER}</span>
    </p>
  );
}

/** Shown on every AI result. */
export function AiNotice({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border border-pop/35 bg-pop-soft px-4 py-3 text-sm text-ink",
        className,
      )}
    >
      <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-pop-ink" />
      <p>
        <strong>AI-written and may contain mistakes.</strong> Always check it against the official
        text. It cannot tell you whether you are eligible: only the study team decides eligibility.{" "}
        {children}
      </p>
    </div>
  );
}

export function PrivacyNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border border-ok/30 bg-ok-soft px-4 py-3 text-sm text-ink",
        className,
      )}
    >
      <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-ok" />
      <span>{children}</span>
    </p>
  );
}
