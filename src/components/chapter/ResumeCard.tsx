"use client";

import Link from "next/link";
import { LAST_PARAGRAPH_KEY, useMadeCounts, type ParagraphTotal } from "@/lib/progress";
import { useStoredState } from "@/lib/use-stored-state";

export interface ResumeParagraph extends ParagraphTotal {
  href: string;
  title: string;
}

/** "Ga verder waar je was" op de homepage. Verschijnt pas als er op dit apparaat iets gedaan is. */
export function ResumeCard({ paragraphs }: { paragraphs: ResumeParagraph[] }) {
  const [lastId] = useStoredState<string | null>(LAST_PARAGRAPH_KEY, null);
  const counts = useMadeCounts(paragraphs);

  let index = paragraphs.findIndex((p) => p.id === lastId);
  // Voortgang van vóór deze functie: neem de laatste paragraaf waar vragen van gemaakt zijn
  if (index < 0) index = counts.findLastIndex((n) => n > 0);
  const paragraph = paragraphs[index];
  if (!paragraph) return null;

  const made = counts[index];
  return (
    <Link
      href={paragraph.href}
      className="mx-auto mt-4 flex max-w-xl items-center gap-4 rounded-2xl border border-gres-yellow/50 bg-card px-4 py-3 shadow-md transition-all hover:border-gres-yellow hover:shadow-lg"
    >
      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gres-yellow/25 text-xl">
        🦬
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-muted-foreground">Ga verder waar je was</span>
        <span className="block font-semibold leading-snug text-gres-blue">{paragraph.title}</span>
        <span className="block text-xs text-muted-foreground">
          {made === 0
            ? "Nog geen vragen gemaakt"
            : made === paragraph.total
            ? "Alle vragen gemaakt, lekker bezig!"
            : `${made} van ${paragraph.total} vragen gemaakt`}
        </span>
      </span>
      <span aria-hidden="true" className="text-xl text-gres-blue">→</span>
    </Link>
  );
}
