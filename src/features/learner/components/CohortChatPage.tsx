"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageCircle, Send } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { learnerApi } from "@/features/learner/api";
import { Button } from "@/components/ui cpoy 1/button";
import { LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));

export function CohortChatPage({ cohortId }: { cohortId: string }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [draft, setDraft] = useState("");
  const roomsQuery = useQuery({ queryKey: ["learner", "chat-rooms", cohortId], queryFn: () => learnerApi.chatRooms(cohortId), staleTime: 30_000 });
  const rooms = roomsQuery.data?.data ?? [];
  const selectedRoom = rooms[0];
  const messagesQuery = useQuery({
    queryKey: ["learner", "chat-messages", selectedRoom?.id],
    queryFn: () => learnerApi.chatMessages(selectedRoom!.id),
    enabled: Boolean(selectedRoom?.id),
    refetchInterval: 10_000,
  });
  useEffect(() => {
    if (selectedRoom?.id) void learnerApi.markChatRead(selectedRoom.id).catch(() => undefined);
  }, [selectedRoom?.id]);
  const send = useMutation({
    mutationFn: (body: string) => learnerApi.sendChatMessage(selectedRoom!.id, body, crypto.randomUUID()),
    onSuccess: () => { setDraft(""); void client.invalidateQueries({ queryKey: ["learner", "chat-messages", selectedRoom?.id] }); },
  });
  const messages = useMemo(() => messagesQuery.data?.data ?? [], [messagesQuery.data]);
  if (roomsQuery.isPending) return <LearnerLoading />;
  if (roomsQuery.isError || !roomsQuery.data?.success) return <LearnerError title="We couldn’t load cohort chat." onRetry={() => void roomsQuery.refetch()} />;
  return <div className="mx-auto max-w-5xl space-y-7">
    <Link href={"/community/" + cohortId} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Cohort workspace</Link>
    <PageIntro eyebrow="Student discussion" title="Cohort chat." description="A shared space for cohort questions and discussion. Messages refresh automatically while this page is open." />
    {!selectedRoom ? <div className="border-y border-border py-12 text-center"><MessageCircle className="mx-auto size-7 text-muted-foreground" /><h2 className="mt-3 font-semibold">No chat room available.</h2><p className="mt-2 text-sm text-muted-foreground">Ask your cohort instructor or support team to check room access.</p></div> :
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3"><h2 className="font-semibold">{selectedRoom.name}</h2><p className="text-xs text-muted-foreground">{selectedRoom.isReadOnly ? "Read-only room" : "Cohort discussion"}</p></div>
        <div className="flex min-h-[22rem] max-h-[55vh] flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
          {messagesQuery.isPending ? <div className="py-12 text-center text-sm text-muted-foreground">Loading messages…</div> : messagesQuery.isError ? <div className="py-12 text-center text-sm text-destructive">Messages could not be loaded. Refresh the page to retry.</div> : messages.length === 0 ? <div className="m-auto text-center"><MessageCircle className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">No messages yet. Start the conversation.</p></div> : messages.map((message) => <div key={message.id} className={message.senderId === user?.id ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-primary-foreground sm:max-w-[70%]" : "mr-auto max-w-[85%] rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-foreground sm:max-w-[70%]"}><p className="mb-1 text-[11px] font-semibold opacity-70">{message.senderId === user?.id ? "You" : message.sender?.name || "Cohort member"}</p><p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body || "Message removed"}</p><p className="mt-2 text-right text-[10px] opacity-60">{dateLabel(message.createdAt)}</p></div>)}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); const value = draft.trim(); if (value && !selectedRoom.isReadOnly) send.mutate(value); }} className="flex items-end gap-2 border-t border-border p-3">
          <label className="sr-only" htmlFor="cohort-message">Write a message</label><textarea id="cohort-message" rows={2} maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} disabled={selectedRoom.isReadOnly || send.isPending} placeholder={selectedRoom.isReadOnly ? "This room is read-only" : "Write a message…"} className="min-h-11 flex-1 resize-y rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60" />
          <Button type="submit" disabled={!draft.trim() || selectedRoom.isReadOnly || send.isPending} aria-label="Send message"><Send className="size-4" /></Button>
        </form>
        {send.isError ? <p role="alert" className="px-4 pb-3 text-xs text-destructive">{send.error.message || "Message could not be sent."}</p> : null}
      </section>}
  </div>;
}
