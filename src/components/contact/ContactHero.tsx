// src/components/contact/ContactHero.tsx
// Server component: only the StatusPill inside it is client-side.
import { MessageCircle, Phone, Mail } from "lucide-react";
import { Section } from "@/components/ui cpoy 1/section";
import { StatusPill } from "@/components/contact/ContactStatus";
import { CONTACT, waLink } from "@/lib/contact";

export function ContactHero() {
  return (
    <Section surface="ink" labelledBy="contact-heading" className="overflow-hidden">
      <div aria-hidden="true" className="hero-aurora" />
      <div aria-hidden="true" className="hero-grid" />
      <div aria-hidden="true" className="hero-grain" />

      <div className="page-container relative pt-[clamp(3.5rem,8vw,6.5rem)] pb-[clamp(5rem,10vw,8.5rem)]">
        <div className="animate-in fade-in slide-in-from-bottom-4 max-w-3xl duration-700">
          <p className="pf-eyebrow mb-5">
            <i>●</i> Contact us
          </p>

          <h1
            id="contact-heading"
            className="pf-display text-[clamp(2.5rem,6.5vw,5rem)] leading-[1.02] font-bold tracking-[-0.03em] text-foreground"
          >
            Let&rsquo;s find your{" "}
            <span style={{ color: "var(--pf-accent)" }}>path.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Questions about programmes, partnerships or support? Pick the quickest way to reach a real person.
          </p>

          <div className="mt-7">
            <StatusPill />
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={`tel:${CONTACT.phoneTel}`} className="pf-cta">
              <Phone className="size-4" aria-hidden="true" />
              Call us
            </a>
            <a
              href={waLink("Hello Pathfinder, I'd like to ask about…")}
              target="_blank"
              rel="noopener noreferrer"
              className="hero-ghost"
            >
              <span className="hero-play">
                <MessageCircle className="size-4" aria-hidden="true" />
              </span>
              WhatsApp
            </a>
            <a href={`mailto:${CONTACT.email}`} className="hero-ghost">
              <span className="hero-play">
                <Mail className="size-4" aria-hidden="true" />
              </span>
              Email
            </a>
          </div>
        </div>
      </div>
    </Section>
  );
}