// src/components/auth/ResetPasswordForm.tsx
"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { PasswordField } from "./login/PasswordField";

const SPRING_EASE = "ease-[cubic-bezier(0.34,1.56,0.64,1)]";

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { resetPassword } = useAuth();
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("This reset link is missing or invalid. Request a new password reset link.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters");
      passwordRef.current?.focus();
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      confirmRef.current?.focus();
      return;
    }

    setPending(true);
    try {
      await resetPassword(token, password);
      notify.success("Password updated");
      router.replace("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset link is invalid or expired");
      setPending(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="pf-display text-[clamp(1.9rem,4vw,2.5rem)] leading-tight font-bold tracking-[-0.03em]">
          Set a new password
        </h1>
        <p className="mt-2 text-muted-foreground">
          Choose a strong password you haven’t used before.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {error && (
          <div role="alert" className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <span>{error}</span>
          </div>
        )}

        <PasswordField
          inputRef={passwordRef}
          value={password}
          onChange={setPassword}
          label="New password"
          autoComplete="new-password"
        />

        <PasswordField
          inputRef={confirmRef}
          value={confirm}
          onChange={setConfirm}
          label="Confirm new password"
          autoComplete="new-password"
        />

        <Button
          type="submit"
          size="lg"
          disabled={pending}
          className={cn(
            "group h-12 w-full justify-center gap-2 rounded-full text-sm font-semibold",
            "transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 active:scale-[0.97]",
            SPRING_EASE,
          )}
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Updating…
            </>
          ) : (
            <>
              Update password
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-semibold text-foreground underline underline-offset-2">
          Back to sign in
        </Link>
      </p>
    </>
  );
}