// src/lib/appearance.ts
// Shared by server + client. No "use client", no DOM access at import time.

export type Mode = "light" | "dark" | "system";

export interface Preset {
  id: string;
  label: string;
  /** OKLCH hue (0-360) → --t-brand-h */
  brandHue: number;
  /** OKLCH hue (0-360) → --t-accent-h */
  accentHue: number;
}

export interface Appearance {
  mode: Mode;
  preset: string;
  reduceMotion: boolean;
}

export const APPEARANCE_KEY = "pf:appearance";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

export const DEFAULT_APPEARANCE: Appearance = {
  mode: "system",
  preset: "pathfinder",
  reduceMotion: false,
};

/**
 * If lib/themes.ts already exports your hue-seeded themes, map them into this
 * list (id / label / brandHue / accentHue) and delete this array.
 */
// NOTE: globals.css derives the visible "brand blue" as (--t-brand-h - 13).
// So brandHue 275 → blue 262 (your original palette). Keep that offset in
// mind when adding presets: brandHue = desired blue hue + 13.
export const PRESETS: readonly Preset[] = [
  { id: "pathfinder", label: "Pathfinder", brandHue: 275, accentHue: 75 },
  { id: "lagoon", label: "Lagoon", brandHue: 218, accentHue: 45 },
  { id: "emerald", label: "Emerald", brandHue: 173, accentHue: 85 },
  { id: "violet", label: "Violet", brandHue: 305, accentHue: 350 },
  { id: "ember", label: "Ember", brandHue: 53, accentHue: 262 },
  { id: "rose", label: "Rose", brandHue: 21, accentHue: 262 },
] as const;

export function parseAppearance(raw: string | null): Appearance {
  if (!raw) return DEFAULT_APPEARANCE;
  try {
    const v = JSON.parse(raw) as Partial<Appearance>;
    return {
      mode:
        v.mode === "light" || v.mode === "dark" || v.mode === "system"
          ? v.mode
          : DEFAULT_APPEARANCE.mode,
      preset: PRESETS.some((p) => p.id === v.preset)
        ? (v.preset as string)
        : DEFAULT_APPEARANCE.preset,
      reduceMotion: v.reduceMotion === true,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

/** Writes the appearance onto <html>. Client only. */
export function applyAppearance(a: Appearance): void {
  const root = document.documentElement;
  const dark =
    a.mode === "dark" ||
    (a.mode === "system" && window.matchMedia(DARK_QUERY).matches);
  const p = PRESETS.find((x) => x.id === a.preset) ?? PRESETS[0];

  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  root.dataset.theme = p.id;
  root.style.setProperty("--t-brand-h", String(p.brandHue));
  root.style.setProperty("--t-accent-h", String(p.accentHue));
  root.dataset.motion = a.reduceMotion ? "reduced" : "full";
}

/**
 * Inline, blocking script for <head>. Runs before first paint so there is no
 * light→dark flash. Keep its logic in sync with applyAppearance() above.
 */
export function appearanceInitScript(): string {
  return `(function(){try{var d=document.documentElement,P=${JSON.stringify(
    PRESETS,
  )},a=JSON.parse(localStorage.getItem(${JSON.stringify(
    APPEARANCE_KEY,
  )})||"{}"),m=a.mode||"system",dark=m==="dark"||(m==="system"&&matchMedia(${JSON.stringify(
    DARK_QUERY,
  )}).matches),p=P.find(function(x){return x.id===a.preset})||P[0];d.classList.toggle("dark",dark);d.style.colorScheme=dark?"dark":"light";d.dataset.theme=p.id;d.style.setProperty("--t-brand-h",String(p.brandHue));d.style.setProperty("--t-accent-h",String(p.accentHue));d.dataset.motion=a.reduceMotion?"reduced":"full"}catch(e){}})()`;
}