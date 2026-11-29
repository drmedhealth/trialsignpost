"use client";

import { useEffect, useState } from "react";

import { CountUp } from "@/components/motion/CountUp";
import { getRegistryStats, type RegistryStats as Stats } from "@/lib/ctgov/client";

/** Conservative fallbacks if the live API can't be reached. */
const FALLBACK: Stats = { totalStudies: 600_000, recruiting: 60_000 };

export function RegistryStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    getRegistryStats({ signal: controller.signal })
      .then(setStats)
      .catch(() => setStats(FALLBACK));
    return () => controller.abort();
  }, []);

  const items = [
    {
      value: stats?.totalStudies ?? null,
      label: "studies on ClinicalTrials.gov",
      tone: "bg-sky-soft text-primary",
    },
    {
      value: stats?.recruiting ?? null,
      label: "recruiting right now",
      tone: "bg-ok-soft text-ok",
    },
    { value: 4, label: "AI providers supported (optional)", tone: "bg-pop-soft text-pop-ink" },
    { value: 0, label: "accounts, trackers or ads", tone: "bg-sun-soft text-sun-ink" },
  ];

  return (
    <section aria-label="TrialSignpost in numbers" className="container-page relative z-10 -mt-10">
      <ul className="grid grid-cols-2 gap-3 rounded-3xl border-2 border-ink bg-surface p-3 shadow-sticker lg:grid-cols-4 dark:border-line/60">
        {items.map((item) => (
          <li key={item.label} className={`rounded-2xl px-4 py-4 ${item.tone}`}>
            <p className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {item.value === null ? (
                <span
                  className="skeleton inline-block h-9 w-28 align-middle"
                  aria-label="Loading"
                />
              ) : (
                <CountUp value={item.value} suffix={item.value >= 1000 ? "+" : ""} />
              )}
            </p>
            <p className="mt-1 text-sm font-semibold text-ink/80">{item.label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
