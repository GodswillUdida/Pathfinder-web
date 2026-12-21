"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Search } from "lucide-react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { intakeApi } from "@/features/intake/api";
import type { ApplicantResponse } from "@/types/intake";
import { PageHeader } from "@/features/dashboard/parts";
import {
  ActionButton,
  ErrorMessage,
  PaginationBar,
  Skeleton,
  StatusBadge,
} from "@/features/admin/ui";
import { cn } from "@/lib/utils";
import { ApplicationRow } from "./ApplicationRow";

const PAGE_SIZE = 20;
const STATUS_OPTIONS: { value: ApplicantResponse["status"] | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "REVIEWED", label: "Reviewed" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

type ApplicationFilters = {
  status: ApplicantResponse["status"] | "";
  search: string;
  page: number;
};

async function listApplications(filters: ApplicationFilters) {
  const response = await intakeApi.listApplicants({
    page: filters.page,
    limit: PAGE_SIZE,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.search ? { search: filters.search } : {}),
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  if (!response.success || !response.data) {
    throw new Error(response.message ?? "Could not load applications.");
  }
  return { items: response.data, pagination: response.meta?.pagination };
}

type ApplicationListResult = Awaited<ReturnType<typeof listApplications>>;

const applicationKeys = {
  all: ["admin", "applications"] as const,
  list: (filters: ApplicationFilters) => ["admin", "applications", filters] as const,
};

function parseStatus(value: string | null): ApplicantResponse["status"] | "" {
  const candidate = value?.toUpperCase();
  return STATUS_OPTIONS.some((option) => option.value === candidate && option.value !== "")
    ? (candidate as ApplicantResponse["status"])
    : "";
}

export function AdminApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsFallback />}>
      <ApplicationsWorkspace />
    </Suspense>
  );
}

function ApplicationsFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Admissions"
        title="Applications"
        description="Review applicant records and manage admission decisions."
      />
      <div className="overflow-hidden rounded-lg border border-border bg-card p-4">
        <Skeleton className="h-10 w-full sm:w-96" />
      </div>
    </div>
  );
}

function ApplicationsWorkspace() {
  const client = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const status = parseStatus(params.get("status"));
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const urlSearch = params.get("q") ?? "";
  const [searchInput, setSearchInput] = useState(urlSearch);
  const search = useDebouncedValue(searchInput, 250).trim();
  const searchRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const navigate = useCallback(
    (patch: { status?: ApplicantResponse["status"] | ""; page?: number; q?: string }, mode: "push" | "replace" = "push") => {
      const next = new URLSearchParams(params.toString());
      if (patch.status !== undefined) {
        if (patch.status) next.set("status", patch.status.toLowerCase());
        else next.delete("status");
        next.delete("page");
      }
      if (patch.q !== undefined) {
        if (patch.q) next.set("q", patch.q);
        else next.delete("q");
        next.delete("page");
      }
      if (patch.page !== undefined) {
        if (patch.page > 1) next.set("page", String(patch.page));
        else next.delete("page");
      }
      const query = next.toString();
      router[mode](query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    navigate({ q: search }, "replace");
    // Search is debounced; the URL is the shareable source of truth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filters = useMemo<ApplicationFilters>(
    () => ({ status, search, page }),
    [status, search, page],
  );

  const applications = useQuery({
    queryKey: applicationKeys.list(filters),
    queryFn: () => listApplications(filters),
    placeholderData: keepPreviousData,
  });

  const update = useMutation({
    mutationFn: async ({
      applicant,
      nextStatus,
    }: {
      applicant: ApplicantResponse;
      nextStatus: "REVIEWED" | "APPROVED" | "REJECTED";
    }) => {
      const response = await intakeApi.updateApplicantStatus(applicant.id, { status: nextStatus });
      if (!response.success) throw new Error(response.message ?? "Could not update application.");
    },
    onMutate: async ({ applicant, nextStatus }) => {
      setError("");
      setNotice("");
      await client.cancelQueries({ queryKey: applicationKeys.all });
      const snapshot = client.getQueriesData<ApplicationListResult>({ queryKey: applicationKeys.all });
      client.setQueriesData<ApplicationListResult>({ queryKey: applicationKeys.all }, (old) =>
        old
          ? {
              ...old,
              items: old.items.map((item) =>
                item.id === applicant.id ? { ...item, status: nextStatus } : item,
              ),
            }
          : old,
      );
      return { snapshot };
    },
    onError: (cause, _variables, context) => {
      context?.snapshot.forEach(([key, data]) => client.setQueryData(key, data));
      setError(cause instanceof Error ? cause.message : "Could not update application.");
    },
    onSuccess: (_data, { applicant, nextStatus }) => {
      setNotice(`${applicant.fullName} marked ${nextStatus.toLowerCase()}.`);
    },
    onSettled: () => void client.invalidateQueries({ queryKey: applicationKeys.all }),
  });

  const total = applications.data?.pagination?.total;
  const pages = applications.data?.pagination?.pages ?? 1;
  const items = applications.data?.items ?? [];
  const hasFilters = Boolean(search || status);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Admissions"
        title="Applications"
        description="Review applicant records and manage admission decisions."
      />

      {notice ? (
        <div aria-live="polite" className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
          <p>{notice}</p>
          <ActionButton onClick={() => setNotice("")}>Dismiss</ActionButton>
        </div>
      ) : null}
      {error ? (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><ErrorMessage message={error} /></div>
          <ActionButton onClick={() => setError("")}>Dismiss</ActionButton>
        </div>
      ) : null}

      <section aria-labelledby="applications-heading" className="overflow-hidden rounded-lg border border-border bg-card">
        <h2 id="applications-heading" className="sr-only">Applicant register</h2>
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                maxLength={100}
                aria-label="Search applicants"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search name, email or phone"
                className="h-10 w-full min-w-0 rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </div>
            <div role="group" aria-label="Filter applications by status" className="grid grid-cols-5 rounded-md border border-border bg-muted/40 p-0.5">
              {STATUS_OPTIONS.map((option) => {
                const active = status === option.value;
                return (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => navigate({ status: option.value })}
                    className={cn(
                      "min-h-9 rounded px-2.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                      active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
            {applications.isFetching && applications.data
              ? "Updating…"
              : total !== undefined
                ? `${total.toLocaleString("en-NG")} ${total === 1 ? "application" : "applications"}`
                : ""}
          </p>
        </div>

        {applications.isPending ? (
          <>
            <p role="status" className="sr-only">Loading applications…</p>
            <ul aria-hidden="true" className="divide-y divide-border">
              {Array.from({ length: 5 }, (_, index) => (
                <li key={index} className="flex gap-4 px-4 py-4 sm:px-5">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : applications.isError && !applications.data ? (
          <div className="flex flex-col items-start gap-3 p-5">
            <ErrorMessage message={applications.error.message} />
            <ActionButton onClick={() => void applications.refetch()}>Try again</ActionButton>
          </div>
        ) : items.length ? (
          <ul className={cn("divide-y divide-border transition-opacity", applications.isPlaceholderData && "opacity-60")}>
            {items.map((applicant) => (
              <ApplicationRow
                key={applicant.id}
                applicant={applicant}
                disabled={update.isPending}
                busy={update.isPending && update.variables?.applicant.id === applicant.id}
                onMarkReviewed={() => update.mutate({ applicant, nextStatus: "REVIEWED" })}
                onApprove={() => update.mutate({ applicant, nextStatus: "APPROVED" })}
                onReject={() => update.mutate({ applicant, nextStatus: "REJECTED" })}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {hasFilters ? "No applications match" : "No applications yet"}
            </p>
            <p className="max-w-sm text-sm leading-5 text-muted-foreground">
              {hasFilters
                ? "Try a different search term or status."
                : "New applications will appear here when learners submit their registration."}
            </p>
            {hasFilters ? (
              <ActionButton onClick={() => { setSearchInput(""); navigate({ status: "", q: "" }); }}>
                Clear filters
              </ActionButton>
            ) : null}
          </div>
        )}

        <div className="px-4 pb-4 sm:px-5">
          <PaginationBar
            offset={(page - 1) * PAGE_SIZE}
            pageSize={PAGE_SIZE}
            total={total}
            hasMore={page < pages}
            isFetching={applications.isFetching}
            onPrev={() => navigate({ page: Math.max(1, page - 1) })}
            onNext={() => navigate({ page: page + 1 })}
          />
        </div>
      </section>
    </div>
  );
}
