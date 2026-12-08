// src/hooks/use-appearance.ts
"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  APPEARANCE_KEY,
  DARK_QUERY,
  DEFAULT_APPEARANCE,
  applyAppearance,
  parseAppearance,
  type Appearance,
  type Mode,
} from "@/lib/appearance";

/* ---------------------------- tiny external store --------------------------- */

const listeners = new Set<() => void>();
let current: Appearance | null = null;

const read = (): Appearance => {
  try {
    return parseAppearance(localStorage.getItem(APPEARANCE_KEY));
  } catch {
    return DEFAULT_APPEARANCE;
  }
};

const getSnapshot = (): Appearance => (current ??= read());
const getServerSnapshot = (): Appearance => DEFAULT_APPEARANCE;
const emit = () => listeners.forEach((l) => l());

function subscribe(cb: () => void) {
  listeners.add(cb);
  // Cross-tab sync
  const onStorage = (e: StorageEvent) => {
    if (e.key !== APPEARANCE_KEY) return;
    current = read();
    applyAppearance(current);
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Follows the OS theme; also re-applies when mode === "system". */
function subscribeDark(cb: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  const handler = () => {
    applyAppearance(getSnapshot());
    cb();
  };
  mq.addEventListener("change", handler);
  return () => mq.removeEventListener("change", handler);
}
const getDark = () => window.matchMedia(DARK_QUERY).matches;

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => unknown;
};

function update(patch: Partial<Appearance>) {
  const prev = getSnapshot();
  const next: Appearance = { ...prev, ...patch };
  if (
    next.mode === prev.mode &&
    next.preset === prev.preset &&
    next.reduceMotion === prev.reduceMotion
  ) {
    return;
  }

  const commit = () => {
    current = next;
    try {
      localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next));
    } catch {
      /* private mode / quota: still applies for this session */
    }
    applyAppearance(next);
    emit();
  };

  // Cross-fade the whole page on theme change (Chromium, Safari 18+).
  const doc = document as ViewTransitionDoc;
  const visual = next.mode !== prev.mode || next.preset !== prev.preset;
  const calm =
    next.reduceMotion ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (visual && !calm && doc.startViewTransition) {
    doc.startViewTransition(commit);
  } else {
    commit();
  }
}

/* ---------------------------------- hook ----------------------------------- */

export function useAppearance() {
  const a = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const systemDark = useSyncExternalStore(subscribeDark, getDark, () => false);

  const resolved: "light" | "dark" =
    a.mode === "system" ? (systemDark ? "dark" : "light") : a.mode;

  const setMode = useCallback((mode: Mode) => update({ mode }), []);
  const setPreset = useCallback((preset: string) => update({ preset }), []);
  const setReduceMotion = useCallback(
    (reduceMotion: boolean) => update({ reduceMotion }),
    [],
  );
  /** Flips whatever is currently on screen (resolves "system" first). */
  const toggleMode = useCallback(
    () =>
      update({
        mode: document.documentElement.classList.contains("dark")
          ? "light"
          : "dark",
      }),
    [],
  );

  return {
    ...a,
    resolved,
    setMode,
    setPreset,
    setReduceMotion,
    toggleMode,
  };
}