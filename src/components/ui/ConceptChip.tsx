"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Concept } from "@/types";

/**
 * Kernbegrippen met hun betekenis. De betekenis staat in een vast vak onder de woorden, niet
 * in een ballon: een ballon viel op een telefoon buiten beeld en werkte niet met het toetsenbord.
 */
export function ConceptChips({ concepts }: { concepts: Concept[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex === null ? null : concepts[activeIndex];

  // Bij veel begrippen valt het vak op een telefoon net onder de rand: schuif het dan in beeld
  const meaningRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (activeIndex !== null) meaningRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (concepts.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {concepts.map((concept, i) => {
          const isActive = i === activeIndex;
          return (
            <button
              key={i}
              onClick={() => setActiveIndex(isActive ? null : i)}
              aria-pressed={isActive}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold shadow-sm transition-colors",
                isActive
                  ? "border-gres-blue bg-gres-blue text-white"
                  : "border-transparent bg-white/80 text-gres-blue hover:bg-gres-blue/10 dark:bg-gray-800/80"
              )}
            >
              {concept.term}
            </button>
          );
        })}
      </div>
      <p
        ref={meaningRef}
        aria-live="polite"
        className="mt-3 scroll-mb-4 min-h-[4.5rem] rounded-xl bg-white/70 px-4 py-3 text-sm leading-relaxed dark:bg-gray-800/60"
      >
        {active ? (
          <>
            <strong className="text-gres-blue">{active.term}:</strong>{" "}
            {active.definition || "hier heb ik nog geen uitleg bij. Vraag het me in de chat!"}
          </>
        ) : (
          <span className="text-muted-foreground">
            👆 Kies een woord, dan lees je hier wat het betekent.
          </span>
        )}
      </p>
    </>
  );
}
