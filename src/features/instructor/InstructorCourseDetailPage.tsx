"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  CircleAlert,
  Pencil,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api/errors";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  createInstructorModule,
  createInstructorTopic,
  InstructorTopicUploadError,
  resumeInstructorTopicVideo,
  deleteInstructorModule,
  deleteInstructorTopic,
  fetchInstructorCourse,
  fetchInstructorCourseStudents,
  fetchInstructorModuleTopics,
  updateInstructorModule,
  updateInstructorTopic,
  updateInstructorTopicResources,
  type InstructorModule,
  type InstructorTopicResourceUpdate,
} from "./api";

function formatDuration(seconds: number) {
  if (!seconds) return "—";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

const MAX_TOPIC_RESOURCE_BYTES = 50 * 1024 * 1024;
const ALLOWED_TOPIC_RESOURCE_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/csv",
  "text/plain",
  "application/zip",
  "application/x-zip-compressed",
  "image/png",
  "image/jpeg",
]);

function ModuleEditor({
  courseId,
  module,
  canManage,
}: {
  courseId: string;
  module: InstructorModule;
  canManage: boolean;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(module.title);
  const [editDescription, setEditDescription] = useState(module.description ?? "");
  const [addingTopic, setAddingTopic] = useState(false);
  const [topicTitle, setTopicTitle] = useState("");
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicTitle, setEditTopicTitle] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [topicType, setTopicType] = useState<"VIDEO" | "ARTICLE" | "FILE" | "URL" | "PDF">("VIDEO");
  const [articleBody, setArticleBody] = useState("");
  const [topicUrl, setTopicUrl] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [pendingVideoTopicId, setPendingVideoTopicId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isRetryingSavedAttempt, setIsRetryingSavedAttempt] = useState(false);
  const [canEditFailedAttempt, setCanEditFailedAttempt] = useState(false);
  const [confirmingModuleDelete, setConfirmingModuleDelete] = useState(false);
  const [confirmingTopicDeleteId, setConfirmingTopicDeleteId] = useState<string | null>(null);
  const [resourceManagerTopicId, setResourceManagerTopicId] = useState<string | null>(null);
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceType, setResourceType] = useState<"LINK" | "FILE" | "PDF" | "EXCEL" | "WORD" | "TEMPLATE">("LINK");
  const [resourceUrl, setResourceUrl] = useState("");
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [resourceFormError, setResourceFormError] = useState<string | null>(null);
  const [editingResourceId, setEditingResourceId] = useState<string | null>(null);
  const [confirmingResourceId, setConfirmingResourceId] = useState<string | null>(null);
  const [resourceMutationUncertain, setResourceMutationUncertain] = useState(false);
  const [resourceReconcileError, setResourceReconcileError] = useState(false);
  const [editingResourceTitle, setEditingResourceTitle] = useState("");

  const topics = useQuery({
    queryKey: ["instructor-module-topics", module.id],
    queryFn: () => fetchInstructorModuleTopics(module.id),
    staleTime: 15_000,
    refetchInterval: (query) =>
      query.state.data?.some((topic) =>
        (topic.videoAsset && ["QUEUED", "PROCESSING", "UPLOADED"].includes(topic.videoAsset.status)) ||
        topic.resources.some((resource) => ["QUEUED", "PROCESSING"].includes(resource.status)),
      ) ? 5_000 : false,
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["instructor-course", courseId] }),
      queryClient.invalidateQueries({ queryKey: ["instructor-module-topics", module.id] }),
      queryClient.invalidateQueries({ queryKey: ["instructor-courses"] }),
    ]);
  };

  const update = useMutation({
    mutationFn: () => updateInstructorModule(module.id, {
      title: editTitle.trim(),
      description: editDescription.trim(),
    }),
    onSuccess: async () => {
      setEditing(false);
      await invalidate();
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteInstructorModule(module.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["instructor-course", courseId] });
    },
  });
  const addTopic = useMutation({
    mutationFn: () => {
      const storageKey = `pathfinder:topic-create-key:${module.id}`;
      let idempotencyKey = sessionStorage.getItem(storageKey);
      if (!idempotencyKey) {
        idempotencyKey = crypto.randomUUID();
        sessionStorage.setItem(storageKey, idempotencyKey);
      }
      return createInstructorTopic(module.id, {
        title: topicTitle.trim(),
        contentType: topicType,
        ...(topicType === "ARTICLE" ? { contentBody: articleBody } : {}),
        ...(topicType === "URL" ? { contentUrl: topicUrl.trim() } : {}),
        ...(video ? { file: video } : {}),
        onProgress: setUploadProgress,
      }, idempotencyKey);
    },
    onError: async (error) => {
      if (error instanceof ApiError && [400, 403, 404, 422].includes(error.status)) {
        // These responses are definitive rejections; the backend did not accept
        // the create operation, so the user may safely discard this key and edit.
        setCanEditFailedAttempt(true);
      }
      if (error instanceof InstructorTopicUploadError) {
        setPendingVideoTopicId(error.topicId);
        setIsRetryingSavedAttempt(false);
        await invalidate();
      }
    },
    onSuccess: async () => {
      setIsRetryingSavedAttempt(false);
      setPendingVideoTopicId(null);
      setAddingTopic(false);
      setTopicTitle("");
      setVideo(null);
      setArticleBody("");
      setTopicUrl("");
      setUploadProgress(0);
      await invalidate();
    },
  });
  const resumeUpload = useMutation({
    mutationFn: async () => {
      if (!pendingVideoTopicId || !video) throw new Error("Choose the original video file to resume this upload.");
      await resumeInstructorTopicVideo(module.id, pendingVideoTopicId, video, setUploadProgress);
    },
    onSuccess: async () => {
      setPendingVideoTopicId(null);
      setAddingTopic(false);
      setVideo(null);
      setUploadProgress(0);
      addTopic.reset();
      await invalidate();
    },
  });
  const saveTopicResources = useMutation({
    mutationFn: (input: {
      topicId: string;
      resources: InstructorTopicResourceUpdate[];
      files?: File[];
    }) => updateInstructorTopicResources(input.topicId, input.resources, input.files),
    onSuccess: async (_data, input) => {
      sessionStorage.removeItem(`pathfinder:resource-update-uncertain:${input.topicId}`);
      setResourceMutationUncertain(false);
      setResourceReconcileError(false);
      setResourceTitle("");
      setResourceUrl("");
      setResourceFile(null);
      setEditingResourceId(null);
      setEditingResourceTitle("");
      await invalidate();
    },
    onError: async (error, input) => {
      if (error instanceof ApiError && (error.status === 0 || error.status >= 500)) {
        sessionStorage.setItem(`pathfinder:resource-update-uncertain:${input.topicId}`, "1");
        setResourceMutationUncertain(true);
        const refreshed = await topics.refetch();
        setResourceReconcileError(refreshed.isError);
      }
    },
  });
  const renameTopic = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => updateInstructorTopic(id, { title }),
    onSuccess: invalidate,
  });
  const removeTopic = useMutation({
    mutationFn: deleteInstructorTopic,
    onSuccess: invalidate,
  });

  function submitModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editTitle.trim().length < 2) {
      setFormError("Module title must contain at least two characters.");
      return;
    }
    setFormError(null);
    update.mutate();
  }

  function submitTopic(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canEditFailedAttempt) {
      setFormError("Discard the rejected request before editing or retrying.");
      return;
    }
    setFormError(null);
    if (topicTitle.trim().length < 2) {
      setFormError("Enter a topic title.");
      return;
    }
    if (topicType === "VIDEO" && (!video || !["video/mp4", "video/webm", "video/quicktime"].includes(video.type) || video.size > 2 * 1024 * 1024 * 1024)) {
      setFormError("Choose an MP4, WebM or MOV video up to 2 GB.");
      return;
    }
    if ((topicType === "FILE" || topicType === "PDF") && !video) {
      setFormError("Select a file to attach.");
      return;
    }
    if ((topicType === "FILE" || topicType === "PDF") && video && video.size > MAX_TOPIC_RESOURCE_BYTES) {
      setFormError("Topic resource files must be 50 MB or smaller.");
      return;
    }
    if (topicType === "FILE" && video && !ALLOWED_TOPIC_RESOURCE_MIME_TYPES.has(video.type)) {
      setFormError("Choose a supported PDF, Office, CSV, text, ZIP or image file.");
      return;
    }
    if (topicType === "PDF" && video && video.type !== "application/pdf") {
      setFormError("Select a PDF document.");
      return;
    }
    if (topicType === "ARTICLE" && !articleBody.trim()) {
      setFormError("Enter the article content.");
      return;
    }
    if (topicType === "URL" && !/^https?:\/\//i.test(topicUrl.trim())) {
      setFormError("Enter a valid http or https URL.");
      return;
    }
    sessionStorage.setItem(`pathfinder:topic-create-draft:${module.id}`, JSON.stringify({
      title: topicTitle.trim(),
      contentType: topicType,
      contentBody: articleBody,
      contentUrl: topicUrl.trim(),
    }));
    addTopic.mutate();
  }

  function submitTopicRename(event: FormEvent<HTMLFormElement>, topicId: string) {
    event.preventDefault();
    if (editTopicTitle.trim().length < 2) {
      setFormError("Topic title must contain at least two characters.");
      return;
    }
    setFormError(null);
    renameTopic.mutate({ id: topicId, title: editTopicTitle.trim() }, {
      onSuccess: () => setEditingTopicId(null),
    });
  }

  return (
    <article className="rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        {editing ? (
          <form onSubmit={submitModule} className="grid min-w-0 flex-1 gap-2">
            <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} maxLength={200} aria-label="Module title" className="h-9 rounded-lg border border-input bg-background px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value)} maxLength={500} rows={2} aria-label="Module description" placeholder="Optional module description" className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <div className="flex gap-2">
              <button type="submit" disabled={update.isPending} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"><Save className="size-3.5" aria-hidden />{update.isPending ? "Saving…" : "Save"}</button>
              <button type="button" onClick={() => { setEditing(false); setEditTitle(module.title); setEditDescription(module.description ?? ""); }} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium"><X className="size-3.5" aria-hidden />Cancel</button>
            </div>
          </form>
        ) : (
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-foreground">{module.title}</h3>
            {module.description && <p className="mt-1 text-xs leading-5 text-muted-foreground">{module.description}</p>}
            <p className="mt-1 text-xs text-muted-foreground">{module.topics.length} curriculum topics · {formatDuration(module.totalDurationSeconds)}</p>
          </div>
        )}
        {canManage && !editing && (
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => setEditing(true)} aria-label={`Edit ${module.title}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><Pencil className="size-4" aria-hidden /></button>
            <button type="button" onClick={() => setConfirmingModuleDelete(true)} disabled={remove.isPending} aria-label={`Delete ${module.title}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"><Trash2 className="size-4" aria-hidden /></button>
          </div>
        )}
      </div>

      {confirmingModuleDelete ? (
        <div role="group" aria-label="Confirm module deletion" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
          <p className="text-sm text-foreground">Delete “{module.title}” and all its curriculum topics?</p>
          <div className="flex gap-2">
            <button type="button" autoFocus onClick={() => setConfirmingModuleDelete(false)} className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-ring">Cancel</button>
            <button type="button" disabled={remove.isPending} onClick={() => remove.mutate()} className="min-h-9 rounded-md bg-destructive px-3 text-xs font-semibold text-destructive-foreground disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring">{remove.isPending ? "Deleting…" : "Delete module"}</button>
          </div>
        </div>
      ) : null}

      <div className="mt-3 border-t border-border pt-3">
        {topics.isPending ? <div className="h-12 animate-pulse rounded-lg bg-secondary" /> : topics.isError ? <div className="flex items-center gap-2 text-xs text-destructive"><CircleAlert className="size-3.5" aria-hidden />{topics.error instanceof Error ? topics.error.message : "Could not load topics."}<button type="button" onClick={() => void topics.refetch()} className="font-semibold underline">Retry</button></div> : topics.data?.length ? (
          <>
          <ol className="divide-y divide-border">
            {topics.data.map((topic, index) => (
              <li key={topic.id} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-secondary text-[11px] font-semibold text-secondary-foreground">{index + 1}</span>
                {editingTopicId === topic.id ? (
                  <form onSubmit={(event) => submitTopicRename(event, topic.id)} className="flex min-w-0 flex-1 items-center gap-2">
                    <input autoFocus value={editTopicTitle} onChange={(event) => setEditTopicTitle(event.target.value)} maxLength={200} aria-label="Topic title" className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                    <button type="submit" disabled={renameTopic.isPending} aria-label="Save topic title" className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground disabled:opacity-50"><Save className="size-3.5" aria-hidden /></button>
                    <button type="button" onClick={() => setEditingTopicId(null)} aria-label="Cancel topic edit" className="grid size-8 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground"><X className="size-3.5" aria-hidden /></button>
                  </form>
                ) : (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{topic.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{topic.contentType.toLowerCase()} · {topic.videoAsset?.status?.toLowerCase() ?? (topic.contentType === "VIDEO" ? "video pending" : "ready")} · {formatDuration(topic.durationSeconds)} · {topic.resources.length} resources</p>
                  </div>
                )}
                {canManage && editingTopicId !== topic.id && <div className="flex gap-1"><button type="button" onClick={() => { setEditingTopicId(topic.id); setEditTopicTitle(topic.title); }} aria-label={`Rename ${topic.title}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Pencil className="size-3.5" aria-hidden /></button><button type="button" onClick={() => setConfirmingTopicDeleteId(topic.id)} aria-label={`Delete ${topic.title}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"><Trash2 className="size-3.5" aria-hidden /></button></div>}
                {canManage && editingTopicId !== topic.id && <button type="button" onClick={() => {
                  setResourceManagerTopicId((current) => current === topic.id ? null : topic.id);
                  setResourceMutationUncertain(sessionStorage.getItem(`pathfinder:resource-update-uncertain:${topic.id}`) === "1");
                  setResourceReconcileError(false);
                  setEditingResourceId(null);
                }} className="min-h-8 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" aria-expanded={resourceManagerTopicId === topic.id}>Resources · {topic.resources.length}</button>}
                {confirmingTopicDeleteId === topic.id ? (
                  <div className="basis-full flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
                    <p className="text-xs text-foreground">Delete “{topic.title}”?</p>
                    <div className="flex gap-2">
                      <button type="button" autoFocus onClick={() => setConfirmingTopicDeleteId(null)} className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-ring">Cancel</button>
                      <button type="button" disabled={removeTopic.isPending} onClick={() => removeTopic.mutate(topic.id, { onSuccess: () => setConfirmingTopicDeleteId(null) })} className="min-h-9 rounded-md bg-destructive px-3 text-xs font-semibold text-destructive-foreground disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring">{removeTopic.isPending ? "Deleting…" : "Delete topic"}</button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
          {topics.data.filter((topic) => topic.id === resourceManagerTopicId).map((topic) => (
            <section key={topic.id} aria-label={`Resources for ${topic.title}`} className="mt-3 grid gap-3 rounded-lg border border-border bg-muted/20 p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-foreground">Topic resources</h4>
                <button type="button" onClick={() => setResourceManagerTopicId(null)} className="min-h-8 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Close</button>
              </div>
              {resourceMutationUncertain ? (
                <div role="alert" className="grid gap-2 rounded-md border border-warning/30 bg-warning/5 p-3">
                  <p className="text-xs text-foreground">The server did not confirm this resource change. The list was refreshed where possible. Do not repeat the change until you have checked whether it was saved.</p>
                  {resourceReconcileError ? (
                    <button type="button" onClick={async () => {
                      const result = await topics.refetch();
                      setResourceReconcileError(result.isError);
                    }} className="min-h-9 justify-self-start rounded-md border border-border px-3 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-ring">Retry refresh</button>
                  ) : (
                    <button type="button" onClick={() => {
                      sessionStorage.removeItem(`pathfinder:resource-update-uncertain:${topic.id}`);
                      setResourceMutationUncertain(false);
                    }} className="min-h-9 justify-self-start rounded-md border border-border px-3 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-ring">I checked the refreshed list</button>
                  )}
                </div>
              ) : null}
              {topic.resources.length ? (
                <ul className="divide-y divide-border">
                  {topic.resources.map((resource) => (
                    <li key={resource.id} className="flex flex-wrap items-center gap-2 py-2 first:pt-0 last:pb-0">
                      {editingResourceId === resource.id ? (
                        <form className="flex min-w-0 flex-1 gap-2" onSubmit={(event) => {
                          event.preventDefault();
                          const resources = topic.resources.map((item) => ({
                            action: "UPDATE" as const,
                            id: item.id,
                            ...(item.id === resource.id ? { title: editingResourceTitle.trim() } : {}),
                          }));
                          if (editingResourceTitle.trim().length < 1) return;
                          saveTopicResources.mutate({ topicId: topic.id, resources });
                        }}>
                          <input value={editingResourceTitle} onChange={(event) => setEditingResourceTitle(event.target.value)} aria-label="Resource title" required maxLength={200} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring" />
                          <button type="submit" disabled={saveTopicResources.isPending || resourceMutationUncertain} className="min-h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">Save</button>
                          <button type="button" onClick={() => setEditingResourceId(null)} className="min-h-9 rounded-md border border-border px-3 text-xs">Cancel</button>
                        </form>
                      ) : (
                        <>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">{resource.title}</p>
                            <p className="text-xs text-muted-foreground">{resource.type.toLowerCase()} · {resource.status.toLowerCase()}</p>
                            {resource.url && resource.status === "READY" ? <a href={resource.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-8 items-center rounded-md text-xs font-semibold text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring">Open resource</a> : null}
                          </div>
                          <button type="button" disabled={resourceMutationUncertain} onClick={() => { setEditingResourceId(resource.id); setEditingResourceTitle(resource.title); }} aria-label={`Rename ${resource.title}`} className="min-h-8 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Rename</button>
                          {confirmingResourceId === resource.id ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">Remove?</span>
                              <button type="button" autoFocus onClick={() => setConfirmingResourceId(null)} className="min-h-8 rounded-md border border-border px-2 text-xs focus-visible:ring-2 focus-visible:ring-ring">Cancel</button>
                              <button type="button" disabled={saveTopicResources.isPending || resourceMutationUncertain} onClick={() => {
                                const resources = topic.resources.filter((item) => item.id !== resource.id).map((item) => ({ action: "UPDATE" as const, id: item.id }));
                                saveTopicResources.mutate({ topicId: topic.id, resources }, { onSuccess: () => setConfirmingResourceId(null) });
                              }} className="min-h-8 rounded-md bg-destructive px-2 text-xs font-semibold text-destructive-foreground disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring">Remove</button>
                            </div>
                          ) : <button type="button" disabled={saveTopicResources.isPending || resourceMutationUncertain} onClick={() => setConfirmingResourceId(resource.id)} aria-label={`Remove ${resource.title}`} className="min-h-8 rounded-md px-2 text-xs font-medium text-destructive hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">Remove</button>}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-muted-foreground">No resources attached to this topic.</p>}
              <form className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2" onSubmit={(event) => {
                event.preventDefault();
                const title = resourceTitle.trim();
                setResourceFormError(null);
                if (!title) {
                  setResourceFormError("Enter a resource title.");
                  return;
                }
                const retained = topic.resources.map((item) => ({ action: "UPDATE" as const, id: item.id }));
                if (resourceType === "LINK") {
                  if (!/^https?:\/\//i.test(resourceUrl.trim())) return;
                  saveTopicResources.mutate({
                    topicId: topic.id,
                    resources: [...retained, { action: "ADD", type: "LINK", title, url: resourceUrl.trim() }],
                  });
                } else {
                  if (!resourceFile) {
                    setResourceFormError("Choose a resource file.");
                    return;
                  }
                  if (resourceFile.size > MAX_TOPIC_RESOURCE_BYTES) {
                    setResourceFormError("Resource files must be 50 MB or smaller.");
                    return;
                  }
                  if (!ALLOWED_TOPIC_RESOURCE_MIME_TYPES.has(resourceFile.type)) {
                    setResourceFormError("Choose a supported PDF, Office, CSV, text, ZIP or image file.");
                    return;
                  }
                  if (resourceType === "PDF" && resourceFile.type !== "application/pdf") {
                    setResourceFormError("Choose a PDF document for this resource.");
                    return;
                  }
                  if (resourceType === "EXCEL" && !["application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"].includes(resourceFile.type)) {
                    setResourceFormError("Choose an Excel workbook for this resource.");
                    return;
                  }
                  if (resourceType === "WORD" && !["application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(resourceFile.type)) {
                    setResourceFormError("Choose a Word document for this resource.");
                    return;
                  }
                  saveTopicResources.mutate({
                    topicId: topic.id,
                    resources: [...retained, { action: "ADD", type: resourceType, title }],
                    files: [resourceFile],
                  });
                }
              }}>
                <label className="grid gap-1 text-xs font-medium text-foreground">Resource type
                  <select value={resourceType} onChange={(event) => { setResourceType(event.target.value as typeof resourceType); setResourceFile(null); setResourceFormError(null); }} className="h-9 rounded-md border border-input bg-background px-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring">
                    <option value="LINK">External link</option><option value="FILE">File</option><option value="PDF">PDF</option><option value="EXCEL">Excel</option><option value="WORD">Word</option><option value="TEMPLATE">Template</option>
                  </select>
                </label>
                <label className="grid gap-1 text-xs font-medium text-foreground">Resource title
                  <input value={resourceTitle} onChange={(event) => { setResourceTitle(event.target.value); setResourceFormError(null); }} required maxLength={200} className="h-9 rounded-md border border-input bg-background px-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring" />
                </label>
                {resourceType === "LINK" ? (
                  <label className="grid gap-1 text-xs font-medium text-foreground sm:col-span-2">Resource URL
                    <input type="url" value={resourceUrl} onChange={(event) => { setResourceUrl(event.target.value); setResourceFormError(null); }} required placeholder="https://…" className="h-9 rounded-md border border-input bg-background px-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring" />
                  </label>
                ) : (
                  <label className="grid gap-1 text-xs font-medium text-foreground sm:col-span-2">Resource file
                    <input type="file" required accept={resourceType === "PDF" ? "application/pdf,.pdf" : resourceType === "EXCEL" ? ".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : resourceType === "WORD" ? ".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.zip,.png,.jpg,.jpeg"} onChange={(event) => { setResourceFile(event.target.files?.[0] ?? null); setResourceFormError(null); }} className="block w-full text-xs text-muted-foreground" />
                  </label>
                )}
                {resourceFormError ? <p role="alert" className="text-xs text-destructive sm:col-span-2">{resourceFormError}</p> : null}
                {saveTopicResources.isError ? <p role="alert" className="text-xs text-destructive sm:col-span-2">{saveTopicResources.error instanceof Error ? saveTopicResources.error.message : "Could not update resources."}</p> : null}
                <div className="flex justify-end sm:col-span-2">
                  <button type="submit" disabled={saveTopicResources.isPending || resourceMutationUncertain || !resourceTitle.trim() || (resourceType === "LINK" ? !resourceUrl.trim() : !resourceFile)} className="min-h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">{saveTopicResources.isPending ? "Saving…" : "Add resource"}</button>
                </div>
              </form>
            </section>
          ))}
          </>
        ) : <p className="py-3 text-xs text-muted-foreground">No topics in this module yet.</p>}
      </div>

      {canManage && (
        <div className="mt-3 border-t border-border pt-3">
          {addingTopic ? (
            <form onSubmit={submitTopic} className="grid gap-3">
              {pendingVideoTopicId ? <p className="text-xs text-muted-foreground">Resuming the existing topic upload. No duplicate topic will be created.</p> : <label className="grid gap-1 text-xs font-medium text-foreground">Topic title
                <input value={topicTitle} onChange={(event) => setTopicTitle(event.target.value)} disabled={(addTopic.isError && !canEditFailedAttempt) || isRetryingSavedAttempt} required minLength={2} maxLength={200} className="h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60" />
              </label>}
              <label className="grid gap-1 text-xs font-medium text-foreground">Topic type
                <select value={topicType} disabled={!!pendingVideoTopicId || (addTopic.isError && !canEditFailedAttempt) || isRetryingSavedAttempt} onChange={(event) => { setTopicType(event.target.value as typeof topicType); setVideo(null); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                  <option value="VIDEO">Video</option><option value="ARTICLE">Article</option><option value="PDF">PDF</option><option value="FILE">File</option><option value="URL">External URL</option>
                </select>
              </label>
              {topicType === "ARTICLE" ? <label className="grid gap-1 text-xs font-medium text-foreground">Article content
                <textarea value={articleBody} onChange={(event) => setArticleBody(event.target.value)} disabled={(addTopic.isError && !canEditFailedAttempt) || isRetryingSavedAttempt} required rows={6} maxLength={100000} className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
              </label> : null}
              {topicType === "URL" ? <label className="grid gap-1 text-xs font-medium text-foreground">Resource URL
                <input type="url" value={topicUrl} onChange={(event) => setTopicUrl(event.target.value)} disabled={(addTopic.isError && !canEditFailedAttempt) || isRetryingSavedAttempt} required placeholder="https://…" className="h-10 rounded-lg border border-input bg-background px-3 text-sm" />
              </label> : null}
              {topicType === "VIDEO" || topicType === "FILE" || topicType === "PDF" ? <label className="grid gap-1 text-xs font-medium text-foreground">{topicType === "VIDEO" ? "Video file" : topicType === "PDF" ? "PDF document" : "Learning file"}
                <input type="file" accept={topicType === "VIDEO" ? "video/mp4,video/webm,video/quicktime" : topicType === "PDF" ? "application/pdf,.pdf" : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.zip,.png,.jpg,.jpeg"} required onChange={(event) => setVideo(event.target.files?.[0] ?? null)} className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-foreground" />
                <span className="text-[11px] font-normal text-muted-foreground">{topicType === "VIDEO" ? "Uploads directly to Bunny Stream with resumable chunks. Encoding continues after upload." : "The file is uploaded to Bunny Storage and processed asynchronously."}</span>
              </label> : null}
              {topicType === "VIDEO" && addTopic.isPending ? <div className="grid gap-1"><div className="h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary transition-[width]" style={{ width: `${uploadProgress}%` }} /></div><p className="text-xs tabular-nums text-muted-foreground">{uploadProgress}% uploaded</p></div> : null}
              {!pendingVideoTopicId ? <button type="button" onClick={() => {
                const pendingId = localStorage.getItem(`pathfinder:pending-topic-upload:${module.id}`);
                if (pendingId) {
                  setPendingVideoTopicId(pendingId);
                  setTopicType("VIDEO");
                  setFormError(null);
                } else {
                  setFormError("No interrupted video upload was found for this module.");
                }
              }} className="min-h-9 justify-self-start text-xs font-semibold text-primary hover:underline">Resume an interrupted video upload</button> : null}
              {isRetryingSavedAttempt && !pendingVideoTopicId ? <p className="text-xs text-muted-foreground">A previous creation attempt is being restored. Keep the title and content unchanged; for file topics, select the exact same original file before retrying.</p> : null}
              {pendingVideoTopicId ? <div className="grid gap-2 rounded-lg border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">An upload for this topic was interrupted. Select the same original file to resume from the last acknowledged chunk.</p>
                <label className="grid gap-1 text-xs font-medium">Original video file
                  <input type="file" accept="video/*" onChange={(event) => setVideo(event.target.files?.[0] ?? null)} className="block w-full text-xs text-muted-foreground" />
                </label>
                <div className="h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: `${uploadProgress}%` }} /></div>
                <button type="button" disabled={!video || resumeUpload.isPending} onClick={() => resumeUpload.mutate()} className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">{resumeUpload.isPending ? "Resuming…" : `Resume upload · ${uploadProgress}%`}</button>
                {resumeUpload.isError ? <p role="alert" className="text-xs text-destructive">{resumeUpload.error.message}</p> : null}
              </div> : null}
              {(formError || addTopic.isError) && <p role="alert" className="text-xs text-destructive">{formError ?? (addTopic.error instanceof Error ? addTopic.error.message : "Could not add topic.")}</p>}{canEditFailedAttempt ? <button type="button" onClick={() => {
                sessionStorage.removeItem(`pathfinder:topic-create-key:${module.id}`);
                sessionStorage.removeItem(`pathfinder:topic-create-draft:${module.id}`);
                setCanEditFailedAttempt(false);
                setIsRetryingSavedAttempt(false);
                addTopic.reset();
              }} className="min-h-9 justify-self-start rounded-md border border-border px-3 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-ring">Discard rejected attempt and edit</button> : null}{addTopic.isError && !pendingVideoTopicId ? <p className="text-xs text-muted-foreground">The original request key is retained. Retry without changing the title, content or selected file to avoid creating a duplicate.</p> : null}
              <div className="flex justify-end gap-2">{!addTopic.isError && !isRetryingSavedAttempt && !pendingVideoTopicId ? <button type="button" onClick={() => { setAddingTopic(false); setVideo(null); setTopicTitle(""); setArticleBody(""); setTopicUrl(""); setFormError(null); }} className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold">Cancel</button> : null}<button type="submit" disabled={addTopic.isPending || !!pendingVideoTopicId || canEditFailedAttempt} className="min-h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">{addTopic.isPending ? (topicType === "VIDEO" ? "Uploading…" : "Creating…") : canEditFailedAttempt ? "Edit request to continue" : addTopic.isError || isRetryingSavedAttempt ? "Retry same request" : "Create topic"}</button></div>
            </form>
          ) : <button type="button" onClick={() => {
            const draftKey = `pathfinder:topic-create-draft:${module.id}`;
            const saved = sessionStorage.getItem(draftKey);
            if (saved) {
              try {
                const draft: unknown = JSON.parse(saved);
                if (draft && typeof draft === "object" && "title" in draft && typeof draft.title === "string" &&
                    "contentType" in draft && typeof draft.contentType === "string" &&
                    ["VIDEO", "ARTICLE", "FILE", "URL", "PDF"].includes(draft.contentType)) {
                  setTopicTitle(draft.title);
                  setTopicType(draft.contentType as typeof topicType);
                  setArticleBody("contentBody" in draft && typeof draft.contentBody === "string" ? draft.contentBody : "");
                  setTopicUrl("contentUrl" in draft && typeof draft.contentUrl === "string" ? draft.contentUrl : "");
                  setIsRetryingSavedAttempt(true);
                }
              } catch {
                setFormError("A saved topic attempt could not be restored. Refresh the page and check the module before starting another topic.");
              }
            }
            setAddingTopic(true);
          }} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"><Plus className="size-3.5" aria-hidden /> Add topic or restore attempt</button>}
        </div>
      )}
      {(formError || update.isError || remove.isError || renameTopic.isError || removeTopic.isError) && <p role="alert" className="mt-2 text-xs text-destructive">{formError ?? ([update.error, remove.error, renameTopic.error, removeTopic.error].find(Boolean) instanceof Error ? ([update.error, remove.error, renameTopic.error, removeTopic.error].find(Boolean) as Error).message : "A curriculum operation failed.")}</p>}
    </article>
  );
}

export function InstructorCourseDetailPage({
  courseId,
  workspace = "instructor",
}: {
  courseId: string;
  workspace?: "instructor" | "admin";
}) {
  const { user } = useAuth();
  const backHref = workspace === "admin" ? "/admin/courses" : "/instructor/courses";
  const backLabel = workspace === "admin" ? "Back to course management" : "Back to courses";
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const canManageCourse = (course: { instructorId: string | null }) => isAdmin || course.instructorId === user?.id;
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [showCreateModule, setShowCreateModule] = useState(false);
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleDescription, setModuleDescription] = useState("");
  const [moduleError, setModuleError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const course = useQuery({
    queryKey: ["instructor-course", courseId],
    queryFn: () => fetchInstructorCourse(courseId),
  });
  const learners = useQuery({
    queryKey: ["instructor-course-students", courseId, search],
    queryFn: () => fetchInstructorCourseStudents(courseId, { page: 1, limit: 50, search }),
    enabled: !!course.data,
  });
  const createModule = useMutation({
    mutationFn: () => createInstructorModule(courseId, { title: moduleTitle.trim(), description: moduleDescription.trim() || undefined }),
    onSuccess: async () => {
      setShowCreateModule(false);
      setModuleTitle("");
      setModuleDescription("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["instructor-course", courseId] }),
        queryClient.invalidateQueries({ queryKey: ["instructor-courses"] }),
      ]);
    },
  });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  function submitModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setModuleError(null);
    if (moduleTitle.trim().length < 2) {
      setModuleError("Module title must contain at least two characters.");
      return;
    }
    createModule.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal>
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-4" aria-hidden /> {backLabel}</Link>
        <div className="mt-4">
          <PageHeader
            eyebrow={workspace === "admin" ? "Course management" : isAdmin ? "Teaching operations · Organisation-wide" : "Teaching operations"}
            title={course.data?.title ?? "Course details"}
            description={course.data?.description ?? "Course structure and enrolled learners."}
            actions={course.data && canManageCourse(course.data) ? <button type="button" onClick={() => setShowCreateModule((value) => !value)} className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"><Plus className="size-4" aria-hidden /> Add module</button> : undefined}
          />
        </div>
      </Reveal>

      {course.isPending ? <Panel><div className="h-24 animate-pulse rounded-xl bg-secondary" /></Panel> : course.isError ? (
        <Panel><p role="alert" className="text-sm text-destructive">{course.error instanceof Error ? course.error.message : "Could not load this course."}</p><button type="button" onClick={() => void course.refetch()} className="mt-3 text-sm font-semibold text-primary hover:underline">Retry</button></Panel>
      ) : course.data ? (
        <>
          {showCreateModule && canManageCourse(course.data) && <Reveal i={1}><Panel title="Add course module"><form onSubmit={submitModule} className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-xs font-medium text-foreground">Module title<input value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} required minLength={2} maxLength={200} className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label><label className="grid gap-1.5 text-xs font-medium text-foreground">Description (optional)<input value={moduleDescription} onChange={(event) => setModuleDescription(event.target.value)} maxLength={500} className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>{(moduleError || createModule.isError) && <p role="alert" className="text-sm text-destructive sm:col-span-2">{moduleError ?? (createModule.error instanceof Error ? createModule.error.message : "Could not create module.")}</p>}<div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => setShowCreateModule(false)} className="h-9 rounded-lg border border-border px-3 text-sm font-medium">Cancel</button><button type="submit" disabled={createModule.isPending} className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{createModule.isPending ? "Creating…" : "Create module"}</button></div></form></Panel></Reveal>}

          <Reveal i={2} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Course status</p><p className="mt-2 text-sm font-semibold text-foreground">{course.data.status.toLowerCase()}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Modules</p><p className="mt-2 text-xl font-semibold tabular-nums text-foreground">{course.data.modules.length}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Topics</p><p className="mt-2 text-xl font-semibold tabular-nums text-foreground">{course.data.modules.reduce((sum, module) => sum + module.topics.length, 0)}</p></div>
            <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Enrolled learners</p><p className="mt-2 text-xl font-semibold tabular-nums text-foreground">{course.data._count.enrollments}</p></div>
          </Reveal>

          <Reveal i={3}>
            <Panel title="Course curriculum" action={<span className="text-xs text-muted-foreground">{formatDuration(course.data.totalDurationSeconds)} total</span>}>
              {canManageCourse(course.data) && <p className="mb-4 text-xs text-muted-foreground">You can manage modules, topic content and attached resources. Video and file processing continues in the background.</p>}
              {course.data.modules.length ? (
                <ol className="space-y-3">
                  {course.data.modules.map((module) => (
                    <li key={module.id}>
                      <ModuleEditor
                        courseId={courseId}
                        module={{
                          id: module.id,
                          title: module.title,
                          description: module.description,
                          slug: "",
                          courseId,
                          position: module.position,
                          totalDurationSeconds: module.totalDurationSeconds,
                          topics: module.topics.map((topic) => ({ ...topic, slug: "" })),
                        }}
                        canManage={canManageCourse(course.data)}
                      />
                    </li>
                  ))}
                </ol>
              ) : <div className="grid place-items-center py-8 text-center"><BookOpen className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No curriculum published</p><p className="mt-1 text-xs text-muted-foreground">{canManageCourse(course.data) ? "Add a module to start building this course." : "Modules and topics will appear when added to this course."}</p></div>}
            </Panel>
          </Reveal>

          <Reveal i={4}>
            <Panel title="Enrolled learners" action={<span className="text-xs text-muted-foreground">{learners.data?.meta?.total ?? course.data._count.enrollments} total</span>}>
              <form onSubmit={submitSearch} className="mb-4 flex gap-2">
                <label className="relative min-w-0 flex-1"><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search learner name or email" aria-label="Search learners" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
                <button type="submit" className="h-10 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Search</button>
              </form>
              {learners.isPending ? <div className="h-28 animate-pulse rounded-xl bg-secondary" /> : learners.isError ? <p role="alert" className="text-sm text-destructive">{learners.error instanceof Error ? learners.error.message : "Could not load learners."}</p> : learners.data?.data.length ? (
                <div className="overflow-x-auto"><table className="w-full min-w-[38rem] text-left text-sm"><thead><tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground"><th className="pb-3 pr-3 font-medium">Learner</th><th className="pb-3 pr-3 font-medium">Enrollment</th><th className="pb-3 pr-3 font-medium">Progress</th><th className="pb-3 font-medium">Started</th></tr></thead><tbody className="divide-y divide-border">{learners.data.data.map((row) => <tr key={row.id}><td className="py-3 pr-3"><Link href={`${workspace === "admin" ? "/admin/students" : "/instructor/learners"}/${row.user.id}`} className="font-medium text-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">{row.user.name || "Unnamed learner"}</Link><span className="block text-xs text-muted-foreground">{row.user.email}</span></td><td className="py-3 pr-3 text-xs text-muted-foreground">{row.status.toLowerCase()}</td><td className="py-3 pr-3"><div className="flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, row.progressPercentage))}%` }} /></div><span className="text-xs tabular-nums text-muted-foreground">{Math.round(row.progressPercentage)}%</span></div></td><td className="py-3 text-xs text-muted-foreground">{new Date(row.startedAt).toLocaleDateString("en-NG")}</td></tr>)}</tbody></table></div>
              ) : <div className="grid place-items-center py-8 text-center"><Users className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No enrolled learners found</p></div>}
            </Panel>
          </Reveal>
        </>
      ) : null}
    </div>
  );
}
