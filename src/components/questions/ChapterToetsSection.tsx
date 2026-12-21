"use client";

import { useState, type ReactNode } from "react";
import { ToetsMode, type SavedTestState } from "./ToetsMode";
import { toetsKey } from "@/lib/progress";
import { useStoredState } from "@/lib/use-stored-state";
import type { Question } from "@/types";

interface ChapterToetsSectionProps {
  questions: Question[];
  chapterTitle: string;
  paragraphs: { id: string; title: string }[];
  /** The paragraph Link/Card elements rendered by the server component */
  children: ReactNode;
}

export function ChapterToetsSection({
  questions,
  chapterTitle,
  paragraphs,
  children,
}: ChapterToetsSectionProps) {
  const [open, setOpen] = useState(false);
  const [saved] = useStoredState<SavedTestState | null>(toetsKey(chapterTitle), null);

  // Tijdens de toets zijn de paragraafkaarten weg: één misklik erop en je bent je toets uit
  if (open) {
    return (
      <ToetsMode
        questions={questions}
        paragraphTitle={chapterTitle}
        paragraphs={paragraphs}
        onClose={() => {
          setOpen(false);
          // Anders sta je onderaan bij de laatste paragraaf, want de pagina is ineens veel langer
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  return (
    <>
      {/* Bovenaan, want wie morgen toets heeft zoekt dit en scrolt niet langs zeven paragrafen */}
      {questions.length > 0 && (
        <button
          onClick={() => setOpen(true)}
          className="group mb-8 flex w-full items-center gap-4 rounded-2xl border border-[#E94E5B]/40 bg-[#E94E5B]/[0.06] px-4 py-4 text-left transition-all duration-300 hover:border-[#E94E5B]/70 hover:bg-[#E94E5B]/10 hover:shadow-lg"
        >
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E94E5B]/15 text-xl">
            📝
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-heading text-base text-gres-red">
              {saved ? "Je toets is nog niet af" : "Oefentoets"}
            </span>
            <span className="block text-sm text-muted-foreground">
              {saved
                ? `Je was bij vraag ${saved.currentIdx + 1} van ${saved.testQuestions.length}. Ga verder!`
                : "Heb je een toets? Test jezelf en krijg een cijfer."}
            </span>
          </span>
          <span aria-hidden="true" className="text-xl text-gres-red">→</span>
        </button>
      )}

      <div className="mb-6 flex items-center gap-3">
        <div className="h-1 w-8 rounded-full bg-gres-yellow" />
        <h2 className="text-lg font-semibold">Paragrafen</h2>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </>
  );
}
