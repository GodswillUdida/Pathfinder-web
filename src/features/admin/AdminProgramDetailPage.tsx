"use client";

import Link from "next/link";
import { useState } from "react";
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
interface ApiResponse<T> { success: boolean; message?: string; data?: T; }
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
  const reorder = useMutation({
    mutationFn: async ({ courseId, position }: { courseId: string; position: number }) => {
      const response = await apiClient.patch<ProgramDetail>(`/programs/${encodeURIComponent(programId)}/courses/reorder`, { courseId, position });
      unwrap(response);
    },
    onSuccess: async () => {
      setError(""); setNotice("Course order updated.");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["admin", "program", programId] }),
        client.invalidateQueries({ queryKey: ["admin", "programs"] }),
      ]);
    },
    onError: (reason) => { setNotice(""); setError(reason instanceof Error ? reason.message : "Could not reorder course."); },
  });

  if (program.isPending) return <div className="mx-auto max-w-6xl space-y-4"><div className="h-8 w-40 animate-pulse rounded bg-secondary" /><div className="h-48 animate-pulse rounded-xl bg-secondary" /></div>;
  if (program.isError) return <div className="mx-auto max-w-6xl space-y-4"><Link href="/admin/programs" className="text-sm text-primary hover:underline">Back to programmes</Link><p role="alert" className="text-sm text-destructive">{program.error.message}</p><button type="button" className={buttonClass} onClick={() => void program.refetch()}>Retry</button></div>;
  if (!program.data) return null;
  const data = program.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/admin/programs" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden />Back to programmes</Link>
      <PageHeader eyebrow="Catalogue · Programme" title={data.title} description={data.description || "Manage the published course sequence for this programme."} actions={<span className="rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{data.status.toLowerCase()}</span>} />
      {notice ? <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">{notice}</p> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Panel title="Published course sequence" action={<span className="text-xs text-muted-foreground">{data.courses.length} shown · backend returns up to 20</span>}>
        <p className="mb-4 text-sm leading-6 text-muted-foreground">Use the arrows to change the order in which published courses appear in this programme. Course membership is managed through course creation under a programme; the current API does not expose an attach-existing-course action.</p>
        {data.courses.length ? <ol className="divide-y divide-border">
          {data.courses.map((row, index) => (
            <li key={row.course.id} className="flex items-center gap-3 py-3 first:pt-0">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold tabular-nums text-muted-foreground">{index + 1}</span>
              <BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{row.course.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{row.course.level ?? "Level not set"} · {row.course.slug}</p>
              </div>
              <Link href={`/admin/courses/${row.course.id}`} className="hidden text-xs font-semibold text-primary hover:underline sm:inline">Manage course</Link>
              <div className="flex gap-1">
                <button type="button" aria-label={`Move ${row.course.title} up`} className={buttonClass} disabled={index === 0 || reorder.isPending} onClick={() => reorder.mutate({ courseId: row.course.id, position: index - 1 })}><ArrowUp className="size-3.5" aria-hidden /></button>
                <button type="button" aria-label={`Move ${row.course.title} down`} className={buttonClass} disabled={index === data.courses.length - 1 || reorder.isPending} onClick={() => reorder.mutate({ courseId: row.course.id, position: index + 1 })}><ArrowDown className="size-3.5" aria-hidden /></button>
              </div>
            </li>
          ))}
        </ol> : <p className="py-6 text-sm text-muted-foreground">No published courses are currently linked to this programme. Create a course from the <Link href="/admin/courses" className="font-semibold text-primary hover:underline">course management</Link> workspace and select this programme.</p>}
      </Panel>
    </div>
  );
}
