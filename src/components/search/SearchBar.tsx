"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { levenshtein } from "@/lib/text-utils";
import type { Chapter } from "@/types";

interface SearchBarProps {
  chapters: Chapter[];
}

interface SearchResult {
  type: "paragraph" | "concept";
  chapterId: string;
  paragraphId: string;
  title: string;
  subtitle: string;
  match: string;
  /** Lager = beter: eerst titels, dan begrippen, dan leerdoelen, dan losse treffers in een uitleg */
  rank: number;
}

const MAX_RESULTS = 8;

/** Woorden die een leerling meetypt maar die niets over de lesstof zeggen. */
const FILLER_WORDS = new Set(
  "aan als bij dan dat deze die dit doe een gaat gaan geen goed graag heb hebben hebt heeft help het hoe hoofdstuk ik iets in is ja je jij kan kun kunt leg leren les maar mag me mee met mij mijn moet morgen naar niet niets niks nog nou om ook op of over paragraaf snap snappen toets te tot uit uitleg uitleggen van vind voor vraag waar waarom wanneer was wat weet welke werkt werken wel wie wil worden wordt zijn zit zo".split(" ")
);

/** Kleine letters en zonder accenten, zodat "bacterien" ook Bacteriën vindt. */
function simplify(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\*\*/g, "").toLowerCase();
}

/** Lijkt een woord uit `text` op het zoekwoord? Alleen voor langere woorden, anders lijkt alles op alles. */
function soundsLike(text: string, word: string): boolean {
  if (word.length < 6) return false;
  return text.split(/[^a-z0-9]+/).some((w) => w.length >= 5 && levenshtein(w, word) <= 2);
}

function search(chapters: Chapter[], matches: (simplified: string) => boolean): SearchResult[] {
  const found: SearchResult[] = [];
  for (const chapter of chapters) {
    for (const paragraph of chapter.paragraphs) {
      const base = { chapterId: chapter.id, paragraphId: paragraph.id };
      const nr = `${chapter.order}.${paragraph.order}`;
      const subtitle = `${nr} ${paragraph.title}`;

      if (matches(simplify(paragraph.title))) {
        found.push({ ...base, type: "paragraph", title: paragraph.title, subtitle: `Hoofdstuk ${chapter.order}: ${chapter.title}`, match: `§${nr}`, rank: 0 });
      }
      for (const concept of paragraph.concepts) {
        const inTerm = matches(simplify(concept.term));
        if (inTerm || (concept.definition && matches(simplify(concept.definition)))) {
          found.push({ ...base, type: "concept", title: concept.term, subtitle, match: concept.definition || "", rank: inTerm ? 1 : 3 });
        }
      }
      for (const goal of paragraph.learningGoals) {
        if (matches(simplify(goal))) {
          found.push({ ...base, type: "paragraph", title: goal.replace(/\*\*/g, ""), subtitle, match: "Leerdoel", rank: 2 });
        }
      }
    }
  }
  const seen = new Set<string>();
  return found
    .sort((a, b) => a.rank - b.rank)
    .filter((r) => {
      const key = `${r.paragraphId}|${r.title}`;
      return seen.has(key) ? false : seen.add(key);
    })
    .slice(0, MAX_RESULTS);
}

export function SearchBar({ chapters }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const q = simplify(query.trim());
    if (q.length < 2) return [];
    const exact = search(chapters, (text) => text.includes(q));
    if (exact.length > 0) return exact;

    // Niets gevonden op de hele zin ("ik snap fotosynthese niet"): zoek op de woorden die ertoe
    // doen, en laat daarna pas een typfout toe.
    const words = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !FILLER_WORDS.has(w));
    if (words.length === 0) return [];
    const byWord = search(chapters, (text) => words.some((w) => text.includes(w)));
    return byWord.length > 0 ? byWord : search(chapters, (text) => words.some((w) => soundsLike(text, w)));
  }, [query, chapters]);

  const showResults = open && query.trim().length >= 2;

  return (
    <div
      className="relative mx-auto max-w-xl"
      // Sluit pas als de focus het hele zoekblok verlaat, zodat je met Tab bij de resultaten komt
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <form
        role="search"
        className="relative"
        onSubmit={(e) => {
          e.preventDefault();
          const first = results[0];
          if (first) router.push(`/hoofdstuk/${first.chapterId}/${first.paragraphId}`);
        }}
      >
        <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-lg">🔍</span>
        <input
          type="text"
          enterKeyHint="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Wat wil je leren?"
          aria-label="Zoek een begrip, paragraaf of leerdoel"
          autoComplete="off"
          className="w-full rounded-2xl border border-gres-blue/15 bg-white/95 dark:bg-gray-800/95 pl-12 pr-4 py-3.5 text-base shadow-md backdrop-blur placeholder:text-muted-foreground focus:outline-none focus:ring-3 focus:ring-gres-blue/50 focus:border-gres-blue/30 transition-all"
        />
      </form>

      {/* Results dropdown */}
      {showResults && (
        <div className="absolute top-full left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-gres-blue/15 bg-white dark:bg-gray-800 shadow-xl">
          <p role="status" className={results.length > 0 ? "sr-only" : "p-4 text-center text-sm text-muted-foreground"}>
            {results.length > 0
              ? `${results.length} ${results.length === 1 ? "resultaat" : "resultaten"}`
              : `Niks gevonden voor "${query}". Probeer één woord, zoals cel of skelet.`}
          </p>
          {results.length > 0 && (
            <ul className="max-h-[min(320px,45vh)] overflow-y-auto divide-y divide-gres-blue/10">
              {results.map((result, i) => (
                <li key={`${result.paragraphId}-${result.title}-${i}`}>
                  <Link
                    href={`/hoofdstuk/${result.chapterId}/${result.paragraphId}`}
                    // Safari geeft een aangeklikte link geen focus; zonder dit sluit de lijst vóór de klik aankomt
                    onMouseDown={(e) => e.preventDefault()}
                    className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-gres-blue/5 focus-visible:-outline-offset-4"
                  >
                    <span aria-hidden="true" className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gres-yellow/20 text-xs">
                      {result.type === "concept" ? "📚" : "📖"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground line-clamp-2">
                        {result.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {result.subtitle}
                      </p>
                      {result.type === "concept" && result.match && (
                        <p className="mt-0.5 text-xs text-muted-foreground truncate">
                          {result.match}
                        </p>
                      )}
                    </div>
                    <span className="mt-0.5 shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                      {result.type === "concept" ? "Begrip" : result.match}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
