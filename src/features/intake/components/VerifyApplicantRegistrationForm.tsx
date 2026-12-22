"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { intakeApi } from "@/features/intake/api";

const CODE_LENGTH = 6;

export function VerifyApplicantRegistrationForm() {
  const params = useSearchParams();
  const pendingId = params.get("pending") ?? "";
  const offerId = params.get("offerId");
  const expiresParam = params.get("expires");
  const resendParam = params.get("resend");
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState<number>(resendParam ? Date.parse(resendParam) : 0);
  const [expiresAt, setExpiresAt] = useState<number | null>(expiresParam ? Date.parse(expiresParam) : null);
  const [now, setNow] = useState(0);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const submitting = useRef(false);

  useEffect(() => {
    // Read the wall clock only after mount; render remains deterministic.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const resendSeconds = now ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0;
  const expired = expiresAt !== null && now >= expiresAt;

  function setDigit(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const next = [...digits];
    next[index] = value.slice(-1);
    setDigits(next);
    setError(null);
    if (value && index < CODE_LENGTH - 1) inputs.current[index + 1]?.focus();
  }

  function pasteCode(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;
    const next = Array(CODE_LENGTH).fill("");
    pasted.split("").forEach((digit, index) => { next[index] = digit; });
    setDigits(next);
    inputs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  }

  function keyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
  }

  async function verify() {
    if (!pendingId) { setError("This verification link is incomplete. Start the application again."); return; }
    if (expired) { setError("This verification code has expired. Request a new code."); return; }
    const code = digits.join("");
    if (code.length !== CODE_LENGTH || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      await intakeApi.verifyRegistration({ pendingId, code });
      window.location.assign(offerId ? "/checkout/cohort?offerId=" + encodeURIComponent(offerId) : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The code is invalid or has expired.");
      setDigits(Array(CODE_LENGTH).fill(""));
      inputs.current[0]?.focus();
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  async function resend() {
    if (!pendingId || resendSeconds > 0 || resending) return;
    setResending(true);
    setError(null);
    try {
      const response = await intakeApi.resendRegistration({ pendingId });
      if (!response.data) throw new Error("This application can no longer be verified. Please start again.");
      setResendAt(Date.parse(response.data.resendAvailableAt));
      setExpiresAt(Date.parse(response.data.codeExpiresAt));
      setDigits(Array(CODE_LENGTH).fill(""));
    } catch (err) {
      setError(err instanceof Error ? err.message : "A new code could not be sent.");
    } finally {
      setResending(false);
    }
  }

  return (
    <section className="page-container section-y">
      <div className="mx-auto max-w-xl border border-border bg-card p-6 sm:p-10">
        <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><CheckCircle2 className="size-6" /></div>
        <p className="pf-eyebrow mt-7">Finish your application</p>
        <h1 className="mt-2 font-display text-headline font-semibold tracking-tight">Verify your email.</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">We sent a six-digit verification code to the email address on your application. Enter it below to create your Pathfinder account.</p>

        {!pendingId ? <p role="alert" className="mt-6 text-sm text-destructive">The verification reference is missing. Return to the application and submit again.</p> : null}
        <div className="mt-8 flex justify-between gap-2" onPaste={pasteCode} role="group" aria-label="Six digit verification code">
          {digits.map((digit, index) => (
            <input key={index} ref={(element) => { inputs.current[index] = element; }} type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} maxLength={1} value={digit} disabled={busy || expired} onChange={(event) => setDigit(index, event.target.value)} onKeyDown={(event) => keyDown(index, event)} aria-label={"Code digit " + (index + 1)} className="h-14 min-w-0 w-12 rounded-xl border border-input bg-background text-center text-xl font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:w-14" />
          ))}
        </div>
        {expiresAt ? <p className="mt-3 text-xs text-muted-foreground">{expired ? "This code has expired." : "Code expires in " + Math.max(0, Math.ceil((expiresAt - now) / 60_000)) + " minute(s)."}</p> : null}
        {error ? <div role="alert" className="mt-5 flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle className="mt-0.5 size-4 shrink-0" />{error}</div> : null}
        <Button className="mt-6 w-full" size="lg" disabled={!pendingId || digits.some((digit) => !digit) || busy || expired} onClick={() => void verify()}>
          {busy ? <><Loader2 className="size-4 animate-spin" /> Verifying…</> : "Verify email and create account"}
        </Button>
        <p className="mt-5 text-center text-sm text-muted-foreground">Didn’t receive a code?{" "}<button type="button" disabled={!pendingId || resendSeconds > 0 || resending} onClick={() => void resend()} className="font-semibold text-primary underline-offset-2 hover:underline disabled:opacity-50">{resending ? "Sending…" : resendSeconds > 0 ? "Resend in " + resendSeconds + "s" : "Resend code"}</button></p>
        <p className="mt-5 text-center text-sm"><Link href="/apply" className="font-medium text-muted-foreground hover:text-foreground">Return to application</Link></p>
      </div>
    </section>
  );
}
