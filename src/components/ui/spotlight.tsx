"use client";

import type { MouseEvent, ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";

type SpotlightProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "nav" | "section" | "article";
};

export function Spotlight({ children, className = "", as: Tag = "div" }: SpotlightProps) {
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const glow = useMotionTemplate`radial-gradient(420px circle at ${x}px ${y}px, color-mix(in oklch, var(--brand-amber) 12%, transparent), transparent 70%)`;
  const edge = useMotionTemplate`radial-gradient(260px circle at ${x}px ${y}px, color-mix(in oklch, var(--brand-indigo) 70%, transparent), transparent 70%)`;

  const onMove = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  const MotionTag = motion[Tag];

  return (
    <MotionTag onMouseMove={onMove} className={`pf-card ${className}`}>
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: glow }} />
      <motion.div aria-hidden className="pf-ring" style={{ background: edge }} />
      <div className="relative h-full">{children}</div>
    </MotionTag>
  );
}