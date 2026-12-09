"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { programApi } from "@/features/catalog/api";
import type { ProgramCatalogItem, ProgramPublicDetail } from "@/types/catalog";
import { intakeApi, type ApplicantApplicationPayload } from "../api";

type FormValues = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  lectureCenter: string;
  previousCenter: string;
  isNewStudent: boolean;
  level: string;
};

const initialValues: FormValues = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  lectureCenter: "",
  previousCenter: "",
  isNewStudent: true,
  level: "",
};

function FieldError({ children }: { children: string }) {
  return <p className="mt-1.5 text-xs text-destructive">{children}</p>;
}

function FormField({
  id,
  label,
  required,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}{required ? <span className="ml-1 text-destructive" aria-hidden>*</span> : null}
      </Label>
      {children}
    </div>
  );
}

export function ApplicantApplicationForm({ initialProgramId = "" }: { initialProgramId?: string }) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [programId, setProgramId] = useState(initialProgramId);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const programsQuery = useQuery({
    queryKey: ["application", "published-programs"],
    queryFn: () => programApi.list({ perPage: 100 }),
    staleTime: 5 * 60_000,
  });

  const programs = programsQuery.data?.data ?? [];
  const selectedProgram = programs.find((program) => program.id === programId);

  const programQuery = useQuery({
    queryKey: ["application", "program-courses", selectedProgram?.slug],
    queryFn: () => programApi.getBySlug(selectedProgram!.slug),
    enabled: Boolean(selectedProgram?.slug),
    staleTime: 5 * 60_000,
  });

  const programDetail = programQuery.data?.data as ProgramPublicDetail | undefined;
  const availableCourses = useMemo(
    () => programDetail?.courses.filter(({ course }) => course.status === "PUBLISHED") ?? [],
    [programDetail],
  );

  const updateValue = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  };

  const toggleCourse = (courseId: string) => {
    setSelectedCourseIds((current) =>
      current.includes(courseId)
        ? current.filter((id) => id !== courseId)
        : [...current, courseId],
    );
    setFieldErrors((current) => ({ ...current, papers: "" }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (values.fullName.trim().length < 2) next.fullName = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) next.email = "Enter a valid email address.";
    if (values.phone.trim().length < 10) next.phone = "Enter a valid phone number.";
    if (values.address.trim().length < 5) next.address = "Enter your residential address.";
    if (!programId) next.programId = "Choose a programme.";
    if (!selectedCourseIds.length) next.papers = "Select at least one course.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    const payload: ApplicantApplicationPayload = {
      fullName: values.fullName.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      address: values.address.trim(),
      isNewStudent: values.isNewStudent,
      programId,
      papers: selectedCourseIds,
      ...(values.lectureCenter.trim() ? { lectureCenter: values.lectureCenter.trim() } : {}),
      ...(values.previousCenter.trim() ? { previousCenter: values.previousCenter.trim() } : {}),
      ...(values.level.trim() ? { level: values.level.trim() } : {}),
    };

    setSubmitting(true);
    try {
      const response = await intakeApi.register(payload);
      const result = response.data;

      if (result && "verificationRequired" in result && result.verificationRequired) {
        const query = new URLSearchParams({
          pendingId: result.pendingId,
          email: payload.email,
          resendAvailableAt: result.resendAvailableAt,
        });
        router.push("/apply/verify?" + query.toString());
        return;
      }

      setSubmittedName(values.fullName.trim());
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "We couldn't submit your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedName) {
    return (
      <section className="mx-auto max-w-2xl border-y border-border py-14 text-center" aria-live="polite">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <p className="pf-eyebrow mt-6">Application received</p>
        <h1 className="mt-3 font-display text-title font-semibold tracking-tight">Thank you, {submittedName}.</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
          Your application has been submitted. You can sign in to continue using your Pathfinder account.
        </p>
        <a href="/dashboard" className="mt-7 inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
          Continue to Pathfinder <ArrowRight className="ml-2 size-4" />
        </a>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-9 max-w-2xl">
        <p className="pf-eyebrow">Student application</p>
        <h1 className="mt-3 font-display text-display font-semibold tracking-tight">Start your learning journey.</h1>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">
          Tell us a little about yourself, choose your programme and select the courses you intend to study.
          We’ll email you a verification code before creating your student account.
        </p>
      </div>

      {formError ? (
        <div role="alert" className="mb-6 flex gap-3 border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{formError}</p>
        </div>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="space-y-10">
        <section className="space-y-5">
          <div className="border-b border-border pb-3">
            <p className="pf-eyebrow">01 · Personal information</p>
            <h2 className="mt-2 font-display text-xl font-semibold">Your details</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="fullName" label="Full name" required>
              <Input id="fullName" autoComplete="name" value={values.fullName} onChange={(e) => updateValue("fullName", e.target.value)} aria-invalid={!!fieldErrors.fullName} placeholder="Your full name" />
              {fieldErrors.fullName ? <FieldError>{fieldErrors.fullName}</FieldError> : null}
            </FormField>
            <FormField id="email" label="Email address" required>
              <Input id="email" type="email" autoComplete="email" value={values.email} onChange={(e) => updateValue("email", e.target.value)} aria-invalid={!!fieldErrors.email} placeholder="you@example.com" />
              {fieldErrors.email ? <FieldError>{fieldErrors.email}</FieldError> : null}
            </FormField>
            <FormField id="phone" label="Phone number" required>
              <Input id="phone" type="tel" autoComplete="tel" value={values.phone} onChange={(e) => updateValue("phone", e.target.value)} aria-invalid={!!fieldErrors.phone} placeholder="+234..." />
              {fieldErrors.phone ? <FieldError>{fieldErrors.phone}</FieldError> : null}
            </FormField>
            <FormField id="address" label="Residential address" required>
              <Input id="address" autoComplete="street-address" value={values.address} onChange={(e) => updateValue("address", e.target.value)} aria-invalid={!!fieldErrors.address} placeholder="Street, city, state" />
              {fieldErrors.address ? <FieldError>{fieldErrors.address}</FieldError> : null}
            </FormField>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Are you new to Pathfinder?</legend>
            <div className="flex flex-wrap gap-3">
              {([{ value: true, label: "Yes, I’m new" }, { value: false, label: "I’m a returning student" }] as const).map((option) => (
                <label key={String(option.value)} className={`inline-flex cursor-pointer items-center gap-2 border px-4 py-3 text-sm transition-colors ${values.isNewStudent === option.value ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                  <input type="radio" name="isNewStudent" checked={values.isNewStudent === option.value} onChange={() => updateValue("isNewStudent", option.value)} />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="lectureCenter" label="Preferred lecture centre">
              <Input id="lectureCenter" value={values.lectureCenter} onChange={(e) => updateValue("lectureCenter", e.target.value)} placeholder="e.g. Ikeja" />
            </FormField>
            {!values.isNewStudent ? (
              <FormField id="previousCenter" label="Previous lecture centre">
                <Input id="previousCenter" value={values.previousCenter} onChange={(e) => updateValue("previousCenter", e.target.value)} placeholder="Previous centre (if applicable)" />
              </FormField>
            ) : null}
          </div>
        </section>

        <section className="space-y-5">
          <div className="border-b border-border pb-3">
            <p className="pf-eyebrow">02 · Academic selection</p>
            <h2 className="mt-2 font-display text-xl font-semibold">Choose your programme</h2>
            <p className="mt-1 text-sm text-muted-foreground">Your course options are loaded from the selected published programme.</p>
          </div>

          <FormField id="programId" label="Programme" required>
            <select
              id="programId"
              value={programId}
              onChange={(event) => { setProgramId(event.target.value); setSelectedCourseIds([]); setFieldErrors((current) => ({ ...current, programId: "", papers: "" })); }}
              disabled={programsQuery.isPending || programsQuery.isError || programs.length === 0}
              aria-invalid={!!fieldErrors.programId}
              className="h-11 w-full border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">Select a programme</option>
              {programs.map((program: ProgramCatalogItem) => <option key={program.id} value={program.id}>{program.title}</option>)}
            </select>
            {programsQuery.isPending ? <p className="mt-2 text-xs text-muted-foreground">Loading published programmes…</p> : null}
            {programsQuery.isError ? <p className="mt-2 text-xs text-destructive">Could not load programmes. Refresh and try again.</p> : null}
            {!programsQuery.isPending && !programsQuery.isError && programs.length === 0 ? <p className="mt-2 text-xs text-muted-foreground">There are no published programmes available right now.</p> : null}
            {fieldErrors.programId ? <FieldError>{fieldErrors.programId}</FieldError> : null}
          </FormField>

          {programId ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <Label>Courses / papers <span className="text-destructive">*</span></Label>
                <span className="text-xs text-muted-foreground">{selectedCourseIds.length} selected</span>
              </div>
              {programQuery.isPending ? (
                <div className="border-y border-border py-6 text-sm text-muted-foreground">Loading courses in this programme…</div>
              ) : programQuery.isError ? (
                <div role="alert" className="border-y border-destructive/30 py-5 text-sm text-destructive">Could not load this programme’s courses. Please select the programme again or retry.</div>
              ) : availableCourses.length ? (
                <div className="divide-y divide-border border-y border-border">
                  {availableCourses.map(({ course }) => (
                    <label key={course.id} className="flex cursor-pointer items-start gap-3 py-4">
                      <input type="checkbox" checked={selectedCourseIds.includes(course.id)} onChange={() => toggleCourse(course.id)} className="mt-1 size-4 accent-primary" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{course.title}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">{course.level.toLowerCase()}</span>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="border-y border-border py-6 text-sm text-muted-foreground">This programme currently has no published courses available for application.</div>
              )}
              {fieldErrors.papers ? <FieldError>{fieldErrors.papers}</FieldError> : null}
            </div>
          ) : null}

          <FormField id="level" label="Current level (optional)">
            <Input id="level" value={values.level} onChange={(e) => updateValue("level", e.target.value)} placeholder="e.g. ATS 1" />
          </FormField>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <a href="/programs" className="inline-flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Browse programmes
          </a>
          <Button type="submit" disabled={submitting || programsQuery.isPending || !programId || programQuery.isPending || availableCourses.length === 0} className="h-11 rounded-full px-6">
            {submitting ? <><Loader2 className="mr-2 size-4 animate-spin" /> Submitting…</> : <>Submit application <ArrowRight className="ml-2 size-4" /></>}
          </Button>
        </div>
      </form>
    </div>
  );
}
