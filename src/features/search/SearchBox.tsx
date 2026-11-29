"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Loader2, LocateFixed, MapPin, ShieldCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { geocodePlace } from "@/lib/geo/geocode";
import { searchHref, type SearchState } from "@/lib/search/state";
import { cn } from "@/lib/utils/cn";
import { useLocationStore } from "@/stores/locationStore";

import { ConditionCombobox } from "./ConditionCombobox";
import { useDeviceLocation } from "./useDeviceLocation";

/**
 * Condition + place search. The place is resolved to coordinates before navigating, kept in
 * memory (`locationStore`) and never put in the URL; only the condition and filters are.
 */
export function SearchBox({
  initial,
  variant = "hero",
  onSearched,
}: {
  initial?: Partial<SearchState>;
  variant?: "hero" | "bar";
  onSearched?: () => void;
}) {
  const router = useRouter();
  const placeId = useId();
  const errorId = useId();
  const storedPlace = useLocationStore((s) => s.placeText);
  const origin = useLocationStore((s) => s.origin);
  const setOrigin = useLocationStore((s) => s.setOrigin);
  const setPlaceText = useLocationStore((s) => s.setPlaceText);
  const [cond, setCond] = useState(initial?.cond ?? "");
  const [place, setPlace] = useState(storedPlace);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const device = useDeviceLocation();
  const usingDevice = origin?.source === "device" && place.trim() === "";
  const hero = variant === "hero";

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    setError(null);
    const typed = place.trim();
    if (typed && (origin?.source !== "typed" || storedPlace !== typed)) {
      setBusy(true);
      try {
        const hit = await geocodePlace(typed);
        if (!hit) {
          setError(`We couldn't find "${typed}". Try a city name or a 5-digit ZIP code.`);
          return;
        }
        setOrigin({ point: hit.point, label: hit.label, source: "typed" });
      } catch {
        setError("The place lookup is unavailable right now. You can search without a location.");
        return;
      } finally {
        setBusy(false);
      }
    } else if (!typed && origin?.source === "typed") {
      setOrigin(null);
    }
    setPlaceText(typed);
    router.push(searchHref({ ...initial, cond: cond.trim() }));
    onSearched?.();
  };

  return (
    <div className="w-full">
      <form
        role="search"
        aria-label="Find clinical trials"
        onSubmit={(e) => void submit(e)}
        className={cn(
          "grid gap-2 rounded-[1.75rem] bg-surface p-2",
          hero
            ? "border-2 border-ink shadow-sticker-lg sm:grid-cols-[minmax(0,1fr)_auto] dark:border-line/60"
            : "border border-line/30 shadow-soft md:grid-cols-[1.35fr_1fr_auto]",
        )}
      >
        <div className={hero ? "sm:col-span-2" : undefined}>
          <ConditionCombobox
            value={cond}
            onChange={setCond}
            inputClassName="border-transparent bg-surface-2/70 focus:bg-surface"
          />
        </div>
        <div className="relative">
          <label htmlFor={placeId} className="sr-only">
            City or ZIP code (optional)
          </label>
          <MapPin
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-pop-ink"
          />
          <input
            id={placeId}
            type="text"
            inputMode="text"
            autoComplete="off"
            placeholder={usingDevice ? "Using your location" : "City or ZIP (optional)"}
            value={place}
            maxLength={120}
            onChange={(e) => setPlace(e.target.value)}
            aria-describedby={error ? errorId : undefined}
            aria-invalid={error ? true : undefined}
            className="input h-14 border-transparent bg-surface-2/70 pr-12 pl-12 text-base font-medium focus:bg-surface"
          />
          <button
            type="button"
            onClick={usingDevice ? () => setOrigin(null) : device.ask}
            className={cn(
              "absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-xl transition-colors",
              usingDevice
                ? "bg-sun text-sun-ink"
                : "text-muted hover:bg-sky-soft hover:text-primary",
            )}
            aria-label={usingDevice ? "Stop using my location" : "Use my location"}
            title={usingDevice ? "Stop using my location" : "Use my location"}
          >
            {device.state === "locating" ? (
              <Loader2 aria-hidden className="size-5 animate-spin" />
            ) : usingDevice ? (
              <X aria-hidden className="size-5" />
            ) : (
              <LocateFixed aria-hidden className="size-5" />
            )}
          </button>
        </div>
        <button
          type="submit"
          className={cn("btn btn-primary h-14 rounded-2xl px-7 text-base", busy && "opacity-80")}
          disabled={busy}
        >
          {busy ? <Loader2 aria-hidden className="size-5 animate-spin" /> : null}
          Find trials
          {busy ? null : <ArrowRight aria-hidden className="size-5" />}
        </button>
      </form>

      <div aria-live="polite" className="empty:hidden">
        {error ? (
          <p
            id={errorId}
            className="mt-3 rounded-xl bg-danger-soft px-4 py-2.5 text-sm font-semibold text-danger"
          >
            {error}
          </p>
        ) : null}
        {device.state === "denied" ? (
          <p className="mt-3 rounded-xl bg-warn-soft px-4 py-2.5 text-sm text-ink">
            Location permission was declined. You can type a city or ZIP code instead.
          </p>
        ) : null}
        {device.state === "unavailable" ? (
          <p className="mt-3 rounded-xl bg-warn-soft px-4 py-2.5 text-sm text-ink">
            Your location isn&apos;t available right now. Try typing a city or ZIP code.
          </p>
        ) : null}
      </div>

      <AnimatePresence>
        {device.state === "asking" ? (
          <motion.div
            role="dialog"
            aria-modal="false"
            aria-labelledby={`${placeId}-consent`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-3 rounded-2xl border border-ok/30 bg-ok-soft p-4 text-sm text-ink"
          >
            <p id={`${placeId}-consent`} className="flex items-center gap-2 font-bold">
              <ShieldCheck aria-hidden className="size-4 text-ok" /> Use your location?
            </p>
            <p className="mt-1.5 leading-relaxed">
              Your browser will ask for permission. Your position is rounded to about 1 km, used
              only to ask ClinicalTrials.gov for nearby trials and to show distances on this device.
              It is never saved, never put in links and never sent to an AI provider.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={device.confirm}>
                Use my location
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={device.cancel}>
                Not now
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
