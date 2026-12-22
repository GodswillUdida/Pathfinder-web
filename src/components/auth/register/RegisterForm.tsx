// src/components/auth/register/RegisterForm.tsx
"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui cpoy 1/button";
import { Input } from "@/components/ui cpoy 1/input";
import { Label } from "@/components/ui cpoy 1/label";
import { useAuth } from "@/context/AuthContext";
import { safeRedirect } from "@/lib/auth-flow";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { SocialAuth } from "../login/SocialAuth";
import { PasswordField } from "../login/PasswordField";
import { normaliseAuthError, type AuthError } from "@/lib/auth-errors";
import { useAuthUI } from "@/components/auth/AuthUIContext"; // ← new

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SPRING_EASE = "ease-[cubic-bezier(0.34,1.56,0.64,1)]";

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { register } = useAuth();
  const { setHasError } = useAuthUI(); // controls image zoom

  const next = safeRedirect(params.get("next"));
  const query = next ? `?next=${encodeURIComponent(next)}` : "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
//   const [confirm, setConfirm] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    confirm: false,
  });
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<AuthError | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  // ── Validation ──────────────────────────────────────────────
  const nameError = !name.trim() ? "Enter your full name" : undefined;
  const emailError = !email.trim()
    ? "Enter your email address"
    : !EMAIL_RE.test(email.trim())
      ? "That email doesn't look right"
      : undefined;
  const passwordError = !password
    ? "Create a password"
    : password.length < 8
      ? "Use at least 8 characters"
      : undefined;
//   const confirmError = !confirm
//     ? "Confirm your password"
//     : confirm !== password
    //   ? "Passwords do not match"
    //   : undefined;
  const termsError = !accepted ? "You must accept the terms" : undefined;

  const showName = attempted || touched.name ? nameError : undefined;
  const showEmail = attempted || touched.email ? emailError : undefined;
  const showPassword = attempted || touched.password ? passwordError : undefined;
//   const showConfirm = attempted || touched.confirm ? confirmError : undefined;

  // ── Submit ──────────────────────────────────────────────────
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAttempted(true);
    setFormError(null);
    setHasError(false);

    if (nameError || emailError || passwordError || termsError) {
      (nameError
        ? nameRef
        : emailError
          ? emailRef
          : passwordError
            ? passwordRef
            : confirmRef
      ).current?.focus();
      return;
    }

    setPending(true);
    try {
      await register(name.trim(), email.trim(), password);
      notify.success("Account created", {
        description: "Check your email to verify your account.",
      });
      const verifyUrl = `/verify-email?email=${encodeURIComponent(email.trim())}${
        next ? `&next=${encodeURIComponent(next)}` : ""
      }`;
      router.push(verifyUrl);
    } catch (err) {
      const normalised = normaliseAuthError(err);
      setFormError(normalised);
      setHasError(true); // ← triggers image zoom

      if (normalised.kind === "network" || normalised.kind === "server") {
        notify.error(normalised.title, { description: normalised.message });
      }
      setPending(false);
    }
  };

  return (
    <>
      {/* Heading — matched exactly to Login scale */}
      <div>
        <h1 className="pf-display text-[clamp(1.75rem,3.6vw,2.15rem)] leading-[1.15] font-bold tracking-[-0.03em] text-foreground">
          Create your account
        </h1>
        <p className="mt-1.5 text-[14px] text-muted-foreground">
          Start your path to qualification in under a minute.
        </p>
      </div>

      <SocialAuth next={next} lastUsed={null} disabled={pending} />

      <div
        className="flex items-center gap-3 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase"
        aria-hidden
      >
        <span className="h-px flex-1 bg-border" />
        or with email
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {/* Structured error */}
        {formError && (
          <div
            role="alert"
            className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm animate-in fade-in slide-in-from-top-1 duration-300"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div className="min-w-0">
              <p className="font-semibold text-foreground">{formError.title}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {formError.message}
              </p>
              {formError.action && (
                <Link
                  href={formError.action.href}
                  className="mt-2 inline-block text-[13px] font-semibold text-destructive underline-offset-2 hover:underline"
                >
                  {formError.action.label} →
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Name */}
        <div>
          <Label htmlFor="name" className="mb-1.5 block text-[13px] font-semibold">
            Full name
          </Label>
          <Input
            ref={nameRef}
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            placeholder="Adaeze Okafor"
            aria-invalid={!!showName}
            className="h-11 rounded-xl border-border bg-background px-3.5 text-[14px] shadow-none md:text-sm"
          />
          {showName && (
            <p className="mt-1.5 flex items-start gap-1.5 text-[13px] text-destructive">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              {showName}
            </p>
          )}
        </div>

        {/* Email */}
        <div>
          <Label htmlFor="email" className="mb-1.5 block text-[13px] font-semibold">
            Email address
          </Label>
          <Input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder="you@example.com"
            aria-invalid={!!showEmail}
            className="h-11 rounded-xl border-border bg-background px-3.5 text-[14px] shadow-none md:text-sm"
          />
          {showEmail && (
            <p className="mt-1.5 flex items-start gap-1.5 text-[13px] text-destructive">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              {showEmail}
            </p>
          )}
        </div>

        <PasswordField
          inputRef={passwordRef}
          value={password}
          onChange={setPassword}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          error={showPassword}
          label="Password"
          autoComplete="new-password"
        />

        {/* <PasswordField
          inputRef={confirmRef}
          value={confirm}
          onChange={setConfirm}
          onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
          error={showConfirm}
          label="Confirm password"
          autoComplete="new-password"
        /> */}

        {/* Terms */}
        <label className="flex items-start gap-3 text-[13px] leading-snug text-muted-foreground">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 size-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-ring"
          />
          <span>
            I agree to the{" "}
            <Link
              href="/terms"
              className="font-semibold text-foreground underline-offset-2 hover:underline"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="font-semibold text-foreground underline-offset-2 hover:underline"
            >
              Privacy Policy
            </Link>
          </span>
        </label>
        {attempted && termsError && (
          <p className="text-[13px] text-destructive">{termsError}</p>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={pending}
          className={cn(
            "group h-11 w-full justify-center gap-2 rounded-full text-sm font-semibold",
            "transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 active:scale-[0.97]",
            SPRING_EASE,
          )}
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Creating account…
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={`/login${query}`}
          className="rounded font-semibold text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}