import type { Metadata } from "next";

import { PageHero } from "@/components/layout/PageHero";
import { SavedView } from "@/features/saved/SavedView";

export const metadata: Metadata = {
  title: "Saved trials",
  description:
    "Your shortlist of clinical trials, kept in memory unless you choose to save it on this device.",
  alternates: { canonical: "/saved" },
  robots: { index: false, follow: true },
};

export default function SavedPage() {
  return (
    <>
      <PageHero
        eyebrow="Your shortlist"
        title={
          <>
            Saved <span className="text-sun">trials</span>
          </>
        }
      >
        Kept in memory only, unless you turn on “Save to this device”. Delete everything with one
        click.
      </PageHero>
      <div className="container-page pt-10">
        <SavedView />
      </div>
    </>
  );
}
