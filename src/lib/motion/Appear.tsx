"use client";

import { useRef } from "react";
import { FADE } from "./motion";
import { useMotion } from "./use-motion";

/** Blok dat zacht verschijnt als het voor het eerst getoond wordt. */
export function Appear({ delay = 0, className, children }: { delay?: number; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useMotion("start", (m) => void m.animate(ref.current, FADE, { duration: 220, delay }));
  return <div ref={ref} className={className}>{children}</div>;
}
