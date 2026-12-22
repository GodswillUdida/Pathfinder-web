// src/components/contact/ContactSidebar.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Camera,
  ExternalLink,
  Link,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui cpoy 1/button";
import { HoursCard, useOfficeStatus } from "@/components/contact/ContactStatus";
import { notify } from "@/lib/notify";
import {
  CONTACT,
  SOCIALS,
  mapsDirectionsUrl,
  mapsSearchUrl,
  waLink,
} from "@/lib/contact";
import { cn } from "@/lib/utils";

const SOCIAL_ICON: Record<string, LucideIcon> = {
  Facebook: MessageCircle,
  "X (Twitter)": X,
  Instagram: Camera,
  LinkedIn: Link,
};

/* -------------------------------------------------------------------------- */
/*  Copy button (icon morphs to a tick, with a toast)                         */
/* -------------------------------------------------------------------------- */

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      notify.success(`${label} copied`, { id: `copy:${label}`, duration: 2000 });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 1800);
    } catch {
      notify.error("Couldn't copy automatically", {
        description: "Select the text and copy it manually.",
      });
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="size-9 rounded-xl text-muted-foreground hover:text-foreground"
    >
      {done ? (
        <Check className="size-4 text-success" aria-hidden />
      ) : (
        <Copy className="size-4" aria-hidden />
      )}
    </Button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Channel row                                                               */
/* -------------------------------------------------------------------------- */

interface Channel {
  id: string;
  icon: LucideIcon;
  label: string;
  value: string;
  note?: string;
  href: string;
  external?: boolean;
  copy?: string;
}

function ChannelRow({ c }: { c: Channel }) {
  const Icon = c.icon;
  return (
    <li className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-accent/60">
      <a
        href={c.href}
        {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="flex min-w-0 flex-1 items-center gap-3.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="pf-tile">
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {c.label}
          </span>
          <span className="block truncate text-[14.5px] font-semibold text-foreground">
            {c.value}
          </span>
          {c.note ? (
            <span className="block text-xs text-muted-foreground">{c.note}</span>
          ) : null}
        </span>
      </a>
      {c.copy ? <CopyButton value={c.copy} label={c.label} /> : null}
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/*  Map facade: nothing from Google loads until the visitor asks for it       */
/* -------------------------------------------------------------------------- */

function MapCard() {
  const [loaded, setLoaded] = useState(false);

  return (
    <div id="map" className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 p-5">
        <div>
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-foreground">
            Visit our office
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{CONTACT.address}</p>
        </div>
        <a
          href={mapsDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0 rounded-full")}
        >
          Directions
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>

      <div className="relative h-56 w-full border-t border-border bg-secondary">
        {loaded ? (
          <iframe
            src={CONTACT.mapEmbed}
            title="Pathfinder office location on Google Maps"
            className="absolute inset-0 size-full"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <button
            type="button"
            onClick={() => setLoaded(true)}
            className="group absolute inset-0 grid place-items-center overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            aria-label="Load interactive map"
          >
            <span
              aria-hidden
              className="absolute inset-0 opacity-60"
              style={{
                backgroundImage:
                  "linear-gradient(to right, color-mix(in oklch, var(--foreground) 8%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklch, var(--foreground) 8%, transparent) 1px, transparent 1px)",
                backgroundSize: "28px 28px",
              }}
            />
            <span className="relative flex flex-col items-center gap-3">
              <span className="relative grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-300 [transition-timing-function:var(--ease-spring)] group-hover:-translate-y-1 group-hover:scale-110">
                <MapPin className="size-5" aria-hidden />
                <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-primary/40" />
              </span>
              <span className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-sm">
                Load interactive map
              </span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sidebar                                                                   */
/* -------------------------------------------------------------------------- */

export function ContactSidebar() {
  const status = useOfficeStatus();

  const channels: Channel[] = [
    {
      id: "email",
      icon: Mail,
      label: "Email",
      value: CONTACT.email,
      note: "We reply within 24–48 hours",
      href: `mailto:${CONTACT.email}`,
      copy: CONTACT.email,
    },
    {
      id: "call",
      icon: Phone,
      label: "Call",
      value: CONTACT.phoneDisplay,
      note: status ? (status.open ? "Lines are open now" : "Lines are closed right now") : undefined,
      href: `tel:${CONTACT.phoneTel}`,
      copy: CONTACT.phoneDisplay,
    },
    {
      id: "whatsapp",
      icon: MessageCircle,
      label: "WhatsApp",
      value: "Chat with us",
      note: "Opens WhatsApp with a message ready to send",
      href: waLink("Hello Pathfinder, I'd like to ask about…"),
      external: true,
    },
    {
      id: "visit",
      icon: MapPin,
      label: "Visit",
      value: CONTACT.address,
      href: mapsSearchUrl,
      external: true,
      copy: CONTACT.address,
    },
  ];

  return (
    <aside aria-label="Other ways to reach us" className="space-y-5">
      <HoursCard />

      <div className="rounded-2xl border border-border bg-card p-3">
        <h3 className="px-2 pt-2 pb-1 font-display text-[15px] font-semibold tracking-tight text-foreground">
          Reach us directly
        </h3>
        <ul className="space-y-0.5">
          {channels.map((c) => (
            <ChannelRow key={c.id} c={c} />
          ))}
        </ul>
      </div>

      <MapCard />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4">
        <p className="text-sm font-semibold text-foreground">Follow along</p>
        <ul className="flex items-center gap-1.5">
          {SOCIALS.map((s) => {
            const Icon = SOCIAL_ICON[s.name] ?? ExternalLink;
            return (
              <li key={s.name}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${s.name} (opens in a new tab)`}
                  className="pf-social"
                >
                  <Icon className="size-[18px]" aria-hidden />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}