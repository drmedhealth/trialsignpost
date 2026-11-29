import type { Metadata } from "next";
import { Suspense } from "react";

import { SearchView } from "@/features/search/SearchView";

export const metadata: Metadata = {
  title: "Find clinical trials",
  description: "Search ClinicalTrials.gov by condition, place, status, phase and more.",
  alternates: { canonical: "/search" },
};

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="container-page py-16" aria-busy="true" />}>
      <SearchView />
    </Suspense>
  );
}
