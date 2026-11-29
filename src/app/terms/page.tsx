import type { Metadata } from "next";

import { PageHero } from "@/components/layout/PageHero";
import { ATTRIBUTION, DISCLAIMER, SITE } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms of use, data attribution and accessibility statement for TrialSignpost.",
  alternates: { canonical: "/terms" },
};

const SECTIONS = [
  {
    title: "Not medical advice",
    body: [
      DISCLAIMER,
      "TrialSignpost helps you find and read public information about clinical trials. It does not recommend treatments, does not decide eligibility, and does not replace your doctor or the study team.",
    ],
  },
  {
    title: "Trial data",
    body: [
      ATTRIBUTION,
      "Records are shown as published and may be incomplete or out of date. Always check the official record and confirm details with the study team.",
    ],
  },
  {
    title: "AI features",
    body: [
      "AI features are optional and run on your own provider account under that provider's terms. AI output may contain mistakes; the official text is always shown alongside it. It never tells you that you are eligible.",
    ],
  },
  {
    title: "Maps and places",
    body: [
      "Map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap. Place search by OpenStreetMap Nominatim, used within its usage policy (one lookup per search).",
    ],
  },
  {
    title: "Licence and warranty",
    body: [
      `${SITE.name} is open source under the MIT licence and provided "as is", without warranty of any kind. Developed by ${SITE.developer}.`,
    ],
  },
  {
    title: "Accessibility",
    body: [
      "We aim to meet WCAG 2.2 level AA: full keyboard support with visible focus, screen-reader labels, results announced politely, colour never used alone, a list alternative for the map, and all animation turned off when your device asks for reduced motion. If something doesn't work for you, please report an issue on GitHub.",
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <>
      <PageHero
        eyebrow="Terms"
        title={
          <>
            Terms &amp; <span className="text-sun">accessibility</span>
          </>
        }
      />
      <div className="container-page max-w-4xl space-y-6 pt-10">
        {SECTIONS.map((s) => (
          <section key={s.title} className="card p-6 sm:p-8">
            <h2 className="text-2xl">{s.title}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-3 leading-relaxed text-ink/90">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
