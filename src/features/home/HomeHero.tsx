"use client";

import { motion } from "framer-motion";
import { Lock, MapPin, Sparkles } from "lucide-react";
import Link from "next/link";

import { HeroVisual } from "@/features/hero/HeroVisual";
import { SearchBox } from "@/features/search/SearchBox";
import { useMotionOk } from "@/hooks/useMotionOk";
import { FEATURED_CONDITIONS } from "@/lib/search/conditions";
import { searchHref } from "@/lib/search/state";

const EASE = [0.16, 1, 0.3, 1] as const;

function Headline() {
  const ok = useMotionOk();
  const words = ["Find", "your", "way", "to", "clinical", "trials"];
  const text = "Find your way to clinical trials near you.";
  if (!ok) {
    return (
      <h1
        id="hero-title"
        className="font-display text-[2.5rem] leading-[1.04] font-extrabold tracking-[-0.035em] text-on-navy sm:text-6xl lg:text-[4rem]"
      >
        Find your way to clinical trials{" "}
        <span className="mark-under whitespace-nowrap text-on-navy">near you.</span>
      </h1>
    );
  }
  return (
    <motion.h1
      id="hero-title"
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } } }}
      className="font-display text-[2.5rem] leading-[1.04] font-extrabold tracking-[-0.035em] text-on-navy sm:text-6xl lg:text-[4rem]"
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <motion.span
            key={`${w}-${i}`}
            variants={{
              hidden: { opacity: 0, y: 26 },
              show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
            }}
            className="mr-[0.22em] inline-block"
          >
            {w}
          </motion.span>
        ))}
        <motion.span
          variants={{
            hidden: { opacity: 0, y: 26, rotate: -2 },
            show: { opacity: 1, y: 0, rotate: 0, transition: { duration: 0.8, ease: EASE } },
          }}
          className="mark-under inline-block whitespace-nowrap"
        >
          near you.
        </motion.span>
      </span>
    </motion.h1>
  );
}

function FloatBadge({
  className,
  delay,
  children,
}: {
  className: string;
  delay: number;
  children: React.ReactNode;
}) {
  const ok = useMotionOk();
  return (
    <motion.div
      initial={ok ? { opacity: 0, y: 18, scale: 0.94 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay, ease: EASE }}
      className={`absolute hidden sm:block ${className}`}
      aria-hidden="true"
    >
      <div className={ok ? "animate-bob" : undefined}>{children}</div>
    </motion.div>
  );
}

export function HomeHero() {
  return (
    <section aria-labelledby="hero-title" className="panel-navy">
      <div aria-hidden className="dot-grid absolute inset-0 text-on-navy/[0.08]" />
      <div
        aria-hidden
        className="absolute -top-28 -right-24 size-96 animate-bob-slow rounded-full bg-electric/25"
      />
      <div className="container-page relative grid items-center gap-10 pt-12 pb-16 lg:grid-cols-[1.15fr_0.85fr] lg:pt-16 lg:pb-24">
        <div className="min-w-0">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-on-navy/10 px-3 py-1.5 text-xs font-bold tracking-[0.12em] text-sun uppercase">
            <span aria-hidden className="size-2 rounded-full bg-ok" />
            Live from ClinicalTrials.gov
          </p>
          <Headline />
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-on-navy/85">
            Search every study on ClinicalTrials.gov by condition and place, see them on a map, and
            read each one in plain language. Free, open source and designed to keep your information
            on your device.
          </p>
          <div className="mt-8 max-w-3xl">
            <SearchBox variant="hero" />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-on-navy/70">Popular:</span>
            {FEATURED_CONDITIONS.slice(0, 4).map((c) => (
              <Link
                key={c.query}
                href={searchHref({ cond: c.query })}
                className="rounded-full border border-on-navy/25 px-3 py-1 text-sm font-semibold text-on-navy transition hover:-translate-y-px hover:border-sun hover:text-sun"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="relative hidden min-[420px]:block">
          <HeroVisual />
          <FloatBadge className="top-6 -left-2" delay={0.5}>
            <span className="flex items-center gap-2 rounded-full bg-sun px-3.5 py-2 text-[13px] font-bold text-sun-ink shadow-lift">
              <MapPin className="size-4" /> 12 sites within 25 mi
            </span>
          </FloatBadge>
          <FloatBadge className="right-0 bottom-16" delay={0.7}>
            <span className="flex items-center gap-2 rounded-full bg-pop px-3.5 py-2 text-[13px] font-bold text-navy shadow-lift">
              <Sparkles className="size-4" /> Plain-language summary
            </span>
          </FloatBadge>
          <FloatBadge className="bottom-2 left-6" delay={0.9}>
            <span className="flex items-center gap-2 rounded-full border border-on-navy/20 bg-navy px-3.5 py-2 text-[13px] font-bold text-on-navy shadow-lift">
              <Lock className="size-4 text-sun" /> Stays on your device
            </span>
          </FloatBadge>
        </div>
      </div>
    </section>
  );
}
