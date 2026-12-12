"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Laptop, ShieldCheck } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

interface SessionItem { id: string; userAgent: string | null; ipAddress: string | null; provider: string; createdAt: string; expiresAt: string; }
interface SessionsResponse { success: boolean; sessions?: SessionItem[]; }
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export function SecuritySettingsPage() {
  const client = useQueryClient();
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["learner", "sessions"], queryFn: () => apiClient.get<never>("/auth/sessions") as Promise<SessionsResponse>, staleTime: 15_000 });
  const revoke = useMutation({
    mutationFn: (id: string) => apiClient.delete<void>("/auth/sessions/" + encodeURIComponent(id)),
    onSuccess: () => { setMessage("Session revoked."); void client.invalidateQueries({ queryKey: ["learner", "sessions"] }); },
  });
  if (query.isPending) return <LearnerLoading rows={2} />;
  if (query.isError || !query.data?.success) return <LearnerError title="We couldn’t load your active sessions." onRetry={() => void query.refetch()} />;
  const sessions = query.data.sessions ?? [];
  return <div className="mx-auto max-w-4xl space-y-7">
    <Link href="/settings" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Settings</Link>
    <PageIntro eyebrow="Account security" title="Active sessions." description="Review devices currently signed in to your Pathfinder account. Revoke any session you do not recognise." />
    <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" /><p className="text-sm leading-6 text-muted-foreground">Your password is never displayed here. Use the secure password-reset flow if you need to change it.</p></div>
    {message ? <p role="status" className="text-sm text-success">{message}</p> : null}
    {sessions.length ? <div className="divide-y divide-border border-y border-border">{sessions.map((session) => <article key={session.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div className="flex min-w-0 items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"><Laptop className="size-5" /></span><div className="min-w-0"><h2 className="font-semibold">{session.provider || "Browser session"}</h2><p className="mt-1 break-all text-xs text-muted-foreground">{session.userAgent || "Unknown device"}{session.ipAddress ? " · " + session.ipAddress : ""}</p><p className="mt-1 text-xs text-muted-foreground">Created {dateLabel(session.createdAt)} · Expires {dateLabel(session.expiresAt)}</p></div></div><Button size="sm" variant="outline" color="destructive" onClick={() => revoke.mutate(session.id)} disabled={revoke.isPending}>Revoke</Button></article>)}</div> : <div className="border-y border-border py-12 text-center"><p className="font-semibold">No active sessions found.</p><p className="mt-2 text-sm text-muted-foreground">Your current login may have expired.</p></div>}
    <p className="text-xs text-muted-foreground">If you suspect unauthorised access, reset your password from the <Link href="/forgot-password" className="font-semibold text-primary hover:underline">password recovery page</Link> and sign in again.</p>
  </div>;
}
