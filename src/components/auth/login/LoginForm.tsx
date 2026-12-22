// src/components/auth/LoginForm.tsx
"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Info, KeyRound, Loader2, Mail, Lock, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui cpoy 1/badge";
import { Button } from "@/components/ui cpoy 1/button";
import { Input } from "@/components/ui cpoy 1/input";
import { Label } from "@/components/ui cpoy 1/label";
import { MagicLinkPanel } from "@/components/auth/login/MagicLinkPanel";
import { PasswordField } from "@/components/auth/login/PasswordField";
import { SocialAuth } from "@/components/auth/login/SocialAuth";
import { useAuth } from "@/context/AuthContext";
import {
  AUTH_METHODS,
  SHOW_UPCOMING_METHODS,
  defaultDestination,
  describeLoginError,
  readLastMethod,
  safeRedirect,
  writeLastMethod,
  type AuthMethodId,
  type LastMethod,
  type LoginError,
} from "@/lib/auth-flow";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SPRING_EASE = "ease-[cubic-bezier(0.34,1.56,0.64,1)]";

function subscribeLastMethod(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

const METHOD_ICON: Record<AuthMethodId, LucideIcon> = {
  password: Lock,
  magic: Mail,
  passkey: KeyRound,
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login, hydrated, isAuthenticated, user } = useAuth();

  const next = safeRedirect(params.get("next"));
  const expired = params.get("reason") === "expired";

  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<LoginError | null>(null);
  const [method, setMethod] = useState<AuthMethodId>("password");
  const lastUsed = useSyncExternalStore(subscribeLastMethod, readLastMethod, () => null as LastMethod | null);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);


  // Already signed in (e.g. opened /login in a second tab): move along
  useEffect(() => {
    if (hydrated && isAuthenticated && !pending) {
      router.replace(next ?? defaultDestination(user));
    }
  }, [hydrated, isAuthenticated, pending, next, user, router]);

  /* ------------------------------ validation ------------------------------ */

  const emailError = !email.trim()
    ? "Enter your email address"
    : !EMAIL_RE.test(email.trim())
      ? "That email doesn't look right"
      : undefined;
  const passwordError = !password ? "Enter your password" : undefined;

  const showEmail = attempted || touched.email ? emailError : undefined;
  const showPassword = attempted || touched.password ? passwordError : undefined;

  /* ------------------------------- submission ------------------------------ */

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAttempted(true);
    setFormError(null);

    if (emailError || passwordError) {
      (emailError ? emailRef : passwordRef).current?.focus();
      return;
    }

    setPending(true);
    try {
      const signedIn = await login(email.trim(), password);
      writeLastMethod("password");
      notify.success("Welcome back", { id: "login", duration: 2500 });
      // Stay in the pending state: the page is navigating away
      router.replace(next ?? defaultDestination(signedIn));
    } catch (err) {
      const d = describeLoginError(err);

      if (d.kind === "unverified") {
        notify.info("Please verify your email", {
          description: "We'll take you to the verification step.",
        });
        router.push(`/verify-email?email=${encodeURIComponent(email.trim())}`);
        return;
      }

      setFormError(d);
      setPending(false);
      if (d.kind === "credentials") {
        setPassword("");
        passwordRef.current?.focus();
      }
    }
  };

  /* ----------------------------- method switcher --------------------------- */

  const visibleMethods = AUTH_METHODS.filter((m) => m.enabled || SHOW_UPCOMING_METHODS);
  const enabledCount = AUTH_METHODS.filter((m) => m.enabled).length;
  const showSwitcher = enabledCount > 1 || (SHOW_UPCOMING_METHODS && visibleMethods.length > 1);

  const query = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <>
      {/* 1 · Heading */}
      <div>
        <h1 className="pf-display text-[clamp(1.9rem,4vw,2.5rem)] leading-tight font-bold tracking-[-0.03em] text-foreground">
          Welcome back
        </h1>
        <p className="mt-2 text-muted-foreground">
          Sign in to continue your path to qualification.
        </p>
      </div>

      {/* 2 · Context banners */}
      {expired && (
        <div
          role="status"
          className="flex gap-3 rounded-2xl border border-info/30 bg-info/10 p-4 text-sm text-foreground"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
          Your session expired. Sign in again to pick up where you left off.
        </div>
      )}

      {/* 3 · Social */}
      <SocialAuth next={next} lastUsed={lastUsed} disabled={pending} />

      {/* 4 · Divider */}
      <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        or with email
        <span className="h-px flex-1 bg-border" />
      </div>

      {/* 5 · Method switcher (appears automatically once passwordless is enabled) */}
      {showSwitcher && (
        <div
          role="radiogroup"
          aria-label="Sign-in method"
          className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl border border-border bg-secondary/60 p-1"
        >
          {visibleMethods.map((m) => {
            const Icon = METHOD_ICON[m.id];
            return (
              <label key={m.id} className={cn("cursor-pointer", !m.enabled && "cursor-not-allowed")}>
                <input
                  type="radio"
                  name="method"
                  value={m.id}
                  disabled={!m.enabled}
                  checked={method === m.id}
                  onChange={() => setMethod(m.id)}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-semibold text-muted-foreground",
                    "transition-[transform,background-color,color,box-shadow] duration-300 active:scale-95",
                    SPRING_EASE,
                    "peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm",
                    "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-60",
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {m.label}
                  {!m.enabled && (
                    <Badge variant="secondary" className="rounded-full px-1.5 py-0 text-[9px] font-bold tracking-wider uppercase">
                      Soon
                    </Badge>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      )}

      {/* 6 · Active panel */}
      {method === "magic" ? (
        <MagicLinkPanel email={email} onEmailChange={setEmail} next={next} />
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          {formError && (
            <div
              role="alert"
              className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              <span>{formError.message}</span>
            </div>
          )}

          <div>
            <Label htmlFor="email" className="mb-1.5 block text-[13px] font-semibold text-foreground">
              Email address
            </Label>
            <Input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              inputMode="email"
              // "webauthn" token lets browsers offer passkeys here once enabled
              autoComplete="username webauthn"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus={!email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
              placeholder="you@example.com"
              aria-invalid={!!showEmail}
              aria-describedby={showEmail ? "email-error" : undefined}
              className="h-12 w-full rounded-xl border-border bg-background px-3.5 text-base shadow-none transition-colors hover:border-brand-300 md:text-sm"
            />
            {showEmail && (
              <p id="email-error" className="mt-1.5 flex items-start gap-1.5 text-[13px] text-destructive">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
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
            labelAside={
              <Link
                href={`/forgot-password${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ""}`}
                className="rounded text-[13px] font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Forgot password?
              </Link>
            }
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
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Signing in…
              </>
            ) : (
              <>
                Sign in
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
              </>
            )}
          </Button>
        </form>
      )}

      {/* 7 · Switch to register */}
      <p className="text-center text-sm text-muted-foreground">
        New to Pathfinder?{" "}
        <Link
          href={`/register${query}`}
          className="rounded font-semibold text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}