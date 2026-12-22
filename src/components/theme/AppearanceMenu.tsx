// src/components/theme/AppearanceMenu.tsx
"use client";

import { useId } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui cpoy 1/popover"; // npx shadcn@latest add popover
import { useAppearance } from "@/hooks/use-appearance";
import { PRESETS, type Mode } from "@/lib/appearance";
import { cn } from "@/lib/utils";

const MODES: { id: Mode; label: string; Icon: typeof Sun }[] = [
  { id: "light", label: "Light", Icon: Sun },
  { id: "dark", label: "Dark", Icon: Moon },
  { id: "system", label: "Auto", Icon: Monitor },
];

const EYEBROW =
  "mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

const SPRING_EASE = "ease-[cubic-bezier(0.34,1.56,0.64,1)]";

/* -------------------------------------------------------------------------- */
/*  Panel (used inside the popover AND inline in the mobile drawer)           */
/*  Native radios give us arrow-key navigation + screen-reader semantics.     */
/* -------------------------------------------------------------------------- */

export function AppearancePanel({ className }: { className?: string }) {
  const uid = useId();
  const { mode, preset, reduceMotion, setMode, setPreset, setReduceMotion } =
    useAppearance();

  return (
    <div className={cn("space-y-5", className)}>
      {/* Mode */}
      <fieldset>
        <legend className={EYEBROW}>Mode</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-secondary/60 p-1">
          {MODES.map(({ id, label, Icon }) => (
            <label key={id} className="cursor-pointer">
              <input
                type="radio"
                name={`${uid}-mode`}
                value={id}
                checked={mode === id}
                onChange={() => setMode(id)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-semibold text-muted-foreground",
                  "transition-[transform,background-color,color,box-shadow] duration-300 active:scale-95",
                  SPRING_EASE,
                  "peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm",
                  "peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Accent presets */}
      <fieldset>
        <legend className={EYEBROW}>Accent</legend>
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((p) => (
            <label key={p.id} className="cursor-pointer">
              <input
                type="radio"
                name={`${uid}-preset`}
                value={p.id}
                checked={preset === p.id}
                onChange={() => setPreset(p.id)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border border-transparent p-2 text-[11.5px] font-semibold text-muted-foreground",
                  "transition-[transform,background-color,border-color,color] duration-300 hover:bg-accent active:scale-95",
                  SPRING_EASE,
                  "peer-checked:border-border peer-checked:bg-card peer-checked:text-foreground",
                  "peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                )}
              >
                <span
                  aria-hidden
                  className="relative grid size-9 place-items-center rounded-full ring-1 ring-black/10 dark:ring-white/15"
                  style={{
                    // brand blue is derived as (brandHue - 13) in globals.css
                    background: `linear-gradient(135deg, oklch(0.52 0.22 ${p.brandHue - 13}) 50%, oklch(0.82 0.15 ${p.accentHue}) 50%)`,
                  }}
                >
                  {preset === p.id && (
                    <Check className="size-4 text-white drop-shadow" />
                  )}
                </span>
                {p.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Reduce motion */}
      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
        <span>
          <span className="block text-[13px] font-semibold text-foreground">
            Reduce motion
          </span>
          <span className="block text-xs text-muted-foreground">
            Calmer transitions and effects
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={reduceMotion}
          onChange={(e) => setReduceMotion(e.target.checked)}
          className={cn(
            "relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-muted transition-colors duration-300",
            "before:absolute before:left-0.5 before:top-0.5 before:size-5 before:rounded-full before:bg-background before:shadow before:transition-transform before:duration-300",
            "checked:bg-primary checked:before:translate-x-4",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          )}
        />
      </label>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Popover trigger (desktop navbar)                                          */
/*  Sun/Moon swap is pure CSS (dark: variant) → no hydration mismatch.        */
/* -------------------------------------------------------------------------- */

export function AppearanceMenu({ className }: { className?: string }) {
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label="Appearance settings"
        className={cn(
          "grid size-9 place-items-center rounded-xl text-muted-foreground transition-[transform,background-color,color] duration-300",
          SPRING_EASE,
          "hover:scale-105 hover:bg-accent hover:text-accent-foreground active:scale-95",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
      >
        <Sun className="size-[18px] dark:hidden" aria-hidden />
        <Moon className="hidden size-[18px] dark:block" aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={12}
        className="w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl p-4"
      >
        <p className="mb-4 font-display text-base font-semibold tracking-tight text-foreground">
          Appearance
        </p>
        <AppearancePanel />
      </PopoverContent>
    </Popover>
  );
}

/* The toaster moved to components/feedback/PfToaster.tsx (premium toasts).
   Re-exported so existing `ThemedToaster` imports keep working. */
export { PfToaster as ThemedToaster } from "@/components/feedback/PfToaster";