import type { Metadata } from "next";
import { Suspense } from "react";

import { TrialView } from "@/features/trial/TrialView";

export const metadata: Metadata = {
  title: "Trial details",
  description: "Official ClinicalTrials.gov record with plain-language helpers.",
  // Static export: one page reads `?id=NCT…` on the client, so it is not indexed per trial.
  robots: { index: false, follow: true },
};

export default function TrialPage() {
  return (
    <Suspense fallback={<div className="container-page py-16" aria-busy="true" />}>
      <TrialView />
    </Suspense>
  );
}
