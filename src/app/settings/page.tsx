import type { Metadata } from "next";

import { PageHero } from "@/components/layout/PageHero";
import { SettingsView } from "@/features/settings/SettingsView";

export const metadata: Metadata = {
  title: "Settings",
  description: "Optional AI provider (bring your own key), language and storage preferences.",
  alternates: { canonical: "/settings" },
  robots: { index: false, follow: true },
};

export default function SettingsPage() {
  return (
    <>
      <PageHero
        eyebrow="Settings"
        title={
          <>
            Your device, <span className="text-sun">your choices</span>
          </>
        }
      >
        Add your own AI key, pick a language and decide what, if anything, is kept on this device.
      </PageHero>
      <div className="container-page pt-10">
        <SettingsView />
      </div>
    </>
  );
}
