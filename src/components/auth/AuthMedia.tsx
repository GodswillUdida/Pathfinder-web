// src/components/auth/AuthMedia.tsx
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useAuthUI } from "./AuthUIContext";
import { cn } from "@/lib/utils";

const AUTH_IMAGE =
  "https://accountantss-pathfinder.vercel.app/assets/diploma-Bx0v4kKR.webp";

export function AuthMedia() {
  const { hasError } = useAuthUI();
  const [zoomed, setZoomed] = useState(false);

  // Preserve the one-way zoom once the auth form reports an error.
  useEffect(() => {
    if (hasError) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setZoomed(true);
    }
  }, [hasError]);

  return (
    <div className="auth-media absolute inset-y-0 left-0 hidden lg:block">
      <div data-surface="ink" className="pf-root dark relative size-full overflow-hidden">
        <Image
          src={AUTH_IMAGE}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 58vw, 0px"
          className={cn(
            "auth-kenburns object-cover will-change-transform",
            "transition-transform duration-[2.2s] ease-[cubic-bezier(0.22,1,0.36,1)]",
            zoomed && "scale-[1.07]",
          )}
        />

        {/* Keep your exact scrim + grain */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklch, var(--brand-navy) 55%, transparent) 0%, color-mix(in oklch, var(--brand-navy) 25%, transparent) 40%, color-mix(in oklch, var(--brand-navy) 92%, transparent) 100%)",
          }}
        />
        <div aria-hidden className="hero-grain" />

        {/* Keep the rest of your content exactly as it is */}
        <div className="relative z-10 flex h-full flex-col justify-between p-[clamp(1.75rem,3.5vw,3.5rem)] pr-[calc(var(--auth-slant)+clamp(1.75rem,3.5vw,3.5rem))]">
          {/* Brand + eyebrow + headline + proof cards — copy from your AuthShell */}
        </div>
      </div>
    </div>
  );
}