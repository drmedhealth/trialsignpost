import {
  AiSection,
  FaqSection,
  FeaturedConditions,
  HowItWorks,
  PrivacySection,
} from "@/features/home/HomeSections";
import { HomeHero } from "@/features/home/HomeHero";
import { RegistryStats } from "@/features/home/RegistryStats";
import { Disclaimer } from "@/components/ui/Notices";

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <RegistryStats />
      <HowItWorks />
      <FeaturedConditions />
      <AiSection />
      <PrivacySection />
      <FaqSection />
      <div className="container-page pt-12">
        <Disclaimer />
      </div>
    </>
  );
}
