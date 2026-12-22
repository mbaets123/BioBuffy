"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import { FADE } from "@/lib/motion/motion";
import { useMotion } from "@/lib/motion/use-motion";
import type { Progress } from "@/lib/progress";
import type { Question } from "@/types";
import { ResultMark } from "./ResultMark";

/** De vraag die net gemaakt is. `n` telt door, zodat dezelfde vraag opnieuw maken ook telt. */
export interface JustAnswered {
  id: string;
  n: number;
}

/**
 * Eén vakje per vraag. Elke vraag houdt zijn eigen plek, dus je ziet wat je nog moet en welke
 * je kunt overdoen. Alleen het vakje van de vraag die je net maakte beweegt.
 */
export function ProgressCells({ questions, progress, justAnswered }: {
  questions: Question[];
  progress: Progress;
  justAnswered: JustAnswered | null;
}) {
  const newRef = useRef<HTMLSpanElement>(null);

  useMotion(justAnswered?.n ?? null, (m) => void m.animate(newRef.current, [
    { ...FADE[0], transform: "scale(.2)" },
    { opacity: 1, transform: "scale(1.25,1.5)", offset: 0.6 },
    { ...FADE[1], transform: "none" },
  ], { duration: 380 }));

  const count = (result: string) => questions.filter((q) => progress[q.id] === result).length;
  const made = questions.filter((q) => progress[q.id]).length;
  const label = [
    `${made} van ${questions.length} vragen gemaakt`,
    `${count("correct")} goed`,
    count("partial") > 0 && `${count("partial")} deels goed`,
    count("wrong") > 0 && `${count("wrong")} fout`,
    count("open") > 0 && `${count("open")} zelf vergeleken`,
  ].filter(Boolean).join(", ");

  return (
    <div role="img" aria-label={label} className="flex w-full gap-[3px] sm:gap-1">
      {questions.map((q, i) => (
        <span
          key={q.id}
          // Iets meer ruimte waar een nieuw niveau begint
          className={cn("h-4 min-w-0 flex-1 rounded-md bg-gres-blue/12", i > 0 && questions[i - 1].difficulty !== q.difficulty && "ml-1 sm:ml-2")}
        >
          {progress[q.id] && (
            <ResultMark ref={q.id === justAnswered?.id ? newRef : undefined} mark={progress[q.id]} className="h-full w-full" />
          )}
        </span>
      ))}
    </div>
  );
}
