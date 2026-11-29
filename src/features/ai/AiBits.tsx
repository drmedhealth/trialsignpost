"use client";

import { AlertTriangle, Eye, KeyRound, Loader2, Square } from "lucide-react";
import Link from "next/link";

import { PROVIDER_META } from "@/lib/ai/registry";
import type { ChatMessage } from "@/lib/ai/types";
import type { ErrorInfo } from "@/lib/ai/errors";
import { REMOVED_NOTE } from "@/lib/ai/guard";
import { useSettingsStore } from "@/stores/settingsStore";

export function NeedsKey() {
  return (
    <div className="rounded-2xl border-2 border-dashed border-primary/35 bg-sky-soft/60 p-5 text-center">
      <KeyRound aria-hidden className="mx-auto size-7 text-primary" />
      <p className="mt-2 font-display font-bold">Add your own AI key to use this</p>
      <p className="mt-1 text-sm text-muted">
        Everything else works without AI. Keys are encrypted on this device and sent only to the
        provider you choose.
      </p>
      <Link href="/settings" className="btn btn-primary btn-sm mt-4">
        Open Settings
      </Link>
    </div>
  );
}

/** Exactly what will be sent, before it is sent. */
export function WhatIsSent({
  system,
  messages,
}: {
  system: string;
  messages: readonly ChatMessage[];
}) {
  const provider = useSettingsStore((s) => PROVIDER_META[s.activeProvider]);
  const model = useSettingsStore((s) => s.providers[s.activeProvider].model);
  return (
    <details className="group rounded-2xl border border-line/30 bg-surface-2/60 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl px-4 py-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <Eye aria-hidden className="size-4 text-primary" />
        What is sent to {provider.label}?
        <span className="ml-auto text-xs font-normal text-muted group-open:hidden">Show</span>
      </summary>
      <div className="space-y-2 px-4 pb-4">
        <p className="text-muted">
          Sent directly from your browser to <code className="font-mono">{provider.endpoint}</code>{" "}
          (model <code className="font-mono">{model}</code>): this trial&apos;s public registry text
          {messages.some((m) => m.text.includes("<shared_answers>"))
            ? " and the answers you chose to share"
            : ""}
          . Never your location, searches or saved trials.
        </p>
        <pre className="max-h-72 overflow-auto rounded-xl bg-navy p-3 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap text-on-navy">
          {`SYSTEM\n${system}\n\n${messages.map((m) => `${m.role.toUpperCase()}\n${m.text}`).join("\n\n")}`}
        </pre>
      </div>
    </details>
  );
}

export function Running({ label, onCancel }: { label: string; onCancel: () => void }) {
  return (
    <div className="space-y-3" aria-busy="true">
      <p className="flex items-center gap-2 text-sm font-semibold text-primary">
        <Loader2 aria-hidden className="size-4 animate-spin" />
        {label}
        <button type="button" onClick={onCancel} className="btn btn-ghost btn-sm ml-auto">
          <Square aria-hidden className="size-3.5" /> Stop
        </button>
      </p>
      <div className="skeleton h-4 w-11/12" />
      <div className="skeleton h-4 w-4/5" />
      <div className="skeleton h-4 w-2/3" />
    </div>
  );
}

export function AiError({ error, onRetry }: { error: ErrorInfo; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm">
      <p className="flex items-start gap-2 font-bold text-danger">
        <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
        {error.message}
      </p>
      {error.hint ? <p className="mt-1.5 text-ink">{error.hint}</p> : null}
      <button type="button" className="btn btn-outline btn-sm mt-3" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function RemovedNotice({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <p className="rounded-xl bg-warn-soft px-3 py-2 text-xs text-ink">
      {count} sentence{count === 1 ? " was" : "s were"} removed because{" "}
      {count === 1 ? "it" : "they"} made a claim about eligibility or treatment.
    </p>
  );
}

/** Renders text, styling the guard's replacement note so it reads as a notice. */
export function GuardedText({ text }: { text: string }) {
  if (!text.includes(REMOVED_NOTE)) return text;
  return (
    <>
      {text.split(REMOVED_NOTE).map((part, i, all) => (
        <span key={i}>
          {part}
          {i < all.length - 1 ? <em className="text-warn not-italic">[Removed claim]</em> : null}
        </span>
      ))}
    </>
  );
}
