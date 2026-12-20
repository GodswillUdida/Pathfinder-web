"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, BookOpen } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { PageHeader, Panel } from "@/features/dashboard/parts";

interface ProgramCourse {
  position: number;
  course: { id: string; title: string; slug: string; thumbnail: string | null; level: string | null; status: string; totalDurationSeconds: number };
}
interface ProgramDetail {
  id: string; title: string; slug: string; description: string; image: string | null; status: string; createdAt: string; updatedAt: string;
  courses: ProgramCourse[];
}
interface CourseListItem {
  id: string; title: string; slug: string; code: string | null; level: string | null; status: string;
  programs: Array<{ position: number; program: { id: string; title: string; slug: string } }>;
}
interface ApiResponse<T> { success: boolean; message?: string; data?: T; meta?: { hasMore?: boolean; total?: number }; }
function unwrap<T>(response: ApiResponse<T>): T {
  if (!response.success || response.data == null) throw new Error(response.message ?? "The request could not be completed.");
  return response.data;
}
const buttonClass = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40";

export function AdminProgramDetailPage({ programId }: { programId: string }) {
  const client = useQueryClient();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const program = useQuery({
    queryKey: ["admin", "program", programId],
    queryFn: async () => unwrap(await apiClient.get<ProgramDetail>(`/programs/${encodeURIComponent(programId)}`)),
  });
  const programCourses = useQuery({
    queryKey: ["admin", "program-course-list", programId],
    enabled: program.data?.status === "PUBLISHED",
    queryFn: async () => {
      const params = new URLSearchParams({ programId, limit: "50", offset: "0" });
      const response = await apiClient.get<CourseListItem[]>(`/courses?${params.toString()}`);
      return { items: unwrap(response), hasMore: response.meta?.hasMore ?? false };
    },
  });
  const orderedCourses = useMemo(() => {
    if (program.data?.status !== "PUBLISHED") return [];
    return (programCourses.data?.items ?? [])
      .map((course) => ({
        ...course,
        position: course.programs.find((item) => item.program.id === programId)?.position,
      }))
      .filter((course): course is CourseListItem & { position: number } => course.position !== undefined)
      .sort((a, b) => a.position - b.position);
  }, [program.data?.status, programCourses.data?.items, programId]);

  const reorder = useMutation({
    mutationFn: async ({ courseId, position }: { courseId: string; position: number }) => {
      const response = await apiClient.patch<ProgramDetail>(`/programs/${encodeURIComponent(programId)}/courses/reorder`, { courseId, position });
      unwrap(response);
    },
    onSuccess: async () => {
      setError(""); setNotice("Course order updated.");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["admin", "program", programId] }),
        client.invalidateQueries({ queryKey: ["admin", "program-course-list", programId] }),
        client.invalidateQueries({ queryKey: ["admin", "programs"] }),
      ]);
    },
    onError: (reason) => { setNotice(""); setError(reason instanceof Error ? reason.message : "Could not reorder course."); },
  });

  if (program.isPending) return <div className="mx-auto max-w-6xl space-y-4"><div className="h-8 w-40 animate-pulse rounded bg-secondary" /><div className="h-48 animate-pulse rounded-xl bg-secondary" /></div>;
  if (program.isError) return <div className="mx-auto max-w-6xl space-y-4"><Link href="/admin/programs" className="text-sm text-primary hover:underline">Back to programmes</Link><p role="alert" className="text-sm text-destructive">{program.error.message}</p><button type="button" className={buttonClass} onClick={() => void program.refetch()}>Retry</button></div>;
  if (!program.data) return null;
  const data = program.data;
  const canReorder = data.status === "PUBLISHED" && !!programCourses.data && !programCourses.data.hasMore;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/admin/programs" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden />Back to programmes</Link>
      <PageHeader eyebrow="Catalogue · Programme" title={data.title} description={data.description || "Review course membership and sequence for this programme."} actions={<span className="rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{data.status.toLowerCase()}</span>} />
      {notice ? <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">{notice}</p> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Panel title="Programme course sequence" action={<span className="text-xs text-muted-foreground">{data.status === "PUBLISHED" ? `${orderedCourses.length} linked` : `${data.courses.length} published courses returned`}</span>}>
        {data.status === "PUBLISHED" ? <p className="mb-4 text-sm leading-6 text-muted-foreground">All linked courses are listed here, including drafts. Move a course relative to its adjacent course to update the programme sequence. Course membership is created by creating a course under this programme; the current API does not expose an attach-existing-course action.</p> : <p className="mb-4 text-sm leading-6 text-muted-foreground">The current backend only exposes the full ordered course relationship for published programmes. This programme is {data.status.toLowerCase()}, so ordering controls are unavailable until the backend exposes its complete course-position list.</p>}
        {data.status === "PUBLISHED" && programCourses.isPending ? <p className="py-6 text-sm text-muted-foreground">Loading programme courses…</p> : null}
        {data.status === "PUBLISHED" && programCourses.isError ? <div className="py-4"><p role="alert" className="text-sm text-destructive">{programCourses.error.message}</p><button type="button" className={buttonClass + " mt-2"} onClick={() => void programCourses.refetch()}>Retry</button></div> : null}
        {data.status === "PUBLISHED" && programCourses.data?.hasMore ? <p className="mb-4 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">This programme has more than 50 linked courses. Reordering is disabled because the current screen cannot safely load the complete sequence in one request.</p> : null}
        {data.status === "PUBLISHED" && canReorder && orderedCourses.length ? <ol className="divide-y divide-border">
          {orderedCourses.map((course, index) => (
            <li key={course.id} className="flex items-center gap-3 py-3 first:pt-0">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold tabular-nums text-muted-foreground">{index + 1}</span>
              <BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{course.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{course.status.toLowerCase()} · {course.level ?? "Level not set"} · {course.code ?? course.slug}</p>
              </div>
              <Link href={`/admin/courses/${course.id}`} className="hidden text-xs font-semibold text-primary hover:underline sm:inline">Manage course</Link>
              <div className="flex gap-1">
                <button type="button" aria-label={`Move ${course.title} up`} className={buttonClass} disabled={index === 0 || reorder.isPending} onClick={() => reorder.mutate({ courseId: course.id, position: orderedCourses[index - 1]?.position ?? course.position })}><ArrowUp className="size-3.5" aria-hidden /></button>
                <button type="button" aria-label={`Move ${course.title} down`} className={buttonClass} disabled={index === orderedCourses.length - 1 || reorder.isPending} onClick={() => reorder.mutate({ courseId: course.id, position: orderedCourses[index + 1]?.position ?? course.position })}><ArrowDown className="size-3.5" aria-hidden /></button>
              </div>
            </li>
          ))}
        </ol> : null}
        {data.status !== "PUBLISHED" && data.courses.length ? <ol className="divide-y divide-border">{data.courses.map((row, index) => <li key={row.course.id} className="flex items-center gap-3 py-3"><span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold tabular-nums text-muted-foreground">{index + 1}</span><BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{row.course.title}</p><p className="mt-0.5 text-xs text-muted-foreground">{row.course.status.toLowerCase()} · {row.course.slug}</p></div><Link href={`/admin/courses/${row.course.id}`} className="text-xs font-semibold text-primary hover:underline">Manage course</Link></li>)}</ol> : null}
        {data.status === "PUBLISHED" && !programCourses.isPending && !programCourses.isError && !orderedCourses.length ? <p className="py-6 text-sm text-muted-foreground">No courses are currently linked to this programme. Create a course from the <Link href="/admin/courses" className="font-semibold text-primary hover:underline">course management</Link> workspace and select this programme.</p> : null}
        {data.status !== "PUBLISHED" && !data.courses.length ? <p className="py-6 text-sm text-muted-foreground">No published courses are currently visible. Create a course from the <Link href="/admin/courses" className="font-semibold text-primary hover:underline">course management</Link> workspace and select this programme.</p> : null}
      </Panel>
    </div>
  );
}
