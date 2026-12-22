// src/components/auth/VerifyEmailForm.tsx
"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { safeRedirect } from "@/lib/auth-flow";
import { cn } from "@/lib/utils";

const LENGTH = 6;
const SPRING_EASE = "ease-[cubic-bezier(0.34,1.56,0.64,1)]";

export function VerifyEmailForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const next = params.get("next");
  const { verifyEmail, resendVerificationEmail } = useAuth();

  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const submittingRef = useRef(false);

  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // countdown for resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const focus = (i: number) => inputs.current[i]?.focus();

  const update = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const nextDigits = [...digits];
    nextDigits[index] = value.slice(-1);
    setDigits(nextDigits);
    setError(null);

    if (value && index < LENGTH - 1) focus(index + 1);

    // auto-submit when complete
    if (nextDigits.every((d) => d) && nextDigits.join("").length === LENGTH) {
      submit(nextDigits.join(""));
    }
  };

  const onKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      focus(index - 1);
    }
  };

  const onPaste = (e: ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!pasted) return;
    const nextDigits = Array(LENGTH).fill("");
    pasted.split("").forEach((c, i) => (nextDigits[i] = c));
    setDigits(nextDigits);
    focus(Math.min(pasted.length, LENGTH - 1));
    if (pasted.length === LENGTH) submit(pasted);
  };

  const submit = async (code: string) => {
    if (submittingRef.current || pending) return;
    if (!email) {
      setError("The email address is missing. Return to registration and request a new verification code.");
      return;
    }

    submittingRef.current = true;
    setPending(true);
    setError(null);
    try {
      await verifyEmail(email, code);
      notify.success("Email verified");
      router.replace(safeRedirect(next) ?? "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired code");
      setDigits(Array(LENGTH).fill(""));
      focus(0);
      submittingRef.current = false;
      setPending(false);
    }
  };

  const resend = async () => {
    if (resendCooldown > 0 || resending || !email) return;
    setResending(true);
    try {
      await resendVerificationEmail(email);
      notify.success("Code sent", { description: "Check your inbox" });
      setResendCooldown(60);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not resend code");
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="pf-display text-[clamp(1.9rem,4vw,2.5rem)] leading-tight font-bold tracking-[-0.03em] text-foreground">
          Check your email
        </h1>
        <p className="mt-2 text-muted-foreground">
          We sent a 6-digit code to{" "}
          <span className="font-semibold text-foreground">{email || "your email"}</span>
        </p>
      </div>

      <div className="space-y-6">
        <div
          className="flex justify-between gap-2"
          onPaste={onPaste}
          role="group"
          aria-label="Verification code"
        >
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { inputs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={d}
              disabled={pending}
              onChange={(e) => update(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              className={cn(
                "h-14 w-12 rounded-xl border border-border bg-background text-center text-xl font-semibold tabular-nums",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                "disabled:opacity-60",
                error && "border-destructive",
              )}
              aria-label={`Digit ${i + 1}`}
            />
          ))}
        </div>

        {error && (
          <div role="alert" className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="button"
          size="lg"
          disabled={pending || digits.some((d) => !d)}
          onClick={() => submit(digits.join(""))}
          className={cn(
            "h-12 w-full justify-center gap-2 rounded-full text-sm font-semibold",
            "transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 active:scale-[0.97]",
            SPRING_EASE,
          )}
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Verifying…
            </>
          ) : (
            "Verify email"
          )}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Didn’t receive the code?{" "}
          <button
            type="button"
            onClick={resend}
            disabled={resendCooldown > 0 || resending || !email}
            className="font-semibold text-foreground underline-offset-2 hover:underline disabled:opacity-50"
          >
            {resending ? "Sending…" : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
          </button>
        </p>

        <p className="text-center text-sm text-muted-foreground">
          <Link href="/login" className="font-semibold text-foreground underline underline-offset-2">
            Back to sign in
          </Link>
        </p>
      </div>
    </>
  );
}