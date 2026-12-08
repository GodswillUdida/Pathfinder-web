// src/app/(public)/page.tsx
import { HeroSection } from "@/components/marketing/home/HeroSection";
import { SkillStrip } from "@/components/marketing/home/SkillStrip";
import { PathwaysSection } from "@/components/marketing/home/PathwaysSection";
import { DualAxisSection } from "@/components/marketing/home/DualAxisSection";
import { FinalCtaSection } from "@/components/marketing/home/FinalCtaSection";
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