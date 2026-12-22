// src/components/contact/ContactFaq.tsx
"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { Input } from "@/components/ui cpoy 1/input";
import { FAQS, FAQ_TOPICS, type FaqTopic } from "@/lib/contact";
import { cn } from "@/lib/utils";

export function ContactFaq() {
  const uid = useId();
  const [topic, setTopic] = useState<FaqTopic | "all">("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return FAQS.filter(
      (f) =>
        (topic === "all" || f.topic === topic) &&
        (!needle || `${f.question} ${f.answer}`.toLowerCase().includes(needle)),
    );
  }, [topic, q]);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8 text-center">
        <p className="pf-eyebrow mb-4 justify-center">
          <i>●</i> FAQs
        </p>
        <h2
          id="faq-heading"
          className="pf-display text-[clamp(1.8rem,4vw,2.75rem)] leading-tight font-bold tracking-[-0.025em] text-foreground"
        >
          Common questions
        </h2>
        <p className="mt-3 text-muted-foreground">
          Quick answers to the things students ask most often.
        </p>
      </header>

      {/* Controls */}
      <div className="mb-5 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search questions…"
            aria-label="Search frequently asked questions"
            className="h-11 rounded-xl border-border bg-card pr-10 pl-10 text-base shadow-none md:text-sm"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>

        <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-2">
          {FAQ_TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={topic === t.id}
              onClick={() => setTopic(t.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                topic === t.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <p role="status" className="sr-only">
        {items.length} question{items.length === 1 ? "" : "s"} shown
      </p>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No questions match that
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try different words, or{" "}
            <a
              href="#contact-form"
              className="font-semibold text-foreground underline underline-offset-2"
            >
              ask us directly
            </a>
            .
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((f) => {
            const isOpen = open === f.id;
            const btnId = `${uid}-${f.id}-btn`;
            const panelId = `${uid}-${f.id}-panel`;
            return (
              <li
                key={f.id}
                className={cn(
                  "rounded-2xl border bg-card transition-colors duration-300",
                  isOpen ? "border-primary/30" : "border-border",
                )}
              >
                <h3>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : f.id)}
                    className="flex w-full items-center justify-between gap-4 rounded-2xl p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  >
                    <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
                      {f.question}
                    </span>
                    <span
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-full transition-[transform,background-color,color] duration-300 [transition-timing-function:var(--ease-spring)]",
                        isOpen
                          ? "rotate-180 bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground",
                      )}
                    >
                      <ChevronDown className="size-4" aria-hidden />
                    </span>
                  </button>
                </h3>

                {/* grid-rows 0fr → 1fr animates to the content's real height,
                    so long answers can never be clipped (the old max-h-48 did). */}
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  aria-hidden={!isOpen}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300 ease-out",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">
                      {f.answer}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}