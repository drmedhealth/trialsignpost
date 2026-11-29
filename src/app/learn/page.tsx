import { ArrowRight, FlaskConical, HandHeart, Pill, Scale, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHero } from "@/components/layout/PageHero";
import { Reveal } from "@/components/motion/Reveal";
import { Disclaimer } from "@/components/ui/Notices";

export const metadata: Metadata = {
  title: "How clinical trials work",
  description:
    "Trial phases, informed consent, placebo, your rights and what to ask, explained in plain language.",
  alternates: { canonical: "/learn" },
};

const PHASES = [
  {
    phase: "Phase 1",
    people: "Often 20–80 people",
    text: "First tests in people. Checks safety, side effects and the right dose. Sometimes with healthy volunteers.",
    tone: "bg-sky-soft text-primary",
  },
  {
    phase: "Phase 2",
    people: "Often 100–300 people",
    text: "Looks at whether the treatment works for a condition, while keeping track of safety.",
    tone: "bg-sun-soft text-sun-ink",
  },
  {
    phase: "Phase 3",
    people: "Often hundreds to thousands",
    text: "Compares the new treatment with the usual treatment or a placebo in larger groups.",
    tone: "bg-pop-soft text-pop-ink",
  },
  {
    phase: "Phase 4",
    people: "After approval",
    text: "Studies a treatment already on the market to learn more about long-term benefits and risks.",
    tone: "bg-ok-soft text-ok",
  },
] as const;

const TOPICS = [
  {
    icon: FlaskConical,
    title: "Interventional vs observational",
    text: "Interventional studies assign a treatment, device or behaviour and measure what happens. Observational studies only watch and measure; nobody is assigned a treatment.",
  },
  {
    icon: Pill,
    title: "Placebo and randomisation",
    text: "A placebo looks like the real treatment but has no active ingredient. In a randomised study, chance (like a coin toss) decides which group you are in. In a blinded study you, and sometimes the team, don't know which group you are in. Studies for serious illnesses often compare a new treatment with the best usual treatment rather than with a placebo alone. Ask the study team.",
  },
  {
    icon: HandHeart,
    title: "Informed consent",
    text: "Before you join, the team must explain the purpose, procedures, risks, possible benefits and alternatives, and give you a consent form to read. Take it home, ask questions and talk to family and your doctor. Consent continues for the whole study: you will be told about new information.",
  },
  {
    icon: Scale,
    title: "Your rights",
    text: "Taking part is voluntary. You can say no, or leave at any time, without losing the regular care you are entitled to. You have a right to privacy and to know who to contact with concerns. An ethics board (IRB) reviews studies to protect participants.",
  },
  {
    icon: Users,
    title: "Eligibility",
    text: "Each study lists who can join (inclusion criteria) and who cannot (exclusion criteria), such as age, the type or stage of a condition, or past treatments. These protect participants and make results reliable. Only the study team can decide whether someone is eligible, usually after screening.",
  },
  {
    icon: ShieldCheck,
    title: "Costs and support",
    text: "Some studies cover the cost of the study treatment and tests, and some pay for travel or time. Your insurance may be billed for routine care. Always ask what you would have to pay, and what happens if you are harmed by taking part.",
  },
] as const;

const QUESTIONS = [
  "What is the purpose of the study, and why do you think it could help?",
  "What will I have to do, how often, and for how long?",
  "Is there a placebo? How is it decided which group I am in?",
  "What are the possible risks and side effects, and who do I call if something happens?",
  "What will it cost me, and is travel or time off covered?",
  "Can I keep seeing my own doctor?",
  "What happens when the study ends? Can I keep getting the treatment?",
  "How will my information be kept private, and will I hear about the results?",
];

export default function LearnPage() {
  return (
    <>
      <PageHero
        eyebrow="Learn"
        title={
          <>
            How clinical trials <span className="text-sun">work</span>
          </>
        }
      >
        Clinical trials are research studies that test new ways to prevent, detect or treat health
        conditions. Here is what to expect, in plain language.
      </PageHero>
      <div className="container-page space-y-16 pt-12">
        <section aria-labelledby="phases-h">
          <Reveal>
            <h2 id="phases-h" className="section-title">
              The four phases
            </h2>
            <p className="section-sub">
              Treatments usually move through phases in order. Each phase answers a different
              question.
            </p>
          </Reveal>
          <ol className="relative mt-8 grid gap-4 md:grid-cols-4">
            <div
              aria-hidden
              className="absolute top-8 right-8 left-8 hidden h-1 rounded-full bg-line/30 md:block"
            />
            {PHASES.map((p, i) => (
              <Reveal as="li" key={p.phase} delay={i * 0.08} className="card relative p-5">
                <span
                  className={`inline-flex rounded-full px-3 py-1 font-display text-sm font-extrabold ${p.tone}`}
                >
                  {p.phase}
                </span>
                <p className="mt-3 text-xs font-bold tracking-wide text-muted uppercase">
                  {p.people}
                </p>
                <p className="mt-2 leading-relaxed">{p.text}</p>
              </Reveal>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted">
            Some studies are labelled “Early phase 1” (very small first studies) or have no phase
            (for example, studies of devices or behaviours).
          </p>
        </section>

        <section aria-labelledby="topics-h">
          <Reveal>
            <h2 id="topics-h" className="section-title">
              Good to know
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {TOPICS.map((t, i) => (
              <Reveal key={t.title} delay={(i % 2) * 0.06} className="card p-6">
                <t.icon aria-hidden className="size-7 text-primary" />
                <h3 className="mt-3 text-xl">{t.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{t.text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section aria-labelledby="ask-h" className="card-sticker p-6 sm:p-8">
          <h2 id="ask-h" className="section-title">
            Questions to ask any study team
          </h2>
          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {QUESTIONS.map((q) => (
              <li key={q} className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4">
                <span aria-hidden className="mt-1 size-3 shrink-0 rounded-full bg-pop" />
                {q}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">
            On any trial page you can also make a checklist tailored to that study (optional AI).
          </p>
          <Link href="/search" className="btn btn-primary mt-4">
            Find trials <ArrowRight aria-hidden className="size-4" />
          </Link>
        </section>

        <p className="text-sm text-muted">
          Sources for further reading:{" "}
          <a
            className="link"
            href="https://clinicaltrials.gov/study-basics/learn-about-studies"
            target="_blank"
            rel="noreferrer"
          >
            ClinicalTrials.gov: Learn about studies
          </a>{" "}
          and{" "}
          <a
            className="link"
            href="https://www.nih.gov/health-information/nih-clinical-research-trials-you"
            target="_blank"
            rel="noreferrer"
          >
            NIH Clinical Research Trials and You
          </a>
          .
        </p>
        <Disclaimer />
      </div>
    </>
  );
}
