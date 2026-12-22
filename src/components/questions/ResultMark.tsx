import type { Ref } from "react";
import { cn } from "@/lib/utils";

/** Uitslag van één vraag. "todo" = nog niet gemaakt, "unchecked" = kon niet nagekeken worden. */
export type Mark = "correct" | "partial" | "wrong" | "open" | "skipped" | "unchecked" | "todo";

/** Bij elke kleur hoort een eigen teken, want kleur alleen is niet genoeg. */
const MARKS: Record<Mark, { className: string; path?: string }> = {
  correct: { className: "bg-[#8AB9AE] text-[#10302a]", path: "M3.5 8.5L6.6 11.5L12.5 4.8" },
  partial: { className: "bg-gres-yellow text-[#3b2a00]", path: "M3.5 8Q5.8 5 8 8T12.5 8" },
  wrong: { className: "bg-gres-red text-white", path: "M4.8 4.8L11.2 11.2M11.2 4.8L4.8 11.2" },
  open: { className: "bg-gres-blue text-white", path: "M8 8V8.01" },
  skipped: { className: "bg-muted-foreground/25 text-foreground", path: "M4 4.5L7.5 8L4 11.5M8.5 4.5L12 8L8.5 11.5" },
  unchecked: { className: "border border-dashed border-muted-foreground text-muted-foreground", path: "M5.6 6.2Q5.8 3.9 8.1 3.9T10.5 6.1Q10.5 7.4 8 8.7M8 11.9V11.95" },
  todo: { className: "bg-gres-blue/12" },
};

/** Gekleurd vakje met een teken. Alleen beeld: zet de uitslag er ook in woorden bij. */
export function ResultMark({ mark, className, ref }: { mark: Mark; className?: string; ref?: Ref<HTMLSpanElement> }) {
  const { className: color, path } = MARKS[mark];
  return (
    <span ref={ref} aria-hidden="true" className={cn("flex items-center justify-center rounded-md", color, className)}>
      {path && (
        <svg viewBox="0 0 16 16" className="h-full max-h-4 w-full" fill="none" stroke="currentColor" strokeWidth={mark === "open" ? 5 : 2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d={path} />
        </svg>
      )}
    </span>
  );
}
