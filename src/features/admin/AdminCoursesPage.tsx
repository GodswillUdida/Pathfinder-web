"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Search } from "lucide-react";
import { PageHeader } from "@/features/dashboard/parts";
import { ActionButton, EmptyState, ErrorMessage, PaginationBar, Skeleton } from "@/features/admin/ui";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { type CourseFormValues } from "@/features/admin/schemas";
import {
  COURSES_PAGE_SIZE, courseKeys, listCourses, saveCourse, transitionCourse,
  type AdminCourse, type AdminCourseStatus, type CourseFilters,
} from "./adminCoursesClient";
import { CourseEditorSheet } from "./CourseEditorSheet";
import { CourseRow } from "./CourseRow";

const STATUS_OPTIONS: { value: AdminCourseStatus | ""; label: string }[] = [
  { value: "", label: "All" }, { value: "DRAFT", label: "Drafts" },
  { value: "PUBLISHED", label: "Published" }, { value: "ARCHIVED", label: "Archived" },
];
function parseStatus(value: string | null): AdminCourseStatus | "" {
  return value === "draft" ? "DRAFT" : value === "published" ? "PUBLISHED" : value === "archived" ? "ARCHIVED" : "";
}

export function AdminCoursesPage() {
  return <Suspense fallback={<CoursesFallback/>}><CoursesWorkspace/></Suspense>;
}

function CoursesFallback() {
  return <div className="mx-auto max-w-6xl space-y-6">
    <PageHeader eyebrow="Catalogue" title="Courses" description="Manage course records, publishing and initial pricing. Curriculum authoring lives inside each course."/>
    <div className="rounded-lg border border-border bg-card p-4"><Skeleton className="h-10 w-full sm:w-96"/></div>
  </div>;
}

function CoursesWorkspace() {
  const client = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = parseStatus(params.get("status"));
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const offset = (page-1)*COURSES_PAGE_SIZE;
  const urlSearch = params.get("q") ?? "";
  const [searchInput,setSearchInput]=useState(urlSearch);
  const search=useDebouncedValue(searchInput,250).trim();
  const [editorOpen,setEditorOpen]=useState(false);
  const [editing,setEditing]=useState<AdminCourse|null>(null);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");

  const navigate=useCallback((patch:{status?:AdminCourseStatus|"",page?:number,q?:string},mode:"push"|"replace"="push")=>{
    const next=new URLSearchParams(params.toString());
    if(patch.status!==undefined){if(patch.status)next.set("status",patch.status.toLowerCase());else next.delete("status");next.delete("page");}
    if(patch.q!==undefined){if(patch.q)next.set("q",patch.q);else next.delete("q");next.delete("page");}
    if(patch.page!==undefined){if(patch.page>1)next.set("page",String(patch.page));else next.delete("page");}
    const query=next.toString();router[mode](query?`${pathname}?${query}`:pathname,{scroll:false});
  },[params,pathname,router]);

  const lastUrlSearch=useRef(urlSearch);
  useEffect(()=>{
    if(lastUrlSearch.current!==urlSearch){
      lastUrlSearch.current=urlSearch;
      setSearchInput(urlSearch);
      return;
    }
    if(search!==urlSearch)navigate({q:search},"replace");
    // URL changes from browser history take precedence over stale debounced input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[search,urlSearch]);

  const filters=useMemo<CourseFilters>(()=>({search,status,offset}),[search,status,offset]);
  const courses=useQuery({queryKey:courseKeys.list(filters),queryFn:()=>listCourses(filters),placeholderData:keepPreviousData});

  const save=useMutation({
    mutationFn:({id,values}:{id:string|null;values:CourseFormValues})=>saveCourse(id,values),
    onSuccess:async(_data,variables)=>{
      setEditorOpen(false);setEditing(null);setError("");
      setNotice(variables.id?"Course details saved.":"Draft course created with its initial pricing tier.");
      await client.invalidateQueries({queryKey:courseKeys.all});
    },
    onError:(cause)=>setError(cause instanceof Error?cause.message:"Could not save course."),
  });
  const action=useMutation({
    mutationFn:({id,operation}:{id:string;operation:"publish"|"unpublish"|"archive"|"delete"})=>transitionCourse(id,operation),
    onSuccess:async(_data,variables)=>{
      setError("");setNotice(variables.operation==="delete"?"Course deleted.":"Course status updated.");
      await client.invalidateQueries({queryKey:courseKeys.all});
    },
    onError:(cause)=>setError(cause instanceof Error?cause.message:"Course operation failed."),
  });

  const total=courses.data?.meta?.total;
  const pages=courses.data?.meta?.pages ?? (total===undefined?1:Math.max(1,Math.ceil(total/COURSES_PAGE_SIZE)));
  const hasMore=courses.data?.meta?.hasMore ?? page<pages;
  const items=courses.data?.items ?? [];
  const hasFilters=Boolean(search||status);
  const busy=save.isPending||action.isPending;

  function openCreate(){setEditing(null);setError("");setEditorOpen(true);}
  function openEdit(course:AdminCourse){setEditing(course);setError("");setEditorOpen(true);}

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader eyebrow="Catalogue" title="Courses" description="Manage course records, publishing and initial pricing. Curriculum authoring lives inside each course."
        actions={<button type="button" onClick={openCreate} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"><Plus className="size-4" aria-hidden/>New course</button>}
      />
      {notice?<div role="status" className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm"><p>{notice}</p><ActionButton onClick={()=>setNotice("")}>Dismiss</ActionButton></div>:null}
      {error&&!editorOpen?<div className="flex items-start gap-3"><div className="min-w-0 flex-1"><ErrorMessage message={error}/></div><ActionButton onClick={()=>setError("")}>Dismiss</ActionButton></div>:null}

      <section aria-labelledby="course-register-heading" className="overflow-hidden rounded-lg border border-border bg-card">
        <h2 id="course-register-heading" className="sr-only">Course catalogue</h2>
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden/>
              <input type="search" maxLength={100} aria-label="Search courses" value={searchInput} onChange={(event)=>setSearchInput(event.target.value)} placeholder="Search title, code or description" className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"/>
            </div>
            <div role="group" aria-label="Filter courses by status" className="flex gap-1 rounded-md border border-border bg-muted/30 p-1">
              {STATUS_OPTIONS.map((option)=><button key={option.value||"all"} type="button" aria-pressed={status===option.value} onClick={()=>navigate({status:option.value})} className={`min-h-8 rounded px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${status===option.value?"bg-background text-foreground shadow-sm":"text-muted-foreground hover:text-foreground"}`}>{option.label}</button>)}
            </div>
          </div>
          <p className="text-xs tabular-nums text-muted-foreground" aria-live="polite">{courses.isFetching&&courses.data?"Updating…":total!==undefined?`${total.toLocaleString("en-NG")} courses`:""}</p>
        </div>

        {courses.isPending?<div aria-label="Loading courses" className="divide-y divide-border">{Array.from({length:5},(_,i)=><div key={i} className="flex gap-4 px-5 py-5"><Skeleton className="h-10 w-10"/><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3"/><Skeleton className="h-3 w-2/3"/></div></div>)}</div>
        :courses.isError&&!courses.data?<div className="p-5"><ErrorMessage message={courses.error.message}/><ActionButton className="mt-3" onClick={()=>void courses.refetch()}>Try again</ActionButton></div>
        :items.length?<ul className={`divide-y divide-border ${courses.isPlaceholderData?"opacity-60":""}`}>{items.map((course)=><CourseRow key={course.id} course={course} busy={busy} onEdit={()=>openEdit(course)} onAction={(operation)=>{if(operation==="delete"&&!window.confirm(`Delete course “${course.title}”? This is a destructive administrative action.`))return;setError("");setNotice("");action.mutate({id:course.id,operation});}}/>)}</ul>
        :<div className="flex flex-col items-center gap-3 px-6 py-14 text-center"><div className="flex size-11 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"><BookOpen className="size-5" aria-hidden/></div><p className="text-sm font-semibold">{hasFilters?"No courses match":"No courses yet"}</p><p className="max-w-sm text-sm text-muted-foreground">{hasFilters?"Try a different search or status filter.":"Create a course inside a programme to begin building its curriculum."}</p>{hasFilters?<ActionButton onClick={()=>{setSearchInput("");navigate({q:"",status:""});}}>Clear filters</ActionButton>:<ActionButton variant="primary" onClick={openCreate}>Create first course</ActionButton>}</div>}

        <div className="px-4 pb-4 sm:px-5">
          <PaginationBar offset={offset} pageSize={COURSES_PAGE_SIZE} total={total} hasMore={hasMore} isFetching={courses.isFetching} onPrev={()=>navigate({page:Math.max(1,page-1)})} onNext={()=>navigate({page:page+1})}/>
        </div>
      </section>
      <CourseEditorSheet open={editorOpen} course={editing} pending={save.isPending} error={error} onClose={()=>{setEditorOpen(false);setEditing(null);setError("");}} onSubmit={(values)=>{setError("");save.mutate({id:editing?.id??null,values});}}/>
    </div>
  );
}
