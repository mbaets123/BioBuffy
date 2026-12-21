"use client";

import { useMadeCounts, type ParagraphTotal } from "@/lib/progress";

/**
 * Smal balkje met "12 van 74 vragen gemaakt", opgeteld over de meegegeven paragrafen.
 * Nog niets gemaakt: dan staat er niets, ook geen lege balk.
 */
export function ProgressLabel({ paragraphs }: { paragraphs: ParagraphTotal[] }) {
  const made = useMadeCounts(paragraphs).reduce((sum, n) => sum + n, 0);
  const total = paragraphs.reduce((sum, p) => sum + p.total, 0);
  if (made === 0 || total === 0) return null;

  return (
    <div className="mt-2 text-xs font-medium text-foreground/80">
      <div aria-hidden="true" className="mb-1 h-1.5 overflow-hidden rounded-full bg-gres-blue/10">
        <div className="h-full rounded-full bg-[#8AB9AE]" style={{ width: `${(made / total) * 100}%` }} />
      </div>
      {made === total ? "✓ Alle vragen gemaakt" : `${made} van ${total} vragen gemaakt`}
    </div>
  );
}
