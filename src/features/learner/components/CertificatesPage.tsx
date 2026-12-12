"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Award, ExternalLink, ShieldCheck } from "lucide-react";
import { learnerApi } from "@/features/learner/api";
import { LearnerEmpty, LearnerError, LearnerLoading, PageIntro } from "./LearnerPageStates";

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "long" }).format(new Date(value));
}

export function CertificatesPage() {
  const query = useQuery({
    queryKey: ["learner", "certificates"],
    queryFn: () => learnerApi.certificates(),
    staleTime: 60_000,
  });

  if (query.isPending) return <LearnerLoading />;
  if (query.isError || !query.data?.success) return <LearnerError title="We couldn’t load your certificates." onRetry={() => void query.refetch()} />;

  const certificates = query.data.data ?? [];
  return <div className="mx-auto max-w-6xl space-y-7">
    <PageIntro eyebrow="Achievements" title="Your certificates." description="Verified records of courses you have successfully completed." />
    {certificates.length === 0 ? <LearnerEmpty eyebrow="Your achievements" title="Your first certificate is ahead." description="Certificates appear here after a course has been completed and a certificate has been issued." action={<Link href="/my-learning" className="text-sm font-semibold text-primary hover:underline">Review your learning</Link>} /> :
      <div className="grid gap-4 md:grid-cols-2">
        {certificates.map((certificate) => {
          const revoked = Boolean(certificate.revokedAt);
          return <article key={certificate.id} className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-amber/15 text-brand-amber"><Award className="size-5" /></span>
              <span className={revoked ? "rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive" : "rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success"}>{revoked ? "Revoked" : "Verified record"}</span>
            </div>
            <h2 className="mt-5 font-display text-lg font-semibold tracking-tight">{certificate.courseTitleAtIssuance || certificate.enrollment.course.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Issued {dateLabel(certificate.issuedAt)}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-3.5" /> Code {certificate.verification}</span>
              {!revoked && certificate.url && !certificate.url.includes("cdn.yourapp.com") ? <a href={certificate.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">View certificate <ExternalLink className="size-4" /></a> : revoked ? <span className="text-xs text-destructive">{certificate.revocationReason || "This certificate is no longer valid."}</span> : <span className="text-xs text-muted-foreground">Certificate download is not configured yet. Keep this verification code for reference.</span>}
            </div>
          </article>;
        })}
      </div>}
  </div>;
}
