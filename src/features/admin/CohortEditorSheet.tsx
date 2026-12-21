"use client";

import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { ActionButton, ErrorMessage, Field, PrimarySubmit, TextAreaField } from "@/features/admin/ui";
import { cohortFormSchema, type CohortFormValues } from "@/features/admin/schemas";
import type { AdminCohort } from "./adminCohortsClient";

interface CohortEditorSheetProps {
  open: boolean;
  cohort: AdminCohort | null;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (values: CohortFormValues) => void;
}

function toLocalDateTime(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function CohortEditorSheet({ open, cohort, pending, error, onClose, onSubmit }: CohortEditorSheetProps) {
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
    if (dirtyRef.current && !window.confirm("Discard your unsaved cohort changes?")) return;
    dirtyRef.current = false;
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="cohort-editor-title"
      onClose={() => onClose()}
      onCancel={(event) => { event.preventDefault(); requestClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) requestClose(); }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-none translate-x-full overflow-hidden border-l border-border bg-background p-0 text-foreground shadow-xl transition-transform duration-200 ease-out backdrop:bg-foreground/40 open:translate-x-0 starting:open:translate-x-full motion-reduce:transition-none sm:w-[32rem]"
    >
      {open ? (
        <CohortForm
          key={cohort?.id ?? "new"}
          cohort={cohort}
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

function CohortForm({
  cohort, pending, error, onClose, onDirtyChange, onSubmit,
}: {
  cohort: AdminCohort | null;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onSubmit: (values: CohortFormValues) => void;
}) {
  const { register, handleSubmit, formState: { errors, isDirty } } = useForm<CohortFormValues>({
    resolver: zodResolver(cohortFormSchema),
    mode: "onTouched",
    defaultValues: {
      name: cohort?.name ?? "",
      slug: cohort?.slug ?? "",
      description: cohort?.description ?? "",
      centre: cohort?.centre ?? "",
      startsAt: toLocalDateTime(cohort?.startsAt),
      endsAt: toLocalDateTime(cohort?.endsAt),
      capacity: cohort?.capacity == null ? "" : String(cohort.capacity),
    },
  });

  useEffect(() => { onDirtyChange(isDirty); }, [isDirty, onDirtyChange]);

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
      <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Learning operations</p>
          <h2 id="cohort-editor-title" className="mt-1 text-base font-semibold">{cohort ? "Edit cohort" : "Create cohort"}</h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">{cohort ? "Update the cohort record. Membership and teaching assignments remain unchanged." : "Create a draft cohort, then configure courses, instructors, offers and seats."}</p>
        </div>
        <button type="button" onClick={onClose} disabled={pending} aria-label="Close cohort editor" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
          <X className="size-4" aria-hidden="true"/>
        </button>
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        <Field label="Cohort name" maxLength={200} placeholder="e.g. ICAN May 2027 intake" error={errors.name?.message} {...register("name")} />
        <Field label="Slug" maxLength={120} placeholder="ican-may-2027" hint="Optional. Use lowercase letters, numbers and hyphens." error={errors.slug?.message} {...register("slug")} />
        <TextAreaField label="Description" rows={4} maxLength={5000} hint="Explain the cohort's learning focus and delivery format." error={errors.description?.message} {...register("description")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Centre / location" maxLength={200} placeholder="e.g. Ikeja centre" error={errors.centre?.message} {...register("centre")} />
          <Field label="Seat capacity" type="number" min={1} step={1} placeholder="Unlimited" hint="Leave blank for unlimited capacity." error={errors.capacity?.message} {...register("capacity")} />
          <Field label="Starts at" type="datetime-local" error={errors.startsAt?.message} {...register("startsAt")} />
          <Field label="Ends at" type="datetime-local" error={errors.endsAt?.message} {...register("endsAt")} />
        </div>
        {error ? <ErrorMessage message={error}/> : null}
      </div>
      <footer className="flex items-center justify-end gap-2 border-t border-border bg-background px-5 py-4">
        <ActionButton className="min-h-10 px-4 text-sm" disabled={pending} onClick={onClose}>Cancel</ActionButton>
        <PrimarySubmit pending={pending}>{cohort ? "Save changes" : "Create draft cohort"}</PrimarySubmit>
      </footer>
    </form>
  );
}
