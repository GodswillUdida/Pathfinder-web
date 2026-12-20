"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, CircleAlert, MessageCircle, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import {
  fetchInstructorCohortList,
  fetchInstructorChatMessages,
  fetchInstructorChatRooms,
  markInstructorChatRead,
  sendInstructorChatMessage,
} from "./api";

export function InstructorCommunityPage() {
  const { user } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const queryClient = useQueryClient();
  const [cohortSelection, setCohortSelection] = useState("");
  const [roomSelection, setRoomSelection] = useState("");
  const [message, setMessage] = useState("");

  const cohorts = useQuery({
    queryKey: ["instructor-cohort-list"],
    queryFn: () => fetchInstructorCohortList({ page: 1, limit: 100 }),
    staleTime: 60_000,
  });
  const cohortId = cohortSelection || cohorts.data?.data[0]?.id || "";
  const rooms = useQuery({
    queryKey: ["instructor-chat-rooms", cohortId],
    queryFn: () => fetchInstructorChatRooms(cohortId),
    enabled: !!cohortId,
  });
  const roomId = roomSelection || rooms.data?.[0]?.id || "";
  const messages = useQuery({
    queryKey: ["instructor-chat-messages", roomId],
    queryFn: () => fetchInstructorChatMessages(roomId),
    enabled: !!roomId,
    refetchOnWindowFocus: true,
  });

  const markRead = useMutation({ mutationFn: markInstructorChatRead });
  const send = useMutation({
    mutationFn: () => sendInstructorChatMessage(roomId, message.trim()),
    onSuccess: async () => {
      setMessage("");
      await queryClient.invalidateQueries({ queryKey: ["instructor-chat-messages", roomId] });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim() || !roomId || rooms.data?.find((room) => room.id === roomId)?.isReadOnly) return;
    send.mutate();
  }

  const activeRoom = rooms.data?.find((room) => room.id === roomId);
  const activeCohort = cohorts.data?.data.find((cohort) => cohort.id === cohortId);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Reveal><PageHeader eyebrow={isAdmin ? "Teaching operations · All cohorts" : "Teaching operations"} title="Cohort chat" description={isAdmin ? "Read and participate in cohort conversations across Pathfinder." : "Communicate with learners in your assigned cohorts."} /></Reveal>
      {isAdmin && <Reveal i={1}><div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/[0.035] px-4 py-3 text-sm"><ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden /><p className="text-muted-foreground">Administrators can access conversations across cohorts. Moderation and message ownership rules remain enforced by the API.</p></div></Reveal>}
      <Reveal i={2}>
        <Panel title="Community conversations">
          {cohorts.isPending ? <div className="h-10 animate-pulse rounded-lg bg-secondary" /> : cohorts.isError ? <p role="alert" className="text-sm text-destructive">{cohorts.error instanceof Error ? cohorts.error.message : "Could not load cohorts."}</p> : cohorts.data?.data.length ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Cohort
                  <select value={cohortId} onChange={(event) => { setCohortSelection(event.target.value); setRoomSelection(""); }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {cohorts.data.data.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Conversation
                  <select value={roomId} onChange={(event) => { setRoomSelection(event.target.value); if (event.target.value) markRead.mutate(event.target.value); }} disabled={rooms.isPending || !rooms.data?.length} className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
                    {rooms.data?.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
                  </select>
                </label>
              </div>
              {activeCohort && <p className="mt-3 text-xs text-muted-foreground">{activeCohort.name} · {activeCohort._count.members} cohort members</p>}
              <div className="mt-4 overflow-hidden rounded-xl border border-border">
                <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2"><MessageCircle className="size-4 text-muted-foreground" aria-hidden /><span className="truncate text-sm font-semibold text-foreground">{activeRoom?.name || "Conversation"}</span>{activeRoom?.isReadOnly && <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">Read only</span>}</div>
                  <button type="button" onClick={() => void messages.refetch()} disabled={!roomId || messages.isFetching} aria-label="Refresh messages" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"><RefreshCw className={`size-4 ${messages.isFetching ? "animate-spin" : ""}`} aria-hidden /></button>
                </div>
                <div className="max-h-[32rem] min-h-64 space-y-3 overflow-y-auto p-4">
                  {rooms.isPending || messages.isPending ? <div className="space-y-3" aria-busy="true"><div className="h-14 w-3/4 animate-pulse rounded-xl bg-secondary" /><div className="ml-auto h-14 w-2/3 animate-pulse rounded-xl bg-secondary" /><div className="h-14 w-1/2 animate-pulse rounded-xl bg-secondary" /></div> : rooms.isError || messages.isError ? <div className="flex items-center gap-2 text-sm text-destructive"><CircleAlert className="size-4" aria-hidden />{rooms.error instanceof Error ? rooms.error.message : messages.error instanceof Error ? messages.error.message : "Could not load messages."}</div> : !roomId ? <div className="grid h-56 place-items-center text-center"><BellRing className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No conversations available</p><p className="mt-1 text-xs text-muted-foreground">This cohort does not have a chat room yet.</p></div> : messages.data?.length ? messages.data.map((item) => {
                    const mine = item.senderId === user?.id;
                    return <div key={item.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}><article className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[70%] ${mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}><p className={`mb-1 text-[10px] font-semibold ${mine ? "text-primary-foreground/75" : "text-muted-foreground"}`}>{mine ? "You" : item.sender.name || item.sender.role}</p><p className="whitespace-pre-wrap break-words text-sm leading-5">{item.deletedAt ? "This message was deleted." : item.body}</p><time dateTime={item.createdAt} className={`mt-1 block text-right text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{new Date(item.createdAt).toLocaleString("en-NG", { dateStyle: "short", timeStyle: "short" })}{item.editedAt ? " · edited" : ""}</time></article></div>;
                  }) : <div className="grid h-56 place-items-center text-center"><MessageCircle className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">Start the conversation</p><p className="mt-1 text-xs text-muted-foreground">No messages have been posted in this room.</p></div>}
                </div>
                {activeRoom?.isReadOnly ? <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">This room is read-only. You can review messages but cannot post.</p> : (
                  <form onSubmit={submit} className="flex items-end gap-2 border-t border-border p-3">
                    <label className="min-w-0 flex-1"><span className="sr-only">Write a message</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} rows={2} placeholder="Write a message to this cohort…" className="max-h-32 min-h-10 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
                    <button type="submit" disabled={!message.trim() || !roomId || send.isPending} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"><Send className="size-4" aria-hidden /><span className="hidden sm:inline">{send.isPending ? "Sending…" : "Send"}</span></button>
                  </form>
                )}
                {send.isError && <p role="alert" className="border-t border-border px-4 py-2 text-sm text-destructive">{send.error instanceof Error ? send.error.message : "Could not send message."}</p>}
              </div>
            </>
          ) : <div className="grid place-items-center py-10 text-center"><MessageCircle className="size-5 text-muted-foreground" aria-hidden /><p className="mt-3 text-sm font-semibold text-foreground">No manageable cohorts</p><p className="mt-1 text-xs text-muted-foreground">Assigned cohort conversations will appear here.</p></div>}
        </Panel>
      </Reveal>
    </div>
  );
}
