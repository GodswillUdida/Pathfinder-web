// src/components/auth/SocialAuth.tsx
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui cpoy 1/badge";
import { Button } from "@/components/ui cpoy 1/button";
import { useAuth } from "@/context/AuthContext";
import { notify } from "@/lib/notify";
import { POST_AUTH_KEY, writeLastMethod, type LastMethod } from "@/lib/auth-flow";

/* Official four-colour Google "G" (lucide has no brand marks) */
function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

interface Provider {
  id: "google";
  label: string;
  icon: ReactNode;
}

/** Add Apple / Microsoft here once the backend exposes /auth/<provider>. */
const PROVIDERS: Provider[] = [
  { id: "google", label: "Continue with Google", icon: <GoogleIcon className="size-5" /> },
];

export function SocialAuth({
  next,
  lastUsed,
  disabled,
}: {
  next: string | null;
  lastUsed: LastMethod | null;
  disabled?: boolean;
}) {
  const { signInWithGoogle } = useAuth();
  const [pending, setPending] = useState<Provider["id"] | null>(null);

  // Returning via the browser's Back button restores the page from bfcache
  // with our "pending" state frozen: reset it.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setPending(null);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const start = async (id: Provider["id"]) => {
    setPending(id);
    try {
      // The OAuth round-trip leaves our origin; stash the destination so the
      // callback page can send the person back (validate it with safeRedirect!)
      if (next) sessionStorage.setItem(POST_AUTH_KEY, next);
      else sessionStorage.removeItem(POST_AUTH_KEY);
      writeLastMethod("google");
      await signInWithGoogle();
    } catch (err) {
      setPending(null);
      notify.fromError(err, { title: "Couldn't start Google sign-in" });
    }
  };

  return (
    <div className="grid gap-2.5">
      {PROVIDERS.map((p) => (
        <Button
          key={p.id}
          type="button"
          variant="outline"
          onClick={() => start(p.id)}
          disabled={disabled || pending !== null}
          className="relative h-12 w-full justify-center gap-3 rounded-xl border-border bg-card text-sm font-semibold shadow-none transition-[transform,border-color,background-color] duration-300 [transition-timing-function:var(--ease-spring)] hover:-translate-y-0.5 hover:border-brand-300 hover:bg-card active:scale-[0.98]"
        >
          {pending === p.id ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Redirecting…
            </>
          ) : (
            <>
              {p.icon}
              {p.label}
            </>
          )}
          {lastUsed === p.id && pending === null && (
            <Badge
              variant="secondary"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full px-2 py-0 text-[10px] font-bold tracking-wider uppercase"
            >
              Last used
            </Badge>
          )}
        </Button>
      ))}
    </div>
  );
}