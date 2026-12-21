"use client";

import Link from "next/link";
import { ActionButton, StatusBadge } from "@/features/admin/ui";
import { cn } from "@/lib/utils";
import { ProgramThumb } from "./ProgramThumb";
import type { AdminProgram, ProgramStatus } from "./adminProgramsClient";

const STATUS_TONE: Record<ProgramStatus, "success" | "warning" | "neutral"> = {
  PUBLISHED: "success",
  DRAFT: "warning",
  ARCHIVED: "neutral",
};

const dateFormat = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });

interface ProgramRowProps {
  program: AdminProgram;
  /** This row is the target of a running mutation. */
  busy: boolean;
  /** Any mutation is running; lifecycle actions are paused to avoid overlapping changes. */
  disabled: boolean;
  confirmingDelete: boolean;
  onEdit: () => void;
  onPublish: () => void;
  onArchive: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}

export function ProgramRow({
  program,
  busy,
  disabled,
  confirmingDelete,
  onEdit,
  onPublish,
  onArchive,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: ProgramRowProps) {
  const href = `/admin/programs/${program.id}`;

  return (
    <li
      aria-busy={busy || undefined}
      className={cn(
        "grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-4 gap-y-3 px-4 py-4 transition-colors sm:px-5 lg:grid-cols-[3.5rem_minmax(0,1fr)_auto] lg:items-center",
        confirmingDelete ? "bg-destructive/[0.04]" : "hover:bg-muted/30",
        busy && "opacity-70",
      )}
    >
      <ProgramThumb
        key={program.image ?? "none"}
        title={program.title}
        image={program.image}
        className="h-11 w-11 lg:h-14 lg:w-14"
      />

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="text-[15px] font-semibold leading-6 text-foreground">
            <Link
              href={href}
              className="rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
            >
              {program.title}
            </Link>
          </h3>
          <StatusBadge tone={STATUS_TONE[program.status]}>{program.status.toLowerCase()}</StatusBadge>
        </div>
        <p className="mt-0.5 line-clamp-2 max-w-prose text-sm leading-5 text-muted-foreground">
          {program.description}
        </p>
        <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span className="break-all">/{program.slug}</span>
          <span>
            Created <time dateTime={program.createdAt}>{dateFormat.format(new Date(program.createdAt))}</time>
          </span>
        </p>
      </div>

      <div className="col-start-2 lg:col-start-3">
        {confirmingDelete ? (
          <div
            role="group"
            aria-label={`Confirm deleting ${program.title}`}
            className="flex flex-wrap items-center gap-2 lg:justify-end"
          >
            <p className="w-full text-xs leading-5 text-foreground lg:w-auto lg:max-w-[14rem] lg:text-right">
              Delete this programme? You can undo right after.
            </p>
            <ActionButton autoFocus disabled={busy} onClick={onCancelDelete}>
              Cancel
            </ActionButton>
            <ActionButton variant="danger" disabled={busy} onClick={onConfirmDelete}>
              {busy ? "Deleting…" : "Delete programme"}
            </ActionButton>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 lg:justify-end">
            <Link
              href={href}
              className="inline-flex min-h-9 items-center justify-center rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Manage courses
            </Link>
            <ActionButton disabled={disabled} onClick={onEdit}>
              Edit
            </ActionButton>
            {program.status === "DRAFT" ? (
              <ActionButton variant="primary" disabled={disabled} onClick={onPublish}>
                Publish
              </ActionButton>
            ) : null}
            {program.status === "PUBLISHED" ? (
              <ActionButton disabled={disabled} onClick={onArchive}>
                Archive
              </ActionButton>
            ) : null}
            <ActionButton variant="danger" disabled={disabled} onClick={onAskDelete}>
              Delete
            </ActionButton>
          </div>
        )}
      </div>
    </li>
  );
}