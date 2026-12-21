"use client";

import Link from "next/link";
import { ArrowUpRight, Users, BookOpen } from "lucide-react";
import { ActionButton, StatusBadge } from "@/features/admin/ui";
import type { AdminCohort, AdminCohortStatus } from "./adminCohortsClient";

const statusTone: Record<AdminCohortStatus, "neutral" | "warning" | "success" | "info"> = {
  DRAFT: "neutral",
  UPCOMING: "info",
  ACTIVE: "success",
  COMPLETED: "neutral",
  ARCHIVED: "neutral",
  CANCELLED: "warning",
};

const transitions: Record<AdminCohortStatus, AdminCohortStatus[]> = {
  DRAFT: ["UPCOMING", "CANCELLED"],
  UPCOMING: ["DRAFT", "ACTIVE", "CANCELLED"],
  ACTIVE: ["COMPLETED", "CANCELLED", "ARCHIVED"],
  COMPLETED: ["ARCHIVED"],
  CANCELLED: ["ARCHIVED"],
  ARCHIVED: [],
};

interface CohortRowProps {
  cohort: AdminCohort;
  busy: boolean;
  onEdit: () => void;
  onTransition: (status: AdminCohortStatus) => void;
  onDelete: () => void;
}

export function CohortRow({ cohort, busy, onEdit, onTransition, onDelete }: CohortRowProps) {
  const options = transitions[cohort.status];
  const canDelete = ["DRAFT", "CANCELLED", "ARCHIVED"].includes(cohort.status);

  return (
    <li className="grid gap-3 px-4 py-4 transition-colors hover:bg-muted/25 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center" aria-busy={busy || undefined}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            <Link href={`/admin/cohorts/${cohort.id}`} className="rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
              {cohort.name}
            </Link>
          </h3>
          <StatusBadge tone={statusTone[cohort.status]}>{cohort.status.toLowerCase()}</StatusBadge>
        </div>
        <p className="mt-1 break-all text-xs text-muted-foreground">/{cohort.slug}{cohort.centre ? ` · ${cohort.centre}` : " · No centre assigned"}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Users className="size-3.5" aria-hidden/>{cohort._count?.members ?? 0} members</span>
          <span className="inline-flex items-center gap-1.5"><BookOpen className="size-3.5" aria-hidden/>{cohort._count?.courses ?? 0} courses</span>
          <span>{cohort.capacity == null ? "Unlimited seats" : `Capacity ${cohort.capacity}`}</span>
          {cohort.startsAt ? <span>Starts {new Date(cohort.startsAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}</span> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        <Link href={`/admin/cohorts/${cohort.id}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring">
          Manage cohort <ArrowUpRight className="size-3.5" aria-hidden/>
        </Link>
        <ActionButton disabled={busy} onClick={onEdit}>Edit</ActionButton>
        {options.length ? (
          <label className="sr-only" htmlFor={`cohort-transition-${cohort.id}`}>Change status for {cohort.name}</label>
        ) : null}
        {options.length ? (
          <select
            id={`cohort-transition-${cohort.id}`}
            value=""
            disabled={busy}
            onChange={(event) => { if (event.target.value) onTransition(event.target.value as AdminCohortStatus); }}
            className="h-9 max-w-40 rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <option value="">Change status…</option>
            {options.map((status) => <option key={status} value={status}>{status.toLowerCase()}</option>)}
          </select>
        ) : null}
        {canDelete ? <ActionButton variant="danger" disabled={busy} onClick={onDelete}>Delete</ActionButton> : null}
      </div>
    </li>
  );
}
