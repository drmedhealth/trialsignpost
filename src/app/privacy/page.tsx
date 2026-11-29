import type { Metadata } from "next";
import type { ReactNode } from "react";

import { PageHero } from "@/components/layout/PageHero";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How TrialSignpost is designed to keep your information on your device.",
  alternates: { canonical: "/privacy" },
};

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-6 sm:p-8">
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-ink/90 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
        {children}
      </div>
    </section>
  );
}

const FLOWS = [
  [
    "ClinicalTrials.gov (NLM)",
    "Your condition, keywords and filters; with a place, rounded coordinates (about 1 km).",
    "To search trials and load records.",
  ],
  [
    "OpenStreetMap Nominatim",
    "Only the city or ZIP you typed, once per search.",
    "To turn the place into coordinates. Not used for “use my location”.",
  ],
  ["OpenFreeMap tiles", "Which map tiles to draw (the area you are viewing).", "To draw the map."],
  [
    "Your AI provider (only if you add a key)",
    "The trial’s public text and, for the pre-screen, only answers you tick “Share”.",
    "To write explanations. Never your location, searches or saved trials.",
  ],
] as const;

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="Privacy"
        title={
          <>
            Designed to keep your information <span className="text-sun">on your device</span>
          </>
        }
      >
        TrialSignpost is a static website with no server, no database, no accounts, no analytics and
        no ads. Here is exactly what happens to your information.
      </PageHero>
      <div className="container-page max-w-4xl space-y-6 pt-10">
        <Block title="Who your browser talks to">
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="text-xs tracking-wide text-muted uppercase">
                  <th scope="col" className="p-2">
                    Service
                  </th>
                  <th scope="col" className="p-2">
                    What it receives
                  </th>
                  <th scope="col" className="p-2">
                    Why
                  </th>
                </tr>
              </thead>
              <tbody>
                {FLOWS.map(([who, what, why]) => (
                  <tr key={who} className="border-t border-line/20 align-top">
                    <th scope="row" className="p-2 font-semibold">
                      {who}
                    </th>
                    <td className="p-2">{what}</td>
                    <td className="p-2 text-muted">{why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Each of these services also sees your IP address, as any website does. Requests are sent
            without cookies, and the page address is not shared with them (only this site&apos;s
            origin). The site&apos;s Content Security Policy blocks connections to anything else.
          </p>
        </Block>
        <Block title="What is stored, and where">
          <ul>
            <li>
              <strong>By default, nothing about your health or searches is stored.</strong> Your
              location, searches, pre-screen answers and AI results live in memory and are gone when
              you close the tab.
            </li>
            <li>
              <strong>Saved trials</strong> are kept in memory. If you turn on “Save to this
              device”, they are kept in this browser&apos;s IndexedDB (public trial details only:
              NCT number, title, status, phase, conditions, sponsor). Turn it off or press “Delete
              all saved trials” to erase them.
            </li>
            <li>
              <strong>API keys</strong> are encrypted with AES-GCM using a key generated on this
              device that cannot be exported, and stored in this browser only.
            </li>
            <li>
              <strong>Preferences</strong> (AI provider and model, language, 3D on/off, theme) are
              kept in localStorage. They contain no health data.
            </li>
          </ul>
          <p>Settings → “Delete all my data” removes all of it in one click.</p>
        </Block>
        <Block title="Links you share">
          <p>
            Search links contain the condition and filters you chose, never your location or exact
            age. Trial and compare links contain only public NCT numbers.
          </p>
        </Block>
        <Block title="AI is optional and uses your own account">
          <p>
            If you add a key, your browser sends requests directly to that provider and their
            privacy terms apply. Before each request you can open “What is sent?” to see the exact
            text. TrialSignpost never sees your key or your requests.
          </p>
        </Block>
        <Block title="Not a medical service">
          <p>
            TrialSignpost is an information tool. It is not a healthcare provider and does not
            create a doctor-patient relationship. It is designed to collect no personal identifiers,
            and it does not claim compliance with any particular health privacy law.
          </p>
        </Block>
      </div>
    </>
  );
}
