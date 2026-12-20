// src/components/marketing/home/hero/useHeroSlides.ts
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { courseApi } from "@/lib/courses";
import { programApi } from "@/features/catalog/api";
import { cohortApi } from "@/features/cohort/api";
import { formatAccessDuration, formatPrice, levelLabel, sortPricings } from "@/lib/format";
import type { CohortDiscoveryItem, CourseCatalogItem, ProgramCatalogItem } from "@/types/catalog";
import type { LearningMode } from "@/types/domain";

/**
 * One card in the hero stage. Every source (cohort offers, courses, programmes and,
 * later, admin-managed promotions) maps into this shape, so the stage never
 * needs to know where a slide came from. Prices are display-only: the backend
 * order stays authoritative at checkout.
 */
export interface HeroCard {
  id: string;
  kind: "offer" | "course" | "programme";
  /** Short label on the image, e.g. "Cohort offer". */
  tag: string;
  title: string;
  meta: string[];
  image: string | null;
  price: string | null;
  note: string | null;
  href: string;
  cta: string;
}

export type HeroSlide = { id: "routes"; kind: "routes" } | { id: string; kind: "card"; card: HeroCard };

const STALE_MS = 5 * 60_000;
const MAX_OFFERS = 2;
const MAX_COURSES = 2;
const MAX_PROGRAMMES = 1;

const MODE_LABEL: Record<LearningMode, string> = {
  ONLINE: "Online",
  PHYSICAL: "Physical class",
  HYBRID: "Hybrid",
};

const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value));

function courseCard(course: CourseCatalogItem): HeroCard {
  const plans = sortPricings(course.pricings);
  const cheapest = plans[0];
  const programme = course.programs[0]?.program.title;
  return {
    id: `course-${course.id}`,
    kind: "course",
    tag: "Course",
    title: course.title,
    meta: [levelLabel(course.level), programme].filter((v): v is string => Boolean(v)),
    image: course.thumbnail,
    price: cheapest
      ? cheapest.isFree
        ? "Free"
        : `${plans.length > 1 ? "From " : ""}${formatPrice(cheapest.price, cheapest.currency)}`
      : null,
    note: cheapest
      ? plans.length > 1
        ? `${plans.length} access plans`
        : formatAccessDuration(cheapest.accessDurationDays)
      : null,
    href: `/courses/${course.slug}`,
    cta: "View course",
  };
}

function programmeCard(program: ProgramCatalogItem): HeroCard {
  const count = program._count.courses;
  return {
    id: `programme-${program.id}`,
    kind: "programme",
    tag: "Programme",
    title: program.title,
    meta: [`${count} ${count === 1 ? "course" : "courses"}`],
    image: program.image,
    price: null,
    note: null,
    href: `/programs/${program.slug}`,
    cta: "Explore programme",
  };
}

function offerCards(cohort: CohortDiscoveryItem, now: number): HeroCard[] {
  if (cohort.status !== "UPCOMING" && cohort.status !== "ACTIVE") return [];
  return cohort.offers
    .filter(
      (offer) =>
        offer.isActive &&
        (!offer.opensAt || new Date(offer.opensAt).getTime() <= now) &&
        (!offer.closesAt || new Date(offer.closesAt).getTime() >= now),
    )
    .map((offer) => ({
      id: `offer-${offer.id}`,
      kind: "offer" as const,
      tag: "Cohort offer",
      title: cohort.name,
      meta: [offer.name, MODE_LABEL[cohort.learningMode], cohort.centre].filter((v): v is string => Boolean(v)),
      image: null,
      price: formatPrice(offer.price, offer.currency),
      note: offer.closesAt
        ? `Offer closes ${dateLabel(offer.closesAt)}`
        : cohort.startsAt
          ? `Starts ${dateLabel(cohort.startsAt)}`
          : null,
      href: `/checkout/cohort?offerId=${encodeURIComponent(offer.id)}`,
      cta: "View offer",
    }));
}

/**
 * Slides for the hero stage. The static "routes" slide is always first, so the
 * hero is complete before any request finishes. Failed requests simply add no slides.
 */
export function useHeroSlides(): HeroSlide[] {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const updateNow = () => setNow(Date.now());
    const initialUpdate = window.setTimeout(updateNow, 0);
    const interval = window.setInterval(updateNow, 30_000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(interval);
    };
  }, []);

  const cohorts = useQuery({
    queryKey: ["home", "hero", "cohorts"],
    queryFn: () => cohortApi.discover({ limit: 10 }),
    staleTime: STALE_MS,
    retry: false,
  });
  const courses = useQuery({
    queryKey: ["home", "hero", "courses"],
    queryFn: () => courseApi.list({ perPage: 8, status: "PUBLISHED" }),
    staleTime: STALE_MS,
    retry: false,
  });
  const programmes = useQuery({
    queryKey: ["home", "hero", "programmes"],
    queryFn: () => programApi.list({ perPage: 6 }),
    staleTime: STALE_MS,
    retry: false,
  });

  return useMemo<HeroSlide[]>(() => {
    const availabilityTime = now ?? cohorts.dataUpdatedAt;
    const cards: HeroCard[] = [
      ...(cohorts.data?.data ?? []).flatMap((cohort) => offerCards(cohort, availabilityTime)).slice(0, MAX_OFFERS),
      ...(courses.data?.data ?? [])
        .filter((course) => course.thumbnail)
        .slice(0, MAX_COURSES)
        .map(courseCard),
      ...(programmes.data?.data ?? [])
        .filter((program) => program.image)
        .slice(0, MAX_PROGRAMMES)
        .map(programmeCard),
    ];
    return [{ id: "routes", kind: "routes" }, ...cards.map((card) => ({ id: card.id, kind: "card" as const, card }))];
  }, [cohorts.data, cohorts.dataUpdatedAt, courses.data, programmes.data, now]);
}