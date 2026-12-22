// src/app/(public)/contact/page.tsx
import type { Metadata } from "next";
import { Section } from "@/components/ui cpoy 1/section";
import { ContactHero } from "@/components/contact/ContactHero";
import { ContactForm } from "@/components/contact/ContactForm";
import { ContactSidebar } from "@/components/contact/ContactSidebar";
import { ContactFaq } from "@/components/contact/ContactFaq";
import { CONTACT, waLink } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Questions about programmes, partnerships or support? Reach the Pathfinder team by form, phone, WhatsApp or email.",
};

export default function ContactPage() {
  return (
    <>
      <ContactHero />

      {/* The form slides over the hero (stacked-sheet edge) */}
      <Section surface="paper" sheet aria-label="Contact form and details">
        <div className="page-container grid gap-8 py-[clamp(2.5rem,6vw,5rem)] lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <ContactForm />
          </div>
          <div className="lg:col-span-5">
            <ContactSidebar />
          </div>
        </div>
      </Section>

      <Section surface="wash" labelledBy="faq-heading">
        <div className="page-container py-[clamp(3.5rem,8vw,6.5rem)]">
          <ContactFaq />
        </div>
      </Section>

      {/* Closing band: for people who would rather talk than type */}
      <Section surface="brand" labelledBy="talk-heading">
        <div className="page-container flex flex-col items-start gap-6 py-[clamp(3rem,7vw,5rem)] md:flex-row md:items-center md:justify-between">
          <div>
            <h2
              id="talk-heading"
              className="pf-display text-[clamp(1.75rem,4vw,2.75rem)] leading-tight font-bold tracking-[-0.025em] text-foreground"
            >
              Prefer to talk it through?
            </h2>
            <p className="mt-2 max-w-md text-muted-foreground">
              Call or message us and a real person will pick it up.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${CONTACT.phoneTel}`} className="pf-cta">
              Call {CONTACT.phoneDisplay}
            </a>
            <a
              href={waLink("Hello Pathfinder, I'd like to ask about…")}
              target="_blank"
              rel="noopener noreferrer"
              className="hero-ghost"
            >
              WhatsApp us
            </a>
          </div>
        </div>
      </Section>
    </>
  );
}