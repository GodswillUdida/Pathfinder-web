"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock3, GraduationCap, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { enrollmentApi } from "@/features/learning/enrollment-api";
import { courseApi } from "@/lib/courses";
import { useCart } from "@/store/cart.store";
import type { CoursePublicDetail } from "@/types/catalog";

function formatDuration(seconds: number): string {
  if (!seconds) return "Self-paced";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours ? hours + "h" + (minutes ? " " + minutes + "m" : "") : minutes + "m";
}

function formatPrice(price: string, currency: string): string {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(price));
}

function CourseUnavailable({ basePath }: { basePath: string }) {
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="pf-eyebrow">Course unavailable</p>
      <h1 className="mt-3 font-display text-title font-semibold">This course isn’t available.</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">It may have been unpublished or the link may be incorrect.</p>
      <Link href={basePath} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft className="size-4" /> Browse courses</Link>
    </div>
  );
}

export function CourseDetailView({ slug, basePath = "/courses" }: { slug: string; basePath?: string }) {
  const router = useRouter();
  const addItem = useCart((state) => state.addItem);
  const removeItem = useCart((state) => state.removeItem);
  const cartItems = useCart((state) => state.items);
  const { isAuthenticated, hydrated } = useAuth();
  const enrollmentsQuery = useQuery({
    queryKey: ["learner", "course-access", courseSlug],
    queryFn: () => enrollmentApi.listMine({ limit: 100, offset: 0 }),
    enabled: hydrated && isAuthenticated,
    staleTime: 30_000,
  });
  const [selectedPricingId, setSelectedPricingId] = useState("");

  const query = useQuery({
    queryKey: ["catalog", "course", slug],
    queryFn: () => courseApi.getByCourseSlug(slug),
    staleTime: 60_000,
    retry: (count, error) => count < 2 && !(error instanceof Error && /404|not found/i.test(error.message)),
  });

  if (query.isPending) {
    return <div className="mx-auto max-w-6xl animate-pulse py-16" aria-label="Loading course"><div className="h-3 w-28 rounded bg-secondary" /><div className="mt-6 h-12 max-w-2xl rounded bg-secondary" /><div className="mt-4 h-4 max-w-xl rounded bg-secondary" /><div className="mt-12 grid gap-8 md:grid-cols-[1fr_320px]"><div className="aspect-video rounded-2xl bg-secondary" /><div className="h-64 rounded-2xl bg-secondary" /></div></div>;
  }
  if (query.isError) {
    const error = query.error as { status?: number; message?: string };
    if (error.status === 404 || error.message?.toLowerCase().includes("not found")) return <CourseUnavailable basePath={basePath} />;
    return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="font-display text-title font-semibold">We couldn’t load this course.</h1><p className="mt-3 text-sm text-muted-foreground">Check your connection and try again.</p><Button className="mt-6" onClick={() => void query.refetch()}>Try again</Button></div>;
  }

  const course = query.data?.data as CoursePublicDetail | undefined;
  if (!course || course.status !== "PUBLISHED") return <CourseUnavailable basePath={basePath} />;
  const publishedCourse = course;
  const ownedEnrollment = enrollmentsQuery.data?.data?.find((item) => item.course.id === course.id && item.hasAccess);

  const activePricings = course.pricings.filter((pricing) => pricing.isActive);
  const selectedPricing = activePricings.find((pricing) => pricing.id === selectedPricingId) ?? activePricings[0];
  const existingCourseItem = cartItems.find((item) => item.courseId === course.id);
  const cartContainsSelectedPricing = cartItems.some((item) => item.pricingId === selectedPricing?.id);

  function addSelectedPricing() {
    if (!selectedPricing) return;
    if (cartContainsSelectedPricing) {
      router.push("/cart");
      return;
    }
    if (existingCourseItem) removeItem(existingCourseItem.pricingId);
    addItem({
      courseId: publishedCourse.id,
      pricingId: selectedPricing.id,
      title: publishedCourse.title,
      thumbnail: publishedCourse.thumbnail,
      price: Number(selectedPricing.price),
      currency: selectedPricing.currency,
      durationSeconds: publishedCourse.totalDurationSeconds,
      instructor: null,
    });
    router.push("/cart");
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link href={basePath} className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="size-4" /> All courses</Link>
      <header className="mt-8 max-w-4xl">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground"><span>{course.level.toLowerCase()}</span>{course.programs.map(({ program }) => <Link key={program.id} href={"/programs/" + program.slug} className="text-primary hover:underline">{program.title}</Link>)}</div>
        <h1 className="mt-4 font-display text-display font-semibold tracking-tight">{course.title}</h1>
        <p className="mt-5 max-w-3xl whitespace-pre-line text-base leading-8 text-muted-foreground">{course.description}</p>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2"><Clock3 className="size-4" />{formatDuration(course.totalDurationSeconds)}</span>
          <span className="inline-flex items-center gap-2"><BookOpen className="size-4" />{course.modules.length} modules</span>
          {course.issuesCertificate ? <span className="inline-flex items-center gap-2"><GraduationCap className="size-4" />Certificate eligible</span> : null}
        </div>
      </header>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-secondary">
            {course.thumbnail ? <Image src={course.thumbnail} alt={course.title} fill priority sizes="(max-width: 1024px) 100vw, 65vw" unoptimized className="object-cover" /> : <div className="absolute inset-0 grid place-items-center text-brand-600"><BookOpen className="size-16" strokeWidth={1.2} /></div>}
          </div>
          <section className="mt-12">
            <p className="pf-eyebrow">What you’ll study</p>
            <h2 className="mt-2 font-display text-title font-semibold">Course curriculum</h2>
            {course.modules.length ? (
              <div className="mt-6 divide-y divide-border border-y border-border">
                {course.modules.map((module) => (
                  <details key={module.id} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0"><span className="block font-semibold">{module.title}</span><span className="mt-1 block text-xs text-muted-foreground">{module.topics.length} {module.topics.length === 1 ? "lesson" : "lessons"} · {formatDuration(module.totalDurationSeconds)}</span></span>
                      <span className="text-xs text-muted-foreground group-open:rotate-90"><ArrowRight className="size-4" /></span>
                    </summary>
                    <ol className="mt-4 space-y-3 pl-1">
                      {module.topics.map((topic) => <li key={topic.id} className="flex items-center justify-between gap-4 text-sm"><span className="inline-flex min-w-0 items-center gap-2 text-muted-foreground"><BookOpen className="size-4 shrink-0" />{topic.title}</span><span className="shrink-0 text-xs text-muted-foreground">{formatDuration(topic.durationSeconds)}</span></li>)}
                    </ol>
                  </details>
                ))}
              </div>
            ) : <p className="mt-5 border-y border-border py-8 text-sm text-muted-foreground">The curriculum will be available here once it has been published.</p>}
          </section>
        </div>

        <aside className="lg:sticky lg:top-24">
          <div className="border border-border bg-card p-6">
            <p className="pf-eyebrow">Course access</p>
            {ownedEnrollment ? (
              <div className="mt-5 rounded-xl border border-success/30 bg-success/5 p-4">
                <p className="text-sm font-semibold text-success">You already have access</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Continue from your saved learning progress.</p>
                <Link href={"/learn/" + course.slug} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">Continue learning <ArrowRight className="size-4" /></Link>
              </div>
            ) : activePricings.length ? (
              <fieldset className="mt-5 space-y-3">
                <legend className="sr-only">Choose an access option</legend>
                {activePricings.map((pricing) => (
                  <label key={pricing.id} className="flex cursor-pointer items-start justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
                    <span className="flex min-w-0 items-start gap-3">
                      <input type="radio" name="course-pricing" value={pricing.id} checked={(selectedPricing?.id ?? "") === pricing.id} onChange={() => setSelectedPricingId(pricing.id)} className="mt-1 accent-[var(--primary)]" />
                      <span><span className="block font-semibold">{pricing.name || (pricing.accessDurationDays ? pricing.accessDurationDays + " days access" : "Lifetime access")}</span><span className="mt-1 block text-xs text-muted-foreground">{pricing.accessDurationDays ? pricing.accessDurationDays + " days access" : "Lifetime access"}</span></span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold">{pricing.isFree ? "Free" : formatPrice(pricing.price, pricing.currency)}</span>
                  </label>
                ))}
              </fieldset>
            ) : <p className="mt-4 text-sm text-muted-foreground">Pricing is not currently available for this course.</p>}
            {!ownedEnrollment && selectedPricing && (!isAuthenticated || enrollmentsQuery.isSuccess) ? <Button className="mt-6 w-full" onClick={addSelectedPricing}><ShoppingBag className="size-4" />{cartContainsSelectedPricing ? "Go to cart" : existingCourseItem ? "Update cart option" : "Add to cart"}</Button> : null}
            {!ownedEnrollment && isAuthenticated && enrollmentsQuery.isPending ? <p className="mt-5 text-center text-xs text-muted-foreground">Checking your existing course access…</p> : null}
            {!ownedEnrollment && isAuthenticated && enrollmentsQuery.isError ? <p className="mt-5 text-center text-xs text-destructive">We couldn’t verify existing access. Refresh before purchasing to avoid a duplicate order.</p> : null}
            <p className="mt-4 text-xs leading-5 text-muted-foreground">Your course access is activated after a successful checkout. Buying a course does not automatically register you as a Pathfinder student.</p>
            <div className="mt-6 space-y-3 border-t border-border pt-5 text-xs text-muted-foreground">
              <p className="flex items-center gap-2"><Check className="size-4 text-success" />Learn at your own pace</p>
              <p className="flex items-center gap-2"><Check className="size-4 text-success" />Track your learning progress</p>
              {course.issuesCertificate ? <p className="flex items-center gap-2"><Check className="size-4 text-success" />Certificate available when requirements are met</p> : null}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
