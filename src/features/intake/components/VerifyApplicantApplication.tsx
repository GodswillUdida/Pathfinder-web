"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { intakeApi } from "@/features/intake/api";

export function VerifyApplicantApplication() {
  const router = useRouter();
  const params = useSearchParams();
  const pendingId = params.get("pendingId") ?? "";
  const email = params.get("email") ?? "";
  const initialResendAt = params.get("resendAvailableAt");

  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendAt, setResendAt] = useState(initialResendAt ? Date.parse(initialResendAt) : 0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const resendSeconds = useMemo(
    () => Math.max(0, Math.ceil((resendAt - now) / 1000)),
    [resendAt, now],
  );

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!pendingId) {
      setError("This verification link is incomplete. Please submit your application again.");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await intakeApi.verify({ pendingId, code, password });
      // Verification creates the account and sets its authenticated session.
      // A full navigation makes the new HttpOnly cookie visible to app boot.
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The code is invalid or has expired.");
      setSubmitting(false);
    }
  };

  const resend = async () => {
    if (!pendingId || resendSeconds > 0 || resending) return;
    setError(null);
    setResending(true);
    try {
      const response = await intakeApi.resend(pendingId);
      if (response.data?.resendAvailableAt) {
        setResendAt(Date.parse(response.data.resendAvailableAt));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend the verification code.");
    } finally {
      setResending(false);
    }
  };

  return (
    <section className="mx-auto max-w-xl">
      <Link href="/apply" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Back to application
      </Link>

      <div className="mt-8 border-y border-border py-9">
        <p className="pf-eyebrow">Email verification</p>
        <h1 className="mt-3 font-display text-title font-semibold tracking-tight">Verify your application.</h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          Enter the 6-digit code sent to <span className="font-medium text-foreground">{email || "your email address"}</span>.
          You’ll create your Pathfinder password after verification.
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          {error ? (
            <div role="alert" className="flex gap-3 border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>{error}</p>
            </div>
          ) : null}

          <div>
            <Label htmlFor="application-code" className="mb-2 block text-sm font-medium">Verification code</Label>
            <Input id="application-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="h-12 text-center font-mono text-lg tracking-[0.4em]" />
          </div>

          <div>
            <Label htmlFor="application-password" className="mb-2 block text-sm font-medium">Create password</Label>
            <Input id="application-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-11" />
            <p className="mt-1.5 text-xs text-muted-foreground">Use at least 8 characters.</p>
          </div>

          <div>
            <Label htmlFor="application-confirm-password" className="mb-2 block text-sm font-medium">Confirm password</Label>
            <Input id="application-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="h-11" />
          </div>

          <Button type="submit" disabled={submitting || !pendingId} className="h-11 w-full rounded-full">
            {submitting ? <><Loader2 className="mr-2 size-4 animate-spin" /> Verifying…</> : "Verify and create account"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Didn’t receive a code?{" "}
            <button type="button" onClick={resend} disabled={resending || resendSeconds > 0 || !pendingId} className="font-semibold text-foreground underline-offset-2 hover:underline disabled:opacity-50">
              {resending ? "Sending…" : resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend code"}
            </button>
          </p>
        </form>
      </div>
    </section>
  );
}
