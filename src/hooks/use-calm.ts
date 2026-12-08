// src/hooks/use-calm.ts
"use client";

import { useReducedMotion } from "framer-motion";
import { useAppearance } from "@/hooks/use-appearance";

/** True when the OS OR the in-app "Reduce motion" switch asks for less motion. */
export function useCalm(): boolean {
  const os = useReducedMotion();
  const { reduceMotion } = useAppearance();
  return !!os || reduceMotion;
}