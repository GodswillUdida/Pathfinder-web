"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { ActionButton, ErrorMessage, Field, PrimarySubmit, TextAreaField } from "@/features/admin/ui";
import { courseFormSchema, type CourseFormValues } from "@/features/admin/schemas";
import { listProgramOptions, courseKeys, type AdminCourse, type AdminProgramOption } from "./adminCoursesClient";

interface CourseEditorSheetProps {
  open: boolean;
  course: AdminCourse | null;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (values: CourseFormValues) => void;
}

export function CourseEditorSheet({ open, course, pending, error, onClose, onSubmit }: CourseEditorSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const dirtyRef = useRef(false);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const requestClose = () => {
    if (pending) return;
    if (dirtyRef.current && !window.confirm("Discard your unsaved course changes?")) return;
    dirtyRef.current = false;
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="course-editor-title"
      onClose={() => onClose()}
      onCancel={(event) => { event.preventDefault(); requestClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) requestClose(); }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-none translate-x-full overflow-hidden border-l border-border bg-background p-0 text-foreground shadow-xl transition-transform duration-200 ease-out backdrop:bg-foreground/40 open:translate-x-0 starting:open:translate-x-full motion-reduce:transition-none sm:w-[34rem]"
    >
      {open ? (
        <CourseForm
          key={course?.id ?? "new"}
          course={course}
          pending={pending}
          error={error}
          onClose={requestClose}
          onDirtyChange={(dirty) => { dirtyRef.current = dirty; }}
          onSubmit={onSubmit}
        />
      ) : null}
    </dialog>
  );
}

function CourseForm({
  course, pending, error, onClose, onDirtyChange, onSubmit,
}: {
  course: AdminCourse | null;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onSubmit: (values: CourseFormValues) => void;
}) {
  const [programSearch, setProgramSearch] = useState("");
  const debouncedProgramSearch = useDebouncedValue(programSearch, 250).trim();
  const programs = useQuery({
    queryKey: courseKeys.programs(debouncedProgramSearch),
    queryFn: () => listProgramOptions(debouncedProgramSearch),
    enabled: !course,
  });

  const { register, handleSubmit, control, setValue, formState: { errors, isDirty } } = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    mode: "onTouched",
    defaultValues: {
      title: course?.title ?? "",
      code: course?.code ?? "",
      description: course?.description ?? "",
      level: course?.level ?? "BEGINNER",
      programId: course ? "existing-course" : "",
      pricingName: "Standard",
      price: "0",
      currency: "NGN",
      isFree: false,
      accessDays: "",
      thumbnail: course?.thumbnail ?? "",
      videoPreview: course?.videoPreview ?? "",
      issuesCertificate: course?.issuesCertificate ?? false,
    },
  });
  const isFree = useWatch({ control, name: "isFree" });
  useEffect(() => { onDirtyChange(isDirty); }, [isDirty, onDirtyChange]);

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
      <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Learning catalogue</p>
          <h2 id="course-editor-title" className="mt-1 text-base font-semibold">{course ? "Edit course" : "Create course"}</h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">{course ? "Update course details. Existing pricing tiers are preserved." : "Create a draft course and its initial pricing tier."}</p>
        </div>
        <button type="button" onClick={onClose} disabled={pending} aria-label="Close course editor" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
          <X className="size-4" aria-hidden="true"/>
        </button>
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {!course ? (
          <section className="space-y-3 border-b border-border pb-4">
            <div>
              <h3 className="text-sm font-semibold">Programme placement</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">A course must belong to a programme when it is created.</p>
            </div>
            <Field label="Find programme" value={programSearch} onChange={(event) => setProgramSearch(event.target.value)} placeholder="Search programme title"/>
            <label className="grid gap-1.5 text-sm font-medium text-foreground">
              Programme
              <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-invalid={!!errors.programId} {...register("programId")}>
                <option value="">Select a programme</option>
                {(programs.data ?? []).map((program: AdminProgramOption) => <option key={program.id} value={program.id}>{program.title} · {program.status.toLowerCase()}</option>)}
              </select>
              {errors.programId ? <span className="text-xs text-destructive">{errors.programId.message}</span> : null}
              {programs.isError ? <span role="alert" className="text-xs text-destructive">{programs.error.message}</span> : null}
            </label>
          </section>
        ) : null}

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Course details</h3>
          <Field label="Course title" maxLength={200} placeholder="e.g. Financial Reporting" error={errors.title?.message} {...register("title")}/>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Course code" maxLength={50} placeholder="e.g. FR-201" error={errors.code?.message} {...register("code")}/>
            <label className="grid gap-1.5 text-sm font-medium text-foreground">Level
              <select className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" {...register("level")}>
                {(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"] as const).map((level) => <option key={level} value={level}>{level.toLowerCase()}</option>)}
              </select>
            </label>
          </div>
          <TextAreaField label="Description" rows={4} maxLength={5000} error={errors.description?.message} {...register("description")}/>
          <Field label="Thumbnail URL (optional)" type="url" inputMode="url" placeholder="https://" error={errors.thumbnail?.message} {...register("thumbnail")}/>
          <Field label="Preview video URL (optional)" type="url" inputMode="url" placeholder="https://" error={errors.videoPreview?.message} {...register("videoPreview")}/>
          <label className="flex min-h-11 items-center gap-3 rounded-md border border-border px-3 text-sm">
            <input type="checkbox" className="size-4 accent-primary" {...register("issuesCertificate")}/>
            <span>Course issues a completion certificate</span>
          </label>
        </section>

        {!course ? (
          <section className="space-y-3 border-t border-border pt-4">
            <div>
              <h3 className="text-sm font-semibold">Initial pricing</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">This creates the first active pricing tier. Additional pricing management is not exposed by the current API.</p>
            </div>
            <Field label="Pricing tier name" maxLength={100} error={errors.pricingName?.message} {...register("pricingName")}/>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Price" type="number" min={0} step="0.01" disabled={isFree} error={errors.price?.message} {...register("price")}/>
              <Field label="Currency" maxLength={3} placeholder="NGN" error={errors.currency?.message} {...register("currency")}/>
              <Field label="Access duration in days" type="number" min={1} max={3650} placeholder="Lifetime access" hint="Leave blank for lifetime access." error={errors.accessDays?.message} {...register("accessDays")}/>
            </div>
            <label className="flex min-h-11 items-center gap-3 rounded-md border border-border px-3 text-sm">
              <input type="checkbox" className="size-4 accent-primary" checked={isFree} onChange={(event) => {
                setValue("isFree", event.target.checked, { shouldDirty: true });
                if (event.target.checked) setValue("price", "0", { shouldDirty: true, shouldValidate: true });
              }}/>
              <span>Free course</span>
            </label>
          </section>
        ) : (
          <p className="rounded-md border border-border bg-muted/30 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
            Pricing tiers are intentionally not editable here. The backend has no separate pricing management endpoint, and existing prices are preserved.
          </p>
        )}
        {error ? <ErrorMessage message={error}/> : null}
      </div>
      <footer className="flex items-center justify-end gap-2 border-t border-border bg-background px-5 py-4">
        <ActionButton className="min-h-10 px-4 text-sm" disabled={pending} onClick={onClose}>Cancel</ActionButton>
        <PrimarySubmit pending={pending}>{course ? "Save changes" : "Create draft course"}</PrimarySubmit>
      </footer>
    </form>
  );
}
