"use client";

import type { ApplicantResponse } from "@/types/intake";
import { ActionButton, StatusBadge } from "@/features/admin/ui";

const dateFormat = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });

function statusTone(status: ApplicantResponse["status"]): "success" | "warning" | "danger" | "neutral" {
  if (status === "APPROVED") return "success";
  if (status === "PENDING") return "warning";
  if (status === "REJECTED") return "danger";
  return "neutral";
}

interface ApplicationRowProps {
  applicant: ApplicantResponse;
  busy: boolean;
  disabled: boolean;
  onMarkReviewed: () => void;
  onApprove: () => void;
  onReject: () => void;
}

export function ApplicationRow({
  applicant,
  busy,
  disabled,
  onMarkReviewed,
  onApprove,
  onReject,
}: ApplicationRowProps) {
  return (
    <li
      aria-busy={busy || undefined}
      className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-muted/30 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">{applicant.fullName}</h3>
          <StatusBadge tone={statusTone(applicant.status)}>{applicant.status.toLowerCase()}</StatusBadge>
        </div>
        <p className="mt-1 break-words text-sm text-muted-foreground">
          {applicant.email} <span aria-hidden="true">·</span> {applicant.phone}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {applicant.program?.title ?? "Programme not linked"}
          <span aria-hidden="true"> · </span>
          <time dateTime={applicant.createdAt}>
            {dateFormat.format(new Date(applicant.createdAt))}
          </time>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        {applicant.status === "PENDING" ? (
          <ActionButton disabled={disabled} onClick={onMarkReviewed}>
            {busy ? "Updating…" : "Mark reviewed"}
          </ActionButton>
        ) : null}
        {applicant.status !== "APPROVED" && applicant.status !== "REJECTED" ? (
          <>
            <ActionButton variant="primary" disabled={disabled} onClick={onApprove}>
              {busy ? "Updating…" : "Approve"}
            </ActionButton>
            <ActionButton variant="danger" disabled={disabled} onClick={onReject}>
              Reject
            </ActionButton>
          </>
        ) : null}
      </div>
    </li>
  );
}
