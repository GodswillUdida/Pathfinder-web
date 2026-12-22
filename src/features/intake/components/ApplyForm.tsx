"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, GraduationCap, MapPin, MonitorPlay, Users } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { Input } from "@/components/ui cpoy 1/input";
import { Label } from "@/components/ui cpoy 1/label";
import { programApi } from "@/features/catalog/api";
import { cohortApi } from "@/features/cohort/api";
import { intakeApi } from "@/features/intake/api";
import { useAuth } from "@/context/AuthContext";
import type { CreateApplicantRequest } from "@/types/intake";
import type { LearningMode } from "@/types/domain";

type FormValues = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  lectureCenter: string;
  previousCenter: string;
  isNewStudent: boolean;
  programId: string;
  learningMode: LearningMode;
  level: string;
  papers: string[];
  cohortOfferId: string;
  careerChallenges: string;
  referredBy: string;
  placeOfWork: string;
  position: string;
  sponsorName: string;
  sponsorPhone: string;
  sponsorEmail: string;
  sponsorLocation: string;
  sponsorWorkplace: string;
  password: string;
  confirmPassword: string;
  consent: boolean;
};

const initialValues: FormValues = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  lectureCenter: "",
  previousCenter: "",
  isNewStudent: true,
  programId: "",
  learningMode: "ONLINE",
  level: "",
  papers: [],
  cohortOfferId: "",
  careerChallenges: "",
  referredBy: "",
  placeOfWork: "",
  position: "",
  sponsorName: "",
  sponsorPhone: "",
  sponsorEmail: "",
  sponsorLocation: "",
  sponsorWorkplace: "",
  password: "",
  confirmPassword: "",
  consent: false,
};

const steps = [
  { label: "Study plan", description: "Programme, courses and delivery" },
  { label: "Your details", description: "Contact and personal information" },
  { label: "Background", description: "A little more about your goals" },
  { label: "Review", description: "Account and confirmation" },
] as const;

const modes: Array<{ value: LearningMode; title: string; description: string; icon: typeof MonitorPlay }> = [
  { value: "ONLINE", title: "Online learning", description: "Learn online at your pace, or join a structured online cohort.", icon: MonitorPlay },
  { value: "PHYSICAL", title: "Physical classes", description: "Attend scheduled classes at a Pathfinder learning centre.", icon: MapPin },
  { value: "HYBRID", title: "Hybrid learning", description: "Combine online study with scheduled in-person sessions.", icon: Users },
];

function money(value: string, currency: string) {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value));
  } catch {
    return currency + " " + value;
  }
}

function dateLabel(value: string | null) {
  if (!value) return "Schedule to be announced";
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value));
}

function Field({ id, label, hint, children }: { id?: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">{label}</Label>
      {children}
      {hint ? <p className="text-xs leading-5 text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function ApplyForm() {
  const router = useRouter();
  const { isAuthenticated, hydrated: authHydrated } = useAuth();
  const [values, setValues] = useState<FormValues>(initialValues);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const programsQuery = useQuery({
    queryKey: ["public-programs", "application"],
    queryFn: async () => (await programApi.list({ perPage: 20 })).data,
    staleTime: 5 * 60 * 1000,
  });

  const selectedProgram = programsQuery.data?.find((program) => program.id === values.programId);
  const programQuery = useQuery({
    queryKey: ["public-program-detail", selectedProgram?.slug],
    queryFn: async () => {
      if (!selectedProgram) throw new Error("Select a programme first.");
      return (await programApi.getBySlug(selectedProgram.slug)).data;
    },
    enabled: Boolean(selectedProgram?.slug),
    staleTime: 5 * 60 * 1000,
  });

  const cohortsQuery = useQuery({
    queryKey: ["public-cohorts", "application", values.learningMode],
    queryFn: async () => (await cohortApi.discover({ learningMode: values.learningMode, limit: 50 })).data,
    enabled: step === 0,
    staleTime: 60 * 1000,
  });

  const courses = useMemo(
    () => (programQuery.data?.courses ?? []).filter((item) => item.course.status === "PUBLISHED"),
    [programQuery.data],
  );

  const selectedOffer = (cohortsQuery.data ?? [])
    .flatMap((cohort) => cohort.offers.map((offer) => ({ cohort, offer })))
    .find((item) => item.offer.id === values.cohortOfferId) ?? null;

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  function toggleCourse(courseId: string) {
    setValues((current) => ({
      ...current,
      papers: current.papers.includes(courseId)
        ? current.papers.filter((id) => id !== courseId)
        : [...current.papers, courseId],
    }));
    setError(null);
  }

  function validateStep() {
    if (step === 0) {
      if (!values.programId) return "Choose a programme to continue.";
      if (courses.length === 0) return "This programme has no published courses available for application yet.";
      if (values.papers.length === 0) return "Select at least one course or paper.";
      if (values.cohortOfferId && !selectedOffer) return "The selected cohort offer is no longer available. Choose another or continue without one.";
      if (selectedOffer?.offer.includesCourseAccess) {
        const cohortCourseIds = new Set(selectedOffer.cohort.courses.map((course) => course.courseId));
        if (!values.papers.every((courseId) => cohortCourseIds.has(courseId))) {
          return "This cohort offer includes course access. Select only courses assigned to this cohort, or choose another offer.";
        }
      }
    }
    if (step === 1) {
      if (values.fullName.trim().length < 2) return "Enter your full name.";
      if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) return "Enter a valid email address.";
      if (values.phone.replace(/\D/g, "").length < 10) return "Enter a valid phone number.";
      if (values.address.trim().length < 5) return "Enter your residential address.";
    }
    if (step === 2 && values.learningMode !== "ONLINE" && !values.cohortOfferId && !values.lectureCenter.trim()) {
      return "Add your preferred lecture centre, or select an available cohort.";
    }
    if (step === 3) {
      if (!isAuthenticated && values.password.length < 8) return "Create a password with at least 8 characters.";
      if (!isAuthenticated && values.password !== values.confirmPassword) return "Your passwords do not match.";
      if (!values.consent) return "Please confirm that your information is accurate and accept the privacy notice.";
    }
    return null;
  }

  function nextStep() {
    const message = validateStep();
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function submitApplication() {
    const message = validateStep();
    if (message) {
      setError(message);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload: CreateApplicantRequest = {
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        address: values.address.trim(),
        isNewStudent: values.isNewStudent,
        programId: values.programId,
        learningMode: values.learningMode,
        papers: values.papers,
        ...(values.lectureCenter.trim() ? { lectureCenter: values.lectureCenter.trim() } : {}),
        ...(values.previousCenter.trim() ? { previousCenter: values.previousCenter.trim() } : {}),
        ...(values.level ? { level: values.level } : {}),
        ...(values.careerChallenges.trim() ? { careerChallenges: values.careerChallenges.trim() } : {}),
        ...(values.referredBy.trim() ? { referredBy: values.referredBy.trim() } : {}),
        ...(values.cohortOfferId ? { cohortOfferId: values.cohortOfferId } : {}),
        ...(!isAuthenticated ? { password: values.password } : {}),
        ...((values.placeOfWork.trim() || values.position.trim()) ? {
          employment: {
            ...(values.placeOfWork.trim() ? { placeOfWork: values.placeOfWork.trim() } : {}),
            ...(values.position.trim() ? { position: values.position.trim() } : {}),
          },
        } : {}),
        ...((values.sponsorName.trim() || values.sponsorPhone.trim() || values.sponsorEmail.trim() || values.sponsorLocation.trim() || values.sponsorWorkplace.trim()) ? {
          sponsor: {
            ...(values.sponsorName.trim() ? { name: values.sponsorName.trim() } : {}),
            ...(values.sponsorPhone.trim() ? { phone: values.sponsorPhone.trim() } : {}),
            ...(values.sponsorEmail.trim() ? { email: values.sponsorEmail.trim() } : {}),
            ...(values.sponsorLocation.trim() ? { location: values.sponsorLocation.trim() } : {}),
            ...(values.sponsorWorkplace.trim() ? { workplace: values.sponsorWorkplace.trim() } : {}),
          },
        } : {}),
      };

      const response = await intakeApi.register(payload);
      if (!response.success) throw new Error(response.message || "Your application could not be submitted.");
      if ("verificationRequired" in response.data) {
        const verifyUrl = "/apply/verify?pending=" + encodeURIComponent(response.data.pendingId)
          + "&expires=" + encodeURIComponent(response.data.codeExpiresAt)
          + "&resend=" + encodeURIComponent(response.data.resendAvailableAt)
          + (values.cohortOfferId ? "&offerId=" + encodeURIComponent(values.cohortOfferId) : "");
        router.push(verifyUrl);
        return;
      }
      if (values.cohortOfferId) {
        router.push("/checkout/cohort?offerId=" + encodeURIComponent(values.cohortOfferId));
        return;
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your application could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!authHydrated) {
    return <section className="page-container section-y"><div className="mx-auto h-[34rem] max-w-6xl animate-pulse rounded-xl bg-secondary" /></section>;
  }

  if (submitted) {
    return (
      <section className="page-container section-y">
        <div className="mx-auto max-w-2xl border border-border bg-card p-8 text-center sm:p-12">
          <CheckCircle2 className="mx-auto size-12 text-success" />
          <p className="pf-eyebrow mt-6">Application received</p>
          <h1 className="mt-3 font-display text-headline font-semibold tracking-tight">You’re on your way.</h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-muted-foreground">
            Your application has been saved to your Pathfinder account. You can review your learning options and continue from your dashboard.
          </p>
          {selectedOffer ? <p className="mt-4 text-sm font-medium">{selectedOffer.cohort.name} · {selectedOffer.offer.name}</p> : null}
          <Button className="mt-8" onClick={() => router.push("/dashboard")}>Continue to dashboard <ArrowRight className="size-4" /></Button>
        </div>
      </section>
    );
  }

  return (
    <section className="page-container section-y">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(250px,0.72fr)_minmax(0,1.5fr)] lg:gap-16">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="pf-eyebrow">Start with Pathfinder</p>
          <h1 className="mt-4 max-w-md font-display text-headline font-semibold leading-[1.08] tracking-tight">
            Build a learning path that moves you forward.
          </h1>
          <p className="mt-5 max-w-sm text-sm leading-6 text-muted-foreground">
            Tell us what you want to study and how you want to learn. You can join a cohort now or choose one later.
          </p>

          <div className="mt-10 space-y-1">
            {steps.map((item, index) => (
              <div key={item.label} className={"flex gap-3 border-l-2 py-3 pl-4 " + (index === step ? "border-primary" : index < step ? "border-success" : "border-border")}>
                <span className={"mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold " + (index < step ? "bg-success text-white" : index === step ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>
                  {index < step ? <Check className="size-3.5" /> : index + 1}
                </span>
                <div>
                  <p className={"text-sm font-semibold " + (index === step ? "text-foreground" : "text-muted-foreground")}>{item.label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 border-t border-border pt-5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><CheckCircle2 className="size-4 text-success" /> No payment required to apply</div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">Course access and cohort membership are confirmed separately through payment or an authorised assignment.</p>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex items-center justify-between border-b border-border pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Application · Step {step + 1} of {steps.length}</p>
              <h2 className="mt-2 font-display text-title font-semibold">{steps[step].label}</h2>
            </div>
            <span className="text-sm tabular-nums text-muted-foreground">{Math.round(((step + 1) / steps.length) * 100)}%</span>
          </div>
          <div className="mt-8 space-y-8">
            {step === 0 ? (
              <>
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold">What would you like to study?</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Choose a published programme to see its available courses.</p>
                  </div>
                  {programsQuery.isPending ? <div className="h-12 animate-pulse rounded-lg bg-secondary" /> : null}
                  {programsQuery.isError ? <p role="alert" className="text-sm text-destructive">Programmes could not be loaded. Refresh and try again.</p> : null}
                  <select value={values.programId} onChange={(event) => {
                    setValues((current) => ({ ...current, programId: event.target.value, papers: [], cohortOfferId: "" }));
                    setError(null);
                  }} className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Choose a programme">
                    <option value="">Select a programme</option>
                    {(programsQuery.data ?? []).map((program) => <option key={program.id} value={program.id}>{program.title}</option>)}
                  </select>
                </div>

                {values.programId ? (
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold">Choose your courses or papers</h3>
                      <p className="mt-1 text-sm text-muted-foreground">Select everything you intend to study in this programme.</p>
                    </div>
                    {programQuery.isPending ? <div className="h-24 animate-pulse rounded-lg bg-secondary" /> : null}
                    {programQuery.isError ? <p role="alert" className="text-sm text-destructive">Courses could not be loaded. Please try again.</p> : null}
                    <div className="divide-y divide-border border-y border-border">
                      {courses.map(({ course }) => (
                        <label key={course.id} className="flex cursor-pointer items-start gap-3 py-4">
                          <input type="checkbox" checked={values.papers.includes(course.id)} onChange={() => toggleCourse(course.id)} className="mt-1 size-4 accent-[var(--brand-600)]" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">{course.title}</span>
                            <span className="mt-1 block text-xs text-muted-foreground">{course.level.toLowerCase()} · {course.totalDurationSeconds ? Math.round(course.totalDurationSeconds / 3600) + " hrs" : "Self-paced content"}</span>
                          </span>
                          <span className="text-xs text-muted-foreground">{values.papers.includes(course.id) ? "Selected" : "Add"}</span>
                        </label>
                      ))}
                      {!programQuery.isPending && courses.length === 0 ? <p className="py-5 text-sm text-muted-foreground">No published courses are currently available in this programme.</p> : null}
                    </div>
                    <p className="text-xs text-muted-foreground">{values.papers.length} course{values.papers.length === 1 ? "" : "s"} selected</p>
                  </div>
                ) : null}

                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold">How would you like to learn?</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Cohorts are structured learning groups. They can be online, physical or hybrid.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {modes.map((mode) => {
                      const Icon = mode.icon;
                      const active = values.learningMode === mode.value;
                      return (
                        <button key={mode.value} type="button" onClick={() => {
                          setValues((current) => ({ ...current, learningMode: mode.value, cohortOfferId: "" }));
                          setError(null);
                        }} className={"min-h-36 rounded-xl border p-4 text-left transition-colors " + (active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card hover:border-foreground/30")}>
                          <Icon className={"size-5 " + (active ? "text-primary" : "text-muted-foreground")} />
                          <span className="mt-3 block text-sm font-semibold">{mode.title}</span>
                          <span className="mt-1 block text-xs leading-5 text-muted-foreground">{mode.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold">Join a cohort (optional)</h3>
                      <p className="mt-1 text-sm text-muted-foreground">You can apply without choosing a cohort and decide later.</p>
                    </div>
                    {values.cohortOfferId ? <button type="button" onClick={() => update("cohortOfferId", "")} className="text-xs font-semibold text-primary hover:underline">Clear selection</button> : null}
                  </div>
                  {cohortsQuery.isPending ? <div className="h-20 animate-pulse rounded-lg bg-secondary" /> : null}
                  {cohortsQuery.isError ? <p className="text-sm text-destructive">Cohorts could not be loaded. You can still apply without selecting one.</p> : null}
                  <div className="space-y-3">
                    {(cohortsQuery.data ?? []).map((cohort) => (
                      <div key={cohort.id} className="rounded-xl border border-border p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold">{cohort.name}</p>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" />{cohort.centre || "Online learning group"}</p>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock3 className="size-3.5" />{dateLabel(cohort.startsAt)}{cohort.endsAt ? " – " + dateLabel(cohort.endsAt) : ""}</p>
                          </div>
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">{cohort.learningMode.toLowerCase()}</span>
                        </div>
                        <div className="mt-4 space-y-2">
                          {cohort.offers.map((offer) => (
                            <label key={offer.id} className={"flex cursor-pointer items-center gap-3 rounded-lg border p-3 " + (values.cohortOfferId === offer.id ? "border-primary bg-primary/5" : "border-border")}>
                              <input type="radio" name="cohortOffer" checked={values.cohortOfferId === offer.id} onChange={() => {
                                setValues((current) => ({ ...current, cohortOfferId: offer.id, lectureCenter: cohort.centre || current.lectureCenter }));
                                setError(null);
                              }} className="size-4 accent-[var(--brand-600)]" />
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium">{offer.name}</span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">{offer.includesCourseAccess ? "Includes access to cohort courses" : "Cohort membership"}</span>
                              </span>
                              <span className="shrink-0 text-sm font-semibold">{money(offer.price, offer.currency)}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                    {!cohortsQuery.isPending && (cohortsQuery.data ?? []).length === 0 ? (
                      <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">There are no open {values.learningMode.toLowerCase()} cohorts right now. You can still submit your application and choose a cohort later.</p>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}

            {step === 1 ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="applicant-full-name" label="Full name"><Input id="applicant-full-name" autoComplete="name" value={values.fullName} onChange={(e) => update("fullName", e.target.value)} placeholder="Your full name" /></Field>
                <Field id="applicant-email" label="Email address"><Input id="applicant-email" type="email" autoComplete="email" value={values.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" /></Field>
                <Field id="applicant-phone" label="Phone number"><Input id="applicant-phone" type="tel" autoComplete="tel" value={values.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+234..." /></Field>
                <Field id="applicant-address" label="Residential address"><Input id="applicant-address" autoComplete="street-address" value={values.address} onChange={(e) => update("address", e.target.value)} placeholder="Street, area and city" /></Field>
                <div className="sm:col-span-2">
                  <Field label="Are you new to Pathfinder?">
                    <div className="flex gap-3">
                      {[{ value: true, label: "Yes, I'm new" }, { value: false, label: "I'm a returning student" }].map((item) => (
                        <button key={String(item.value)} type="button" onClick={() => update("isNewStudent", item.value)} className={"rounded-lg border px-4 py-3 text-sm " + (values.isNewStudent === item.value ? "border-primary bg-primary/5 font-semibold" : "border-border text-muted-foreground")}>{item.label}</button>
                      ))}
                    </div>
                  </Field>
                </div>
                {!values.isNewStudent ? <div className="sm:col-span-2"><Field id="previous-centre" label="Previous learning centre"><Input id="previous-centre" value={values.previousCenter} onChange={(e) => update("previousCenter", e.target.value)} placeholder="Where did you previously study?" /></Field></div> : null}
                {values.learningMode !== "ONLINE" && !selectedOffer ? <div className="sm:col-span-2"><Field id="lecture-centre" label="Preferred lecture centre" hint="You can update this later if your preferred location changes."><Input id="lecture-centre" value={values.lectureCenter} onChange={(e) => update("lectureCenter", e.target.value)} placeholder="e.g. Ikeja learning centre" /></Field></div> : null}
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-7">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="applicant-level" label="Current academic level" hint="Optional"><Input id="applicant-level" value={values.level} onChange={(e) => update("level", e.target.value)} placeholder="e.g. ATS 1, ATS 2, Foundation" /></Field>
                  <Field id="applicant-referral" label="How did you hear about Pathfinder?" hint="Optional"><Input id="applicant-referral" value={values.referredBy} onChange={(e) => update("referredBy", e.target.value)} placeholder="Referral, social media, etc." /></Field>
                </div>
                <div className="space-y-3 border-t border-border pt-6">
                  <div><h3 className="text-sm font-semibold">Employment information</h3><p className="mt-1 text-xs text-muted-foreground">Optional — helps us understand your learning context.</p></div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="applicant-workplace" label="Place of work"><Input id="applicant-workplace" value={values.placeOfWork} onChange={(e) => update("placeOfWork", e.target.value)} placeholder="Organisation" /></Field>
                    <Field id="applicant-position" label="Position"><Input id="applicant-position" value={values.position} onChange={(e) => update("position", e.target.value)} placeholder="Your role" /></Field>
                  </div>
                </div>
                <div className="space-y-3 border-t border-border pt-6">
                  <div><h3 className="text-sm font-semibold">Sponsor information</h3><p className="mt-1 text-xs text-muted-foreground">If someone is sponsoring your studies, you can provide their details.</p></div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="sponsor-name" label="Sponsor name"><Input id="sponsor-name" value={values.sponsorName} onChange={(e) => update("sponsorName", e.target.value)} placeholder="Full name" /></Field>
                    <Field id="sponsor-phone" label="Sponsor phone"><Input id="sponsor-phone" value={values.sponsorPhone} onChange={(e) => update("sponsorPhone", e.target.value)} placeholder="Phone number" /></Field>
                    <Field id="sponsor-email" label="Sponsor email"><Input id="sponsor-email" type="email" value={values.sponsorEmail} onChange={(e) => update("sponsorEmail", e.target.value)} placeholder="Email address" /></Field>
                    <Field id="sponsor-location" label="Sponsor location"><Input id="sponsor-location" value={values.sponsorLocation} onChange={(e) => update("sponsorLocation", e.target.value)} placeholder="City or area" /></Field>
                    <div className="sm:col-span-2"><Field id="sponsor-workplace" label="Sponsor workplace"><Input id="sponsor-workplace" value={values.sponsorWorkplace} onChange={(e) => update("sponsorWorkplace", e.target.value)} placeholder="Organisation (optional)" /></Field></div>
                  </div>
                </div>
                <div className="border-t border-border pt-6">
                  <Field id="career-challenges" label="What would you like us to know about your learning or career goals?" hint="Optional. Maximum 500 characters.">
                    <textarea maxLength={500} id="career-challenges" rows={4} value={values.careerChallenges} onChange={(e) => update("careerChallenges", e.target.value)} placeholder="Share any challenges, goals or support you may need..." className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  </Field>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-7">
                <div className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2"><GraduationCap className="size-5 text-primary" /><h3 className="text-sm font-semibold">Application summary</h3></div>
                  <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs text-muted-foreground">Programme</dt><dd className="mt-1 font-medium">{selectedProgram?.title || "Not selected"}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Learning mode</dt><dd className="mt-1 font-medium">{values.learningMode.toLowerCase()}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Courses</dt><dd className="mt-1 font-medium">{courses.filter(({ course }) => values.papers.includes(course.id)).map(({ course }) => course.title).join(", ") || "None selected"}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Cohort</dt><dd className="mt-1 font-medium">{selectedOffer ? selectedOffer.cohort.name + " · " + selectedOffer.offer.name : "Not selected — choose later"}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Applicant</dt><dd className="mt-1 font-medium">{values.fullName}</dd></div>
                  </dl>
                </div>
                {!isAuthenticated ? (
                  <div className="space-y-4">
                    <div><h3 className="text-sm font-semibold">Create your Pathfinder account</h3><p className="mt-1 text-sm text-muted-foreground">We’ll verify your email before creating your account and student profile.</p></div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field id="applicant-password" label="Password"><Input id="applicant-password" type="password" autoComplete="new-password" value={values.password} onChange={(e) => update("password", e.target.value)} placeholder="At least 8 characters" /></Field>
                      <Field id="confirm-applicant-password" label="Confirm password"><Input id="confirm-applicant-password" type="password" autoComplete="new-password" value={values.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} placeholder="Enter it again" /></Field>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-success/30 bg-success/5 p-4 text-sm text-success">You’re signed in. This application will be attached to your existing Pathfinder account.</div>
                )}
                <label className="flex items-start gap-3 border-t border-border pt-5 text-sm leading-6">
                  <input type="checkbox" checked={values.consent} onChange={(e) => update("consent", e.target.checked)} className="mt-1 size-4 accent-[var(--brand-600)]" />
                  <span>I confirm that the information provided is accurate and agree to Pathfinder processing it to manage my application. Read the <Link href="/legal/privacy" className="font-semibold text-primary underline-offset-2 hover:underline">Privacy Notice</Link>.</span>
                </label>
              </div>
            ) : null}

            {error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

            <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
              <Button type="button" variant="outline" disabled={step === 0 || submitting} onClick={() => { setStep((current) => current - 1); setError(null); }}><ArrowLeft className="size-4" /> Back</Button>
              {step < steps.length - 1 ? (
                <Button type="button" onClick={nextStep}>Continue <ArrowRight className="size-4" /></Button>
              ) : (
                <Button type="button" disabled={submitting} onClick={() => void submitApplication()}>{submitting ? "Submitting application…" : "Submit application"} <ArrowRight className="size-4" /></Button>
              )}
            </div>
            <p className="text-center text-xs text-muted-foreground">Your application does not create a course enrolment or reserve a cohort seat. Any applicable checkout happens separately.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
