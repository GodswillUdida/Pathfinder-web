"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Search } from "lucide-react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { PageHeader } from "@/features/dashboard/parts";
import { ActionButton, ErrorMessage, Field, PaginationBar, Skeleton } from "@/features/admin/ui";
import type { ProgrammeFormValues } from "@/features/admin/schemas";
import { cn } from "@/lib/utils";
import {
  PROGRAMS_PAGE_SIZE,
  createProgram,
  deleteProgram,
  listPrograms,
  programKeys,
  restoreProgram,
  transitionProgram,
  updateProgram,
  type AdminProgram,
  type ProgramFilters,
  type ProgramStatus,
} from "./adminProgramsClient";
import { ProgramEditorSheet } from "./ProgramEditorSheet";
import { ProgramRow } from "./ProgramRow";
import { uploadProgramImage } from "./programImageUpload";

type EditorState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; program: AdminProgram };

interface Notice {
  message: string;
  /** Set after a delete so the admin can reverse it immediately. */
  undoId?: string;
}

const STATUS_OPTIONS: { value: ProgramStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "DRAFT", label: "Drafts" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
];

const errorText = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

function parseStatus(value: string | null): ProgramStatus | "" {
  const upper = value?.toUpperCase();
  return upper === "DRAFT" || upper === "PUBLISHED" || upper === "ARCHIVED" ? upper : "";
}

const pageIntro = {
  eyebrow: "Catalogue",
  title: "Programmes",
  description:
    "Create, publish and maintain the organisation’s learning programmes. Courses are managed inside each programme.",
};

/** useSearchParams needs a Suspense boundary under the App Router. */
export function AdminProgramsPage() {
  return (
    <Suspense fallback={<ProgramsPageFallback />}>
      <ProgramsWorkspace />
    </Suspense>
  );
}

function ProgramsPageFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader {...pageIntro} />
      <div className="overflow-hidden rounded-lg border border-border bg-card p-4">
        <Skeleton className="h-10 w-full sm:w-96" />
      </div>
    </div>
  );
}

function ProgramsWorkspace() {
  const client = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Status and page live in the URL so views can be shared and the back button works.
  const statusFilter = parseStatus(params.get("status"));
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const offset = (page - 1) * PROGRAMS_PAGE_SIZE;
  const urlSearch = params.get("q") ?? "";

  const [searchInput, setSearchInput] = useState(urlSearch);
  const search = useDebouncedValue(searchInput, 250).trim();
  const searchRef = useRef<HTMLInputElement>(null);

  const [editor, setEditor] = useState<EditorState>({ mode: "closed" });
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [error, setError] = useState("");
  const [restoreId, setRestoreId] = useState("");

  const navigate = useCallback(
    (patch: { status?: ProgramStatus | ""; page?: number; q?: string }, mode: "push" | "replace" = "push") => {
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

  // Mirror the debounced search into the URL (skipping the first render).
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    navigate({ q: search }, "replace");
    // Only a changed search term should write to the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filters = useMemo<ProgramFilters>(
    () => ({ search, status: statusFilter, offset }),
    [search, statusFilter, offset],
  );
  const hasFilters = Boolean(search || statusFilter);

  const programs = useQuery({
    queryKey: programKeys.list(filters),
    queryFn: () => listPrograms(filters),
    placeholderData: keepPreviousData,
  });

  // Warm the next page so "Next" feels instant.
  const hasMore = programs.data?.meta.hasMore;
  useEffect(() => {
    if (!hasMore) return;
    const next: ProgramFilters = { search, status: statusFilter, offset: offset + PROGRAMS_PAGE_SIZE };
    void client.prefetchQuery({ queryKey: programKeys.list(next), queryFn: () => listPrograms(next) });
  }, [client, hasMore, search, statusFilter, offset]);

  const refresh = () => client.invalidateQueries({ queryKey: programKeys.all });

  const save = useMutation({
    mutationFn: async ({ id, values, file }: { id: string | null; values: ProgrammeFormValues; file: File | null }) => {
      let image = values.image;
      if (file) {
        try {
          image = await uploadProgramImage(file);
        } catch (e) {
          throw new Error(`Image upload failed: ${errorText(e, "please try again.")}`);
        }
      }
      const payload = { ...values, image };
      return id ? updateProgram(id, payload) : createProgram(payload);
    },
    onSuccess: async (_data, { id }) => {
      setEditor({ mode: "closed" });
      setNotice({ message: id ? "Changes saved." : "Draft programme created. Open it to add courses." });
      await refresh();
    },
  });
  const { reset: resetSave } = save;

  // Publish and archive update the list immediately and roll back if the server refuses.
  const transition = useMutation({
    mutationFn: ({ program, action }: { program: AdminProgram; action: "publish" | "archive" }) =>
      transitionProgram(program.id, action),
    onMutate: async ({ program, action }) => {
      setError("");
      setNotice(null);
      await client.cancelQueries({ queryKey: programKeys.all });
      const snapshot = client.getQueriesData<ProgramListResult>({ queryKey: programKeys.all });
      const nextStatus: ProgramStatus = action === "publish" ? "PUBLISHED" : "ARCHIVED";
      client.setQueriesData<ProgramListResult >({ queryKey: programKeys.all }, (old) =>
        old
          ? { ...old, items: old.items.map((item) => (item.id === program.id ? { ...item, status: nextStatus } : item)) }
          : old,
      );
      return { snapshot };
    },
    onError: (e, _vars, context) => {
      context?.snapshot.forEach(([key, data]) => client.setQueryData(key, data));
      setError(errorText(e, "Could not update the programme."));
    },
    onSuccess: (_data, { program, action }) => {
      setNotice({ message: `“${program.title}” ${action === "publish" ? "published" : "archived"}.` });
    },
    onSettled: () => refresh(),
  });

  const remove = useMutation({
    mutationFn: (program: AdminProgram) => deleteProgram(program.id),
    onMutate: () => {
      setError("");
      setNotice(null);
    },
    onSuccess: async (_data, program) => {
      setConfirmingId(null);
      setNotice({ message: `“${program.title}” deleted.`, undoId: program.id });
      await refresh();
    },
    onError: (e) => setError(errorText(e, "Could not delete the programme.")),
  });

  const restore = useMutation({
    mutationFn: (id: string) => restoreProgram(id),
    onMutate: () => {
      setError("");
      setNotice(null);
    },
    onSuccess: async () => {
      setRestoreId("");
      setNotice({ message: "Programme restored." });
      await refresh();
    },
    onError: (e) => setError(errorText(e, "Could not restore the programme.")),
  });

  const anyBusy = transition.isPending || remove.isPending;
  const busyId = transition.isPending
    ? (transition.variables?.program.id ?? null)
    : remove.isPending
      ? (remove.variables?.id ?? null)
      : null;

  const items = programs.data?.items ?? [];
  const total = programs.data?.meta.total;

  const openCreate = useCallback(() => {
    resetSave();
    setNotice(null);
    setConfirmingId(null);
    setEditor({ mode: "create" });
  }, [resetSave]);

  const openEdit = (program: AdminProgram) => {
    resetSave();
    setNotice(null);
    setConfirmingId(null);
    setEditor({ mode: "edit", program });
  };

  const clearFilters = () => {
    setSearchInput("");
    navigate({ status: "", q: "" });
  };

  // Keyboard shortcuts: "/" focuses search, "n" starts a new programme.
  const editorClosed = editor.mode === "closed";
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || !editorClosed) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        openCreate();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editorClosed, openCreate]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        {...pageIntro}
        actions={
          <ActionButton
            variant="primary"
            className="min-h-10 gap-1.5 px-4 text-sm"
            aria-keyshortcuts="N"
            onClick={openCreate}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New programme
          </ActionButton>
        }
      />

      <div aria-live="polite">
        {notice ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">
            <p>{notice.message}</p>
            <div className="flex gap-2">
              {notice.undoId ? (
                <ActionButton disabled={restore.isPending} onClick={() => restore.mutate(notice.undoId as string)}>
                  {restore.isPending ? "Restoring…" : "Undo"}
                </ActionButton>
              ) : null}
              <ActionButton onClick={() => setNotice(null)}>Dismiss</ActionButton>
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <ErrorMessage message={error} />
          </div>
          <ActionButton onClick={() => setError("")}>Dismiss</ActionButton>
        </div>
      ) : null}

      <section aria-labelledby="programme-list-heading" className="overflow-hidden rounded-lg border border-border bg-card">
        <h2 id="programme-list-heading" className="sr-only">
          Programme list
        </h2>

        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                aria-label="Search programmes"
                aria-keyshortcuts="/"
                value={searchInput}
                onChange={(event) => {
                  setSearchInput(event.target.value);
                  setConfirmingId(null);
                }}
                placeholder="Search by title"
                className="h-10 w-full min-w-0 rounded-md border border-input bg-background pl-9 pr-9 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 hidden h-5 min-w-5 -translate-y-1/2 items-center justify-center rounded border border-border bg-muted px-1 text-[11px] font-medium text-muted-foreground sm:inline-flex"
              >
                /
              </kbd>
            </div>
            <div
              role="group"
              aria-label="Filter programmes by status"
              className="grid grid-cols-4 rounded-md border border-border bg-muted/40 p-0.5 sm:inline-flex"
            >
              {STATUS_OPTIONS.map((option) => {
                const active = statusFilter === option.value;
                return (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setConfirmingId(null);
                      navigate({ status: option.value });
                    }}
                    className={cn(
                      "min-h-9 rounded px-3 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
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
            {programs.isFetching && programs.data
              ? "Updating…"
              : total !== undefined
                ? `${total.toLocaleString("en-NG")} ${total === 1 ? "programme" : "programmes"}`
                : ""}
          </p>
        </div>

        {programs.data?.truncated ? (
          <p className="border-b border-border bg-muted/40 px-4 py-2 text-xs leading-5 text-muted-foreground sm:px-5">
            Showing matches from the first {(10 * PROGRAMS_PAGE_SIZE).toLocaleString("en-NG")} programmes only.
            Narrow the search to find older ones.
          </p>
        ) : null}

        {programs.isPending ? (
          <>
            <p role="status" className="sr-only">
              Loading programmes…
            </p>
            <ul aria-hidden="true" className="divide-y divide-border">
              {Array.from({ length: 5 }, (_, index) => (
                <li
                  key={index}
                  className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-4 px-4 py-4 sm:px-5 lg:grid-cols-[3.5rem_minmax(0,1fr)]"
                >
                  <Skeleton className="h-11 w-11 lg:h-14 lg:w-14" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : programs.isError && !programs.data ? (
          <div className="flex flex-col items-start gap-3 p-5">
            <ErrorMessage message={programs.error.message} />
            <ActionButton onClick={() => void programs.refetch()}>Try again</ActionButton>
          </div>
        ) : items.length ? (
          <ul className={cn("divide-y divide-border transition-opacity", programs.isPlaceholderData && "opacity-60")}>
            {items.map((program) => (
              <ProgramRow
                key={program.id}
                program={program}
                busy={busyId === program.id}
                disabled={anyBusy}
                confirmingDelete={confirmingId === program.id}
                onEdit={() => openEdit(program)}
                onPublish={() => transition.mutate({ program, action: "publish" })}
                onArchive={() => transition.mutate({ program, action: "archive" })}
                onAskDelete={() => {
                  setError("");
                  setConfirmingId(program.id);
                }}
                onCancelDelete={() => setConfirmingId(null)}
                onConfirmDelete={() => remove.mutate(program)}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            {page > 1 ? (
              <>
                <p className="text-sm font-semibold text-foreground">This page is empty</p>
                <p className="max-w-sm text-sm leading-5 text-muted-foreground">
                  Programmes on it were removed or moved. Go back to the start of the list.
                </p>
                <ActionButton onClick={() => navigate({ page: 1 })}>Back to first page</ActionButton>
              </>
            ) : hasFilters ? (
              <>
                <p className="text-sm font-semibold text-foreground">No programmes match</p>
                <p className="max-w-sm text-sm leading-5 text-muted-foreground">Try a different title or status.</p>
                <ActionButton onClick={clearFilters}>Clear filters</ActionButton>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-foreground">No programmes yet</p>
                <p className="max-w-sm text-sm leading-5 text-muted-foreground">
                  Create a draft programme, add its courses, then publish it when it’s ready.
                </p>
                <ActionButton variant="primary" className="min-h-10 gap-1.5 px-4 text-sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  New programme
                </ActionButton>
              </>
            )}
          </div>
        )}

        <div className="px-4 pb-4 sm:px-5">
          <PaginationBar
            offset={offset}
            pageSize={PROGRAMS_PAGE_SIZE}
            total={total}
            hasMore={programs.data?.meta.hasMore}
            isFetching={programs.isFetching}
            onPrev={() => navigate({ page: page - 1 })}
            onNext={() => navigate({ page: page + 1 })}
          />
        </div>
      </section>

      <details className="rounded-lg border border-border bg-card">
        <summary className="cursor-pointer list-none rounded-lg px-4 py-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          Restore a deleted programme
        </summary>
        <div className="space-y-3 border-t border-border p-4">
          <p className="text-sm leading-5 text-muted-foreground">
            Deleted programmes don’t appear in the list. Paste a programme ID to bring one back.
          </p>
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              restore.mutate(restoreId.trim());
            }}
          >
            <Field
              className="min-w-0 flex-1"
              label="Programme ID"
              value={restoreId}
              onChange={(event) => setRestoreId(event.target.value)}
              placeholder="Programme UUID"
              autoComplete="off"
              spellCheck={false}
            />
            <ActionButton
              type="submit"
              className="min-h-10 px-4 text-sm"
              disabled={restore.isPending || !restoreId.trim()}
            >
              {restore.isPending ? "Restoring…" : "Restore programme"}
            </ActionButton>
          </form>
        </div>
      </details>

      <ProgramEditorSheet
        open={editor.mode !== "closed"}
        program={editor.mode === "edit" ? editor.program : null}
        pending={save.isPending}
        error={save.isError ? errorText(save.error, "Could not save the programme.") : undefined}
        onClose={() => setEditor({ mode: "closed" })}
        onSubmit={(values, file) =>
          save.mutate({ id: editor.mode === "edit" ? editor.program.id : null, values, file })
        }
      />
    </div>
  );
}

export {
  AdminApplicationsPage,
  AdminAnnouncementsPage,
  AdminEnrollmentsPage,
  AdminCertificatesPage,
  AdminCohortsPage,
  AdminStudentsPage,
  AdminCoursesPage,
} from "./AdminOtherOperationsPages";
export { AdminTeamPage } from "./AdminTeamPage";
