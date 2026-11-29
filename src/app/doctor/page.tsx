import type { Metadata } from "next";
import { Suspense } from "react";

import { DoctorSummary } from "@/features/doctor/DoctorSummary";

export const metadata: Metadata = {
  title: "Trial summary for my doctor",
  description: "A printable one-page summary of a clinical trial's official record.",
  robots: { index: false, follow: true },
};

export default function DoctorPage() {
  return (
    <Suspense fallback={<div className="container-page py-16" aria-busy="true" />}>
      <DoctorSummary />
    </Suspense>
  );
}
