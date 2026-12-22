"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { Chapter } from "@/types";

interface ParagraphSidebarProps {
  chapter: Chapter;
}

/**
 * Menu met alle paragrafen van het hoofdstuk. Staat gewoon in de pagina en zweeft niet:
 * een zwevende knop dekte op een telefoon de verzendknop van de chat en het antwoord af.
 * Het paneel vult de breedte van het dichtstbijzijnde `relative` element.
 */
export function ParagraphSidebar({ chapter }: ParagraphSidebarProps) {
  const params = useParams();
  const activeParagraphId = params.paragraphId as string;
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="paragrafenmenu"
        className="relative z-30 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-gres-blue px-4 text-sm font-semibold text-white shadow-md transition-all hover:shadow-lg"
      >
        <span aria-hidden="true">{open ? "✕" : "☰"}</span>
        Paragrafen
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-20 cursor-pointer bg-black/20" onClick={() => setOpen(false)} />
          <nav
            id="paragrafenmenu"
            aria-label={`Paragrafen van hoofdstuk ${chapter.order}`}
            className="absolute inset-x-0 top-full z-30 mx-auto mt-2 max-w-md rounded-2xl border border-gres-blue/10 bg-card p-3 shadow-xl"
          >
            <p className="px-3 pb-2 text-sm font-semibold text-gres-blue">
              Hoofdstuk {chapter.order}: {chapter.title}
            </p>
            <ul className="max-h-[60vh] space-y-1 overflow-y-auto">
              {chapter.paragraphs.map((paragraph) => {
                const isActive = activeParagraphId === paragraph.id;
                return (
                  <li key={paragraph.id}>
                    <Link
                      href={`/hoofdstuk/${chapter.id}/${paragraph.id}`}
                      onClick={() => setOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-200",
                        isActive
                          ? "border border-gres-yellow/30 bg-gres-yellow/20 font-semibold text-gres-blue shadow-sm"
                          : "text-foreground hover:bg-gres-blue/5"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                          isActive ? "bg-gres-blue text-white" : "bg-muted text-muted-foreground"
                        )}
                      >
                        {chapter.order}.{paragraph.order}
                      </span>
                      {paragraph.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 border-t border-gres-blue/10 pt-3">
              <Link
                href={`/hoofdstuk/${chapter.id}`}
                className="flex min-h-11 items-center rounded-lg bg-gres-blue/5 px-3 text-sm font-medium text-gres-blue transition hover:bg-gres-blue/10"
              >
                ← Hoofdstuk {chapter.order} en de oefentoets
              </Link>
            </div>
          </nav>
        </>
      )}
    </>
  );
}
