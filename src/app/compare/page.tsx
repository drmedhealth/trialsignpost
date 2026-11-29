import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHero } from "@/components/layout/PageHero";
import { Disclaimer } from "@/components/ui/Notices";
import { CompareView } from "@/features/compare/CompareView";

export const metadata: Metadata = {
  title: "Compare trials",
  description: "Compare two or three clinical trials side by side.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    <>
      <PageHero
        eyebrow="Side by side"
        title={
          <>
            Compare <span className="text-sun">trials</span>
          </>
        }
      >
        Line up two or three studies: status, phase, what is tested, who can join and how far away
        the nearest site is.
      </PageHero>
      <div className="container-page space-y-8 pt-10">
        <Suspense fallback={<div className="skeleton h-96 rounded-3xl" />}>
          <CompareView />
        </Suspense>
        <Disclaimer />
      </div>
    </>
  );
}
