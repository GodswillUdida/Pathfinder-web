// src/components/feedback/PfToaster.tsx
"use client";

import { Suspense, useEffect, useRef, type CSSProperties } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster } from "sonner";
import { useAppearance } from "@/hooks/use-appearance";
import { SESSION_EXPIRED_EVENT, useOptionalAuth } from "@/context/AuthContext";
import { notify } from "@/lib/notify";

/**
 * Global, ambient notifications that no single screen owns:
 *  - connectivity (offline → sticky warning, online → brief confirmation)
 *  - session expiry (broadcast by apiClient after a failed token refresh)
 */
function AmbientToasts() {
  const router = useRouter();
  const pathname = usePathname();
  const auth = useOptionalAuth();

  // Only announce expiry to people who actually had a session
  const wasAuthed = useRef(false);
  useEffect(() => {
    wasAuthed.current = auth?.isAuthenticated ?? false;
  });

  useEffect(() => {
    const goOffline = () =>
      notify.warning("You're offline", {
        id: "net",
        description: "Changes won't save until you reconnect.",
        duration: Infinity,
      });
    const goOnline = () =>
      notify.success("Back online", { id: "net", duration: 2500 });

    if (!navigator.onLine) goOffline();
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  useEffect(() => {
    const onExpired = () => {
      if (!wasAuthed.current) return;
      notify.warning("Your session has expired", {
        id: "session",
        description: "Sign in again to pick up where you left off.",
        action: {
          label: "Sign in",
          onClick: () =>
            router.push(`/login?reason=expired&next=${encodeURIComponent(pathname)}`),
        },
        duration: 12_000,
      });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [router, pathname]);

  return null;
}

export function PfToaster() {
  const { resolved } = useAppearance();
  return (
    <>
      <Toaster
        theme={resolved}
        position="bottom-right"
        offset={24}
        mobileOffset={16}
        gap={10}
        visibleToasts={4}
        closeButton={false}
        containerAriaLabel="Notifications"
        // Our PfToast renders all chrome; Sonner only handles stacking, swipe,
        // timers, live-region and the Alt+T focus hotkey.
        toastOptions={{ unstyled: true }}
        style={{ "--width": "380px" } as CSSProperties}
      />
      <Suspense fallback={null}>
        <AmbientToasts />
      </Suspense>
    </>
  );
}