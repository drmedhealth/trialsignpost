import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FileText,
  KeyRound,
  Languages,
  ListChecks,
  Lock,
  MapPinned,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

import { Reveal } from "@/components/motion/Reveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { FEATURED_CONDITIONS } from "@/lib/search/conditions";
import { searchHref } from "@/lib/search/state";

const STEPS = [
  {
    icon: Search,
    title: "Search",
    text: "Type a condition and, if you like, a city or ZIP. Filter by status, phase, age group and more.",
    tone: "bg-sky-soft text-primary",
  },
  {
    icon: MapPinned,
    title: "Compare nearby options",
    text: "See trials as a list or on a map, sorted by distance or by what was updated most recently.",
    tone: "bg-sun-soft text-sun-ink",
  },
  {
    icon: BookOpen,
    title: "Understand and ask",
    text: "Read the official record, get an optional plain-language version, and take a question list to the study team.",
    tone: "bg-pop-soft text-pop-ink",
  },
] as const;

const TONE: Record<(typeof FEATURED_CONDITIONS)[number]["tone"], string> = {
  pop: "bg-pop text-navy",
  sun: "bg-sun text-sun-ink",
  blue: "bg-primary text-primary-ink",
};

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="container-page pt-20">
      <Reveal>
        <p className="eyebrow">How it works</p>
        <h2 id="how-title" className="section-title mt-3">
          From <span className="mark-under">“where do I start?”</span> to a short list in minutes
        </h2>
      </Reveal>
      <ol className="mt-10 grid gap-5 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <Reveal as="li" key={step.title} delay={i * 0.08} className="card relative p-6">
            <span className="absolute top-5 right-5 font-display text-5xl font-extrabold text-ink/[0.06]">
              {i + 1}
            </span>
            <span className={`grid size-12 place-items-center rounded-2xl ${step.tone}`}>
              <step.icon aria-hidden className="size-6" />
            </span>
            <h3 className="mt-5 text-xl">{step.title}</h3>
            <p className="mt-2 leading-relaxed text-muted">{step.text}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

export function FeaturedConditions() {
  return (
    <section aria-labelledby="featured-title" className="container-page pt-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Start here</p>
          <h2 id="featured-title" className="section-title mt-3">
            Featured conditions
          </h2>
        </div>
        <Link href="/search" className="btn btn-outline">
          Search any condition <ArrowRight aria-hidden className="size-4" />
        </Link>
      </Reveal>
      <ul className="mt-8 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {FEATURED_CONDITIONS.map((c, i) => (
          <Reveal as="li" key={c.query} delay={(i % 4) * 0.06}>
            <TiltCard>
              <Link
                href={searchHref({ cond: c.query })}
                className="group card flex h-full items-center justify-between gap-3 p-5 transition-shadow hover:shadow-lift"
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`grid size-10 place-items-center rounded-xl font-display text-lg font-extrabold ${TONE[c.tone]}`}
                  >
                    {c.label.charAt(0)}
                  </span>
                  <span className="font-display text-[17px] font-bold text-ink">{c.label}</span>
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-5 text-muted transition-transform group-hover:translate-x-1 group-hover:text-primary"
                />
              </Link>
            </TiltCard>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

const PRIVACY_POINTS = [
  { icon: Lock, text: "No accounts, no cookies for tracking, no analytics, no ads." },
  {
    icon: MapPinned,
    text: "Your location stays in memory on this device and is never put in links.",
  },
  {
    icon: ShieldCheck,
    text: "Saved trials stay in memory unless you turn on “Save to this device”.",
  },
  {
    icon: KeyRound,
    text: "AI is optional, uses your own key, and the key is encrypted on this device.",
  },
] as const;

export function PrivacySection() {
  return (
    <section aria-labelledby="privacy-title" className="container-page pt-20">
      <div className="panel-navy rounded-4xl p-8 sm:p-12">
        <div aria-hidden className="dot-grid absolute inset-0 text-on-navy/[0.07]" />
        <div
          aria-hidden
          className="absolute -right-10 -bottom-16 size-56 rotate-12 rounded-[3rem] bg-pop/25"
        />
        <div className="relative grid gap-10 lg:grid-cols-2">
          <Reveal>
            <p className="inline-flex rounded-full bg-on-navy/10 px-3 py-1 text-xs font-bold tracking-[0.14em] text-sun uppercase">
              Privacy by design
            </p>
            <h2 id="privacy-title" className="mt-4 text-3xl text-on-navy sm:text-4xl">
              Designed to keep your information <span className="text-sun">on your device</span>
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-on-navy/85">
              TrialSignpost has no server and no database. Your browser talks directly to
              ClinicalTrials.gov, to the map tile service, and only if you choose, to your own AI
              provider.
            </p>
            <Link href="/privacy" className="btn btn-sun mt-6">
              Read the privacy model <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Reveal>
          <ul className="grid gap-3">
            {PRIVACY_POINTS.map((p, i) => (
              <Reveal
                as="li"
                key={p.text}
                delay={i * 0.07}
                className="flex items-start gap-3 rounded-2xl border border-on-navy/15 bg-on-navy/[0.06] p-4"
              >
                <p.icon aria-hidden className="mt-0.5 size-5 shrink-0 text-sun" />
                <span className="text-on-navy/90">{p.text}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const AI_FEATURES = [
  {
    icon: FileText,
    title: "Plain-language summary",
    text: "The summary and who can join, rewritten at about a 6th to 8th grade reading level.",
  },
  {
    icon: ClipboardList,
    title: "Questions to ask",
    text: "A checklist for the study team: costs, travel, placebo, time and what happens after.",
  },
  {
    icon: ListChecks,
    title: "Private pre-screen",
    text: "Answer a few questions and see which criteria might match. Only the study team decides.",
  },
  {
    icon: Languages,
    title: "12 languages",
    text: "Explanations in Spanish, Chinese, Hindi, Arabic and more, with the official text alongside.",
  },
] as const;

export function AiSection() {
  return (
    <section aria-labelledby="ai-title" className="container-page pt-20">
      <Reveal>
        <p className="eyebrow">
          <Sparkles aria-hidden className="size-3.5" /> Optional AI, your own key
        </p>
        <h2 id="ai-title" className="section-title mt-3">
          Understand the fine print
        </h2>
        <p className="section-sub">
          Everything works without AI. Add a key from Anthropic, OpenAI, Google Gemini or OpenRouter
          in Settings to unlock these helpers. AI text is always shown next to the official text and
          may contain mistakes.
        </p>
      </Reveal>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {AI_FEATURES.map((f, i) => (
          <Reveal as="li" key={f.title} delay={i * 0.06} className="card-sticker p-6">
            <f.icon aria-hidden className="size-7 text-primary" />
            <h3 className="mt-4 text-lg">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

const FAQ = [
  {
    q: "Is TrialSignpost free?",
    a: "Yes. It is free and open source under the MIT license. The optional AI features use your own provider key, so any AI cost is between you and your provider.",
  },
  {
    q: "Where does the trial information come from?",
    a: "From the official ClinicalTrials.gov API run by the U.S. National Library of Medicine. TrialSignpost shows the registry text as published and links to the official record. It is not affiliated with or endorsed by NIH or NLM.",
  },
  {
    q: "Can TrialSignpost tell me if I'm eligible?",
    a: "No. Only the study team can decide eligibility, usually after a screening visit. TrialSignpost can help you see which published criteria might apply so you can have a better conversation with your doctor and the study team.",
  },
  {
    q: "What is sent to the AI provider?",
    a: "Only the trial's public text and, for the optional pre-screen, the answers you choose to share. Never your location, your searches or your saved trials. The exact request is shown before you send it.",
  },
  {
    q: "Is anything saved?",
    a: "Not by default. Saved trials live in memory until you close the tab. If you turn on “Save to this device”, they are kept in your browser's storage and can be deleted with one click.",
  },
  {
    q: "Should I join a trial?",
    a: "That is a decision to make with your doctor and family. Read “How clinical trials work” for what to expect, your rights, and questions to ask.",
  },
] as const;

export function FaqSection() {
  return (
    <section aria-labelledby="faq-title" className="container-page pt-20">
      <Reveal>
        <p className="eyebrow">FAQ</p>
        <h2 id="faq-title" className="section-title mt-3">
          Questions, answered
        </h2>
      </Reveal>
      <div className="mt-8 grid gap-3 lg:grid-cols-2">
        {FAQ.map((item) => (
          <details
            key={item.q}
            className="group card p-0 [&_summary::-webkit-details-marker]:hidden"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-3xl p-5 font-display text-[17px] font-bold">
              {item.q}
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full bg-sky-soft text-lg text-primary transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="px-5 pb-5 leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
