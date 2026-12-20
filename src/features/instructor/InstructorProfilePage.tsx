"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, RefreshCw, Save, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasAdminPrivileges, normalizeRole } from "@/lib/roles";
import { PageHeader, Panel, Reveal } from "@/features/dashboard/parts";
import { fetchInstructorProfile, updateInstructorProfile } from "./api";

function ProfileForm({
  profile,
  onSaved,
}: {
  profile: Awaited<ReturnType<typeof fetchInstructorProfile>>;
  onSaved: (value: typeof profile) => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: updateInstructorProfile,
    onSuccess: onSaved,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const profileImage = String(form.get("profileImage") ?? "").trim();
    if (name.length < 2) {
      setFormError("Enter a name with at least two characters.");
      return;
    }
    if (profileImage && !/^https?:\/\//i.test(profileImage)) {
      setFormError("Profile image must be a valid HTTPS or HTTP URL.");
      return;
    }
    mutation.mutate({
      name,
      phone: phone || null,
      profileImage: profileImage || null,
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium text-foreground">Full name
          <input name="name" required minLength={2} maxLength={100} defaultValue={profile.name ?? ""} className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-foreground">Phone number
          <input name="phone" maxLength={30} defaultValue={profile.phone ?? ""} placeholder="Optional" className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
      </div>
      <label className="grid gap-1.5 text-sm font-medium text-foreground">Profile image URL
        <input name="profileImage" type="url" maxLength={2000} defaultValue={profile.profileImage ?? ""} placeholder="https://…" className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        <span className="text-xs font-normal text-muted-foreground">The current Instructor API accepts an image URL. Image upload is not exposed by this endpoint.</span>
      </label>
      {(formError || mutation.isError) && <p role="alert" className="text-sm text-destructive">{formError ?? (mutation.error instanceof Error ? mutation.error.message : "Could not update profile.")}</p>}
      <div className="flex justify-end border-t border-border pt-3">
        <button type="submit" disabled={mutation.isPending} className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring"><Save className="size-4" aria-hidden />{mutation.isPending ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}

export function InstructorProfilePage() {
  const { user, setUser } = useAuth();
  const isAdmin = hasAdminPrivileges(normalizeRole(user?.role));
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: ["instructor-profile"],
    queryFn: fetchInstructorProfile,
    staleTime: 60_000,
  });

  async function handleSaved(value: Awaited<ReturnType<typeof fetchInstructorProfile>>) {
    if (user) {
      setUser({ ...user, name: value.name, profileImage: value.profileImage });
    }
    await queryClient.setQueryData(["instructor-profile"], value);
    await queryClient.invalidateQueries({ queryKey: ["instructor-dashboard"] });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Reveal><PageHeader eyebrow={isAdmin ? "Teaching operations · Account" : "Instructor workspace · Account"} title="Profile settings" description="Manage the personal details displayed across Pathfinder." /></Reveal>
      {profile.isPending ? <Panel><div className="h-36 animate-pulse rounded-xl bg-secondary" /></Panel> : profile.isError ? <Panel><div className="flex items-center gap-3"><CircleAlert className="size-4 text-destructive" aria-hidden /><p role="alert" className="flex-1 text-sm text-destructive">{profile.error instanceof Error ? profile.error.message : "Could not load your profile."}</p><button type="button" onClick={() => void profile.refetch()} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><RefreshCw className="size-3.5" aria-hidden /> Retry</button></div></Panel> : profile.data ? (
        <>
          <Reveal i={1}><Panel title="Account identity"><div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground"><UserRound className="size-5" aria-hidden /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-foreground">{profile.data.name || "Your profile"}</p><p className="truncate text-xs text-muted-foreground">{profile.data.email}</p></div><span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"><ShieldCheck className="size-3" aria-hidden />{profile.data.role}</span></div><p className="mt-3 text-xs text-muted-foreground">Email address and account role are managed by authentication and administration. They cannot be changed here.</p></Panel></Reveal>
          <Reveal i={2}><Panel title="Personal information"><ProfileForm key={profile.data.id} profile={profile.data} onSaved={handleSaved} /></Panel></Reveal>
        </>
      ) : null}
    </div>
  );
}
