"use client";

import { Columns3, HardDrive, Trash2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { Switch } from "@/components/ui/Switch";
import { NctPill, PhaseBadge, StatusBadge } from "@/components/ui/StatusBadge";
import { trialHref } from "@/features/search/ResultCard";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { MAX_COMPARE, useSavedStore } from "@/stores/savedStore";
import { useSettingsStore } from "@/stores/settingsStore";

export function SaveToDeviceSetting() {
  const saveToDevice = useSettingsStore((s) => s.saveToDevice);
  const setSaveToDevice = useSettingsStore((s) => s.setSaveToDevice);
  const setPersist = useSavedStore((s) => s.setPersist);
  const clear = useSavedStore((s) => s.clear);
  const count = useSavedStore((s) => s.trials.length);
  return (
    <div className="card space-y-4 p-5">
      <Switch
        checked={saveToDevice}
        onChange={(value) => {
          setSaveToDevice(value);
          void setPersist(value).then(() =>
            toast(
              value
                ? "Saved trials will be kept on this device."
                : "Saved trials were removed from this device's storage.",
            ),
          );
        }}
        label={
          <span className="inline-flex items-center gap-2">
            <HardDrive aria-hidden className="size-4 text-primary" /> Save to this device
          </span>
        }
        description="Off by default. When on, your shortlist (public trial details only) is kept in this browser's storage so it survives closing the tab. Nothing is sent anywhere."
      />
      <button
        type="button"
        className="btn btn-outline btn-sm text-danger"
        disabled={count === 0 && !saveToDevice}
        onClick={() => {
          void clear().then(() =>
            toast.success("All saved trials deleted from memory and this device."),
          );
        }}
      >
        <Trash2 aria-hidden className="size-4" /> Delete all saved trials
      </button>
    </div>
  );
}

export function SavedView() {
  const trials = useSavedStore((s) => s.trials);
  const compare = useSavedStore((s) => s.compare);
  const remove = useSavedStore((s) => s.remove);
  const toggleCompare = useSavedStore((s) => s.toggleCompare);
  const persist = useSavedStore((s) => s.persist);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p className="mr-auto text-sm text-muted">
            {trials.length} saved ·{" "}
            {persist ? "kept on this device" : "in memory only (cleared when you close the tab)"}
          </p>
          <Link
            href="/compare"
            className={cn(
              "btn btn-primary btn-sm",
              compare.length < 2 && "pointer-events-none opacity-50",
            )}
            aria-disabled={compare.length < 2}
          >
            <Columns3 aria-hidden className="size-4" /> Compare{" "}
            {compare.length > 0 ? `(${compare.length})` : ""}
          </Link>
        </div>
        {trials.length === 0 ? (
          <div className="card p-8 text-center">
            <h2 className="text-2xl">No saved trials yet</h2>
            <p className="mt-2 text-muted">Press Save on any trial to add it to your shortlist.</p>
            <Link href="/search" className="btn btn-primary mt-6">
              Find trials
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3">
            {trials.map((t) => {
              const inCompare = compare.includes(t.nctId);
              return (
                <li key={t.nctId} className="card p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={t.status} />
                    <PhaseBadge phases={t.phases} />
                    <NctPill id={t.nctId} className="ml-auto" />
                  </div>
                  <h2 className="mt-3 text-lg leading-snug">
                    <Link
                      href={trialHref(t.nctId)}
                      className="text-ink hover:text-primary hover:underline"
                    >
                      {t.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {t.conditions.slice(0, 3).join(" · ")}
                    {t.sponsor ? ` · ${t.sponsor}` : ""} · saved{" "}
                    {formatDate(t.savedAt.slice(0, 10))}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={inCompare}
                      className={cn("btn btn-sm", inCompare ? "btn-primary" : "btn-outline")}
                      onClick={() => {
                        if (!toggleCompare(t.nctId))
                          toast(`You can compare up to ${MAX_COMPARE} trials.`);
                      }}
                    >
                      <Columns3 aria-hidden className="size-4" />{" "}
                      {inCompare ? "Comparing" : "Compare"}
                    </button>
                    <Link href={`/doctor?id=${t.nctId}`} className="btn btn-outline btn-sm">
                      For my doctor
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => remove(t.nctId)}
                    >
                      <Trash2 aria-hidden className="size-4" /> Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <aside aria-label="Storage" className="space-y-4">
        <SaveToDeviceSetting />
      </aside>
    </div>
  );
}
