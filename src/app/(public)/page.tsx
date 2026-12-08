// src/app/(public)/page.tsx
import { HeroSection } from "@/components/marketing/home/HeroSection";
import { SkillStrip } from "@/components/marketing/home/SkillStrip";
import { PathwaysSection } from "@/components/marketing/home/PathwaysSection";
import { PartnersSection } from "@/components/marketing/home/PartnersSection";
import Features from "@/components/marketing/home/Features";

export default function HomePage() {
  return (
    <div className="relative">
      <HeroSection />
      <SkillStrip />
      <Features />
      {/* <DualAxisSection /> */}
      <PathwaysSection />
      <PartnersSection />
      {/* <FinalCtaSection /> */}
    </div>
  );
}