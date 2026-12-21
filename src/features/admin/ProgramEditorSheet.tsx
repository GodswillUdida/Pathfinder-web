"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { ActionButton, ErrorMessage, Field, PrimarySubmit, TextAreaField } from "@/features/admin/ui";
import { programmeFormSchema, type ProgrammeFormValues } from "@/features/admin/schemas";
import { ImageDropzone } from "./ImageDropzone";
import type { AdminProgram } from "./adminProgramsClient";
import { isImageUploadConfigured } from "./programImageUpload";

interface ProgramEditorSheetProps {
  open: boolean;
  /** null = creating a new programme. */
  program: AdminProgram | null;
  pending: boolean;
  /** Server error from the last save attempt. */
  error?: string;
  onClose: () => void;
  onSubmit: (values: ProgrammeFormValues, file: File | null) => void;
}

/**
 * Native <dialog> gives modal focus trapping, Escape-to-close and focus restoration
 * without extra dependencies. The form is mounted only while open, so it always
 * starts from the right defaults. Closing with unsaved edits asks before discarding.
 */
export function ProgramEditorSheet({ open, program, pending, error, onClose, onSubmit }: ProgramEditorSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const dirtyRef = useRef(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const handleDirtyChange = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const requestClose = () => {
    if (pending) return;
    if (dirtyRef.current) setConfirmDiscard(true);
    else onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="program-sheet-title"
      onClose={() => {
        dirtyRef.current = false;
        setConfirmDiscard(false);
        onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-none translate-x-full overflow-hidden border-l border-border bg-background p-0 text-foreground shadow-xl transition-transform duration-200 ease-out backdrop:bg-foreground/40 open:translate-x-0 starting:open:translate-x-full motion-reduce:transition-none sm:w-120"
    >
      {open ? (
        <ProgramForm
          key={program?.id ?? "new"}
          program={program}
          pending={pending}
          error={error}
          onRequestClose={requestClose}
          onDirtyChange={handleDirtyChange}
          onSubmit={onSubmit}
        />
      ) : null}

      {confirmDiscard ? (
        <div
          role="group"
          aria-label="Confirm discarding programme changes"
          className="absolute inset-x-0 bottom-0 z-10 grid gap-3 border-t border-border bg-background p-4 shadow-lg"
        >
          <div>
            <p id="discard-title" className="text-sm font-semibold text-foreground">
              Discard your changes?
            </p>
            <p id="discard-body" className="mt-0.5 text-sm leading-5 text-muted-foreground">
              Edits you haven’t saved will be lost.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <ActionButton autoFocus className="min-h-10 px-4 text-sm" onClick={() => setConfirmDiscard(false)}>
              Keep editing
            </ActionButton>
            <ActionButton
              variant="danger"
              className="min-h-10 px-4 text-sm"
              onClick={() => {
                dirtyRef.current = false;
                setConfirmDiscard(false);
                onClose();
              }}
            >
              Discard changes
            </ActionButton>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

function ProgramForm({
  program,
  pending,
  error,
  onRequestClose,
  onDirtyChange,
  onSubmit,
}: Pick<ProgramEditorSheetProps, "program" | "pending" | "error" | "onSubmit"> & {
  onRequestClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const editing = program !== null;
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProgrammeFormValues>({
    resolver: zodResolver(programmeFormSchema),
    mode: "onTouched",
    defaultValues: {
      title: program?.title ?? "",
      slug: program?.slug ?? "",
      description: program?.description ?? "",
      image: program?.image ?? "",
    },
  });

  useEffect(() => {
    onDirtyChange(isDirty || file !== null);
  }, [isDirty, file, onDirtyChange]);

  const image = useWatch({ control, name: "image" });
  const description = useWatch({ control, name: "description" });
  const title = useWatch({ control, name: "title" });
  const imageUrl = (image ?? "").trim();
  const descriptionLength = (description ?? "").length;

  return (
    <form noValidate onSubmit={handleSubmit((values) => onSubmit(values, file))} className="flex h-full flex-col">
      <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <h2 id="program-sheet-title" className="text-base font-semibold leading-6 text-foreground">
            {editing ? "Edit programme" : "New programme"}
          </h2>
          <p className="mt-0.5 text-sm leading-5 text-muted-foreground">
            {editing
              ? "Changes apply as soon as you save."
              : "New programmes are saved as drafts. Publish one when it’s ready."}
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestClose}
          disabled={pending}
          aria-label="Close editor"
          className="-mr-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <Field
          label="Title"
          autoFocus
          maxLength={200}
          placeholder="e.g. ICAN Professional"
          error={errors.title?.message}
          {...register("title")}
        />
        <TextAreaField
          label="Description"
          rows={5}
          maxLength={5000}
          hint={`${descriptionLength.toLocaleString("en-NG")} of 5,000 characters`}
          error={errors.description?.message}
          {...register("description")}
        />
        <Field
          label="Slug (optional)"
          placeholder="ican-professional"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          hint={
            editing && program?.status === "PUBLISHED"
              ? "This programme is published. Changing the slug changes its web address."
              : "Lowercase letters, numbers and hyphens. Used in the programme’s web address."
          }
          error={errors.slug?.message}
          {...register("slug")}
        />

        <div className="grid gap-3">
          <ImageDropzone
            file={file}
            currentUrl={imageUrl}
            title={title ?? ""}
            enabled={isImageUploadConfigured}
            error={fileError}
            onSelect={(next) => {
              setFile(next);
              setFileError("");
            }}
            onReject={setFileError}
            onClear={() => {
              setFileError("");
              if (file) setFile(null);
              else setValue("image", "", { shouldDirty: true, shouldValidate: true });
            }}
          />
          <Field
            label="Or use an image address"
            type="url"
            inputMode="url"
            placeholder="https://"
            disabled={file !== null}
            hint={file ? "A file is selected. Remove it to use an address instead." : undefined}
            error={errors.image?.message}
            {...register("image")}
          />
        </div>

        {error ? <ErrorMessage message={error} /> : null}
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-border bg-background px-5 py-4">
        <ActionButton className="min-h-10 px-4 text-sm" disabled={pending} onClick={onRequestClose}>
          Cancel
        </ActionButton>
        <PrimarySubmit pending={pending}>{editing ? "Save changes" : "Create draft"}</PrimarySubmit>
      </footer>
    </form>
  );
}