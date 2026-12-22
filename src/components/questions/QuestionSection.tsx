"use client";

import { useState, useRef, useCallback } from "react";
import { QuestionCard } from "./QuestionCard";
import { AIQuestionGenerator } from "./AIQuestionGenerator";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/lib/use-stored-state";
import { NO_PROGRESS, progressKey, type Progress, type QuestionResult } from "@/lib/progress";
import { Button } from "@/components/ui/button";
import type { Question } from "@/types";
import { Buffy } from "@/components/buffy/Buffy";
import { LevelDone, ParagraphDone } from "./LevelDone";
import { ProgressCells, type JustAnswered } from "./ProgressCells";

const DIFFICULTY_LABELS = [
  { level: 1, label: "Basis", desc: "Herhaal wat je hebt geleerd", color: "from-green-400 to-emerald-500" },
  { level: 2, label: "Toepassen", desc: "Gebruik de stof in een bekende situatie", color: "from-blue-400 to-cyan-500" },
  { level: 3, label: "Uitdaging", desc: "Gebruik de stof in een nieuwe situatie", color: "from-orange-400 to-amber-500" },
  { level: 4, label: "Expert", desc: "Leg zelf verbanden en denk verder", color: "from-purple-400 to-violet-500" },
];

/** Wat er net af is, voor de stempel of het juichen. Oude voortgang viert niets. */
interface Finished {
  what: number | "paragraaf";
  n: number;
}

/* ---------- Niveauknop ---------- */
function LevelButton({
  level, label, made, count, isActive, onClick,
}: {
  level: number; label: string; made: number; count: number;
  isActive: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={count === 0}
      aria-pressed={isActive}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-full border px-3 text-sm font-medium transition-all sm:px-4",
        isActive
          ? "border-gres-blue bg-gres-blue text-white shadow-md"
          : "bg-card hover:shadow-sm hover:border-gres-blue/30",
        count === 0 && "opacity-40 cursor-not-allowed"
      )}
    >
      <span aria-hidden="true" className="mr-1 text-xs">{"★".repeat(level)}</span>
      {label}
      <span className={cn("ml-1.5 rounded-full px-1.5 py-0.5 text-xs font-bold", isActive ? "bg-black/25" : "bg-muted")}>
        {made}/{count}
        <span className="sr-only"> gemaakt</span>
      </span>
    </button>
  );
}

interface QuestionSectionProps {
  questions: Question[];
  paragraphId: string;
}

export function QuestionSection({ questions, paragraphId }: QuestionSectionProps) {
  // Begin bij het eerste niveau met vragen, zodat er meteen iets te doen staat
  const [activeLevel, setActiveLevel] = useState<number | null>(
    () => DIFFICULTY_LABELS.find(({ level }) => questions.some((q) => q.difficulty === level))?.level ?? null
  );
  const [aiOpen, setAiOpen] = useState(false);
  const [aiCount, setAiCount] = useState(0);
  // Verhogen maakt de vraagkaarten opnieuw aan, zodat "opnieuw beginnen" ook de invoer wist
  const [resetCount, setResetCount] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const levelsRef = useRef<HTMLDivElement>(null);

  // Voortgang per paragraaf bewaren, zodat een refresh niets wist
  const [progress, setProgress] = useStoredState<Progress>(
    progressKey(paragraphId),
    NO_PROGRESS
  );

  const [justAnswered, setJustAnswered] = useState<JustAnswered | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);

  // Eén waarde per vraag: een verbeterd antwoord vervangt het oude
  const handleAnswered = useCallback((id: string, result: QuestionResult) => {
    setProgress((prev) => ({ ...prev, [id]: result }));
    setJustAnswered((prev) => ({ id, n: (prev?.n ?? 0) + 1 }));

    // Vieren alleen als dit de laatste nieuwe vraag was, niet bij het verbeteren van een oude
    if (progress[id]) return;
    const level = questions.find((q) => q.id === id)?.difficulty;
    const isDone = (list: Question[]) => list.every((q) => q.id === id || progress[q.id]);
    const what = isDone(questions) ? "paragraaf" : level && isDone(questions.filter((q) => q.difficulty === level)) ? level : null;
    if (what) setFinished((prev) => ({ what, n: (prev?.n ?? 0) + 1 }));
  }, [setProgress, progress, questions]);

  function handleResetProgress() {
    setProgress(null);
    setJustAnswered(null);
    setFinished(null);
    setResetCount((n) => n + 1);
    setConfirmReset(false);
  }

  function showLevel(level: number) {
    setFinished(null); // terug naar dit niveau: de stempel staat er dan gewoon
    setActiveLevel(level);
    setAiOpen(false);
  }

  function showAi() {
    setFinished(null);
    setAiOpen(true);
    setActiveLevel(null);
  }

  /** Vanaf de knop onder de vragen: terug naar het begin van de lijst die nu verschijnt. */
  function scrollToLevels() {
    requestAnimationFrame(() => levelsRef.current?.scrollIntoView({ block: "start" }));
  }

  if (questions.length === 0) {
    return (
      <section id="oefenen">
        <div className="mb-5 flex items-center gap-3">
          <div className="h-1 w-8 rounded-full bg-gres-yellow" />
          <h2 className="text-lg font-bold text-foreground">Oefenvragen</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {DIFFICULTY_LABELS.map(({ level, label, desc, color }) => (
            <div
              key={level}
              className="group relative overflow-hidden rounded-2xl border bg-card p-5 text-center"
            >
              <div className={`absolute top-0 left-0 h-1 w-full bg-gradient-to-r ${color}`} />
              <div className="mb-2 text-xl text-gres-yellow">
                {"★".repeat(level)}
                <span className="text-gres-blue/15">{"★".repeat(4 - level)}</span>
              </div>
              <p className="text-sm font-bold text-foreground">{label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
              <p className="mt-3 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                Binnenkort
              </p>
            </div>
          ))}
          {/* AI generator card */}
          <button
            onClick={showAi}
            className="group relative overflow-hidden rounded-2xl border-2 border-dashed border-gres-yellow/40 bg-gres-yellow/5 p-5 text-center transition-all hover:border-gres-yellow hover:bg-gres-yellow/15 hover:shadow-md"
          >
            <Buffy className="mx-auto mb-2 w-12" />
            <p className="text-sm font-bold text-gres-blue">Extra vraag</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Buffy bedenkt een vraag voor jou</p>
          </button>
        </div>
        {aiOpen && (
          <AIQuestionGenerator
            paragraphId={paragraphId}
            startOpen
            onIdle={() => setAiOpen(false)}
            onQuestionCompleted={() => setAiCount((c) => c + 1)}
          />
        )}
      </section>
    );
  }

  const questionsPerLevel = DIFFICULTY_LABELS.map(({ level, label }) => ({
    level,
    label,
    questions: questions.filter((q) => q.difficulty === level),
  }));

  const filteredQuestions = activeLevel
    ? questions.filter((q) => q.difficulty === activeLevel)
    : [];

  // Alleen vragen tellen die nu bestaan; de opslag kan oude id's bevatten
  const madeCount = questions.filter((q) => progress[q.id]).length;
  const paragraphDone = madeCount === questions.length;
  const levelDone = filteredQuestions.length > 0 && filteredQuestions.every((q) => progress[q.id]);
  const scoreText = (list: Question[]) => {
    const good = list.filter((q) => progress[q.id] === "correct").length;
    return good === list.length ? "Allemaal goed." : `${good} van de ${list.length} goed. Wat nog niet lukte kun je hierboven opnieuw proberen.`;
  };
  const goodCount = questions.filter((q) => progress[q.id] === "correct").length;
  const paragraphText = goodCount === questions.length
    ? "Je hebt alle vragen gemaakt, en ze zijn allemaal goed."
    : `Je hebt alle vragen gemaakt, ${goodCount} van de ${questions.length} zijn goed. Aan de vakjes bovenaan zie je welke je nog eens kunt doen.`;
  const nextLevel = questionsPerLevel.find((l) => activeLevel && l.level > activeLevel && l.questions.length > 0);

  return (
    <section id="oefenen">
      <div className="mb-5 flex items-center gap-3">
        <div className="h-1 w-8 rounded-full bg-gres-yellow" />
        <h2 className="text-lg font-bold text-foreground">Oefenvragen</h2>
      </div>

      {/* Niveaus en de extra vraag van Buffy */}
      <div ref={levelsRef} className="mb-4 grid scroll-mt-20 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        {questionsPerLevel.map(({ level, label, questions: levelQuestions }) => (
          <LevelButton
            key={level}
            level={level}
            label={label}
            made={levelQuestions.filter((q) => progress[q.id]).length}
            count={levelQuestions.length}
            isActive={activeLevel === level}
            onClick={() => showLevel(level)}
          />
        ))}
        <button
          onClick={showAi}
          aria-pressed={aiOpen}
          className={cn(
            "col-span-2 inline-flex min-h-11 items-center justify-center rounded-full border-2 border-dashed border-gres-yellow/60 px-4 text-sm font-medium transition-all hover:border-gres-yellow hover:bg-gres-yellow/15 hover:shadow-md",
            aiOpen ? "border-gres-yellow bg-gres-yellow/15 shadow-md" : "bg-gres-yellow/5"
          )}
        >
          <Buffy className="mr-2 w-7" />
          Extra vraag van Buffy
          {aiCount > 0 && (
            <span className="ml-2 rounded-full bg-gres-yellow/30 px-2 py-0.5 text-xs font-bold">
              {aiCount}
            </span>
          )}
        </button>
      </div>

      {/* Voortgang: één vakje per vraag */}
      <div className="mb-6">
        <ProgressCells questions={questions} progress={progress} justAnswered={justAnswered} />
        <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="mr-auto text-sm font-semibold text-muted-foreground whitespace-nowrap">
          {madeCount} van {questions.length} gemaakt
        </span>
        {madeCount > 0 && !confirmReset && (
          <button
            onClick={() => setConfirmReset(true)}
            className="min-h-11 rounded-lg px-2 text-sm font-medium text-muted-foreground whitespace-nowrap transition-colors hover:text-foreground"
          >
            ↺ Begin opnieuw
          </button>
        )}
        {confirmReset && (
          <span className="flex items-center gap-2 text-sm">
            Alles wissen?
            <Button onClick={handleResetProgress} className="bg-gres-red text-white">Ja, wis</Button>
            <Button onClick={() => setConfirmReset(false)} variant="outline">Nee</Button>
          </span>
        )}
        </div>
      </div>

      {/* Hint when nothing is open */}
      {!activeLevel && !aiOpen && (
        <p className="text-center text-sm text-muted-foreground py-4">
          Kies hierboven een niveau, dan staan hier de vragen
        </p>
      )}

      {/* Questions with fade-in animation */}
      {filteredQuestions.length > 0 && !aiOpen && (
        <div key={`${activeLevel}-${resetCount}`} className="space-y-4 animate-fade-in">
          {/* Uitleg van het gekozen niveau — ook zichtbaar op touch-apparaten */}
          {(() => {
            const active = DIFFICULTY_LABELS.find((d) => d.level === activeLevel);
            return active ? (
              <p className="rounded-xl bg-gres-blue/5 border border-gres-blue/10 px-4 py-2.5 text-sm text-foreground/70">
                <span aria-hidden="true" className="mr-1 text-xs text-gres-yellow">{"★".repeat(active.level)}</span>
                <span className="font-semibold text-gres-blue">{active.label}:</span>{" "}
                {active.desc}
              </p>
            ) : null;
          })()}
          {filteredQuestions.map((q, i) => (
            <QuestionCard key={q.id} question={q} index={i} previous={progress[q.id]} onAnswered={handleAnswered} />
          ))}
          {(() => {
            // Is alles al gemaakt, dan is er geen volgend niveau meer om naartoe te gaan
            const goTo = paragraphDone ? undefined : nextLevel;
            const goOn = (
              <Button
                variant={levelDone ? "default" : "outline"}
                className={cn(levelDone && "bg-gres-blue text-white hover:bg-gres-blue-light")}
                onClick={() => {
                  if (goTo) showLevel(goTo.level);
                  else showAi();
                  scrollToLevels();
                }}
              >
                {!goTo && <Buffy className="w-6" />}
                {goTo ? `Door naar ${goTo.label} →` : "Extra vraag van Buffy →"}
              </Button>
            );
            if (!levelDone) return goOn;
            const label = DIFFICULTY_LABELS.find((d) => d.level === activeLevel)?.label ?? "";
            const celebrate = (what: Finished["what"]) => (finished?.what === what ? finished.n : null);
            return paragraphDone ? (
              <ParagraphDone title="Deze paragraaf is af!" text={paragraphText} celebrate={celebrate("paragraaf")}>
                {goOn}
              </ParagraphDone>
            ) : (
              <LevelDone level={label} title={`${label} is klaar!`} text={scoreText(filteredQuestions)} celebrate={celebrate(activeLevel!)}>
                {goOn}
              </LevelDone>
            );
          })()}
        </div>
      )}

      {/* AI Question Generator — expanded below */}
      {aiOpen && (
        <AIQuestionGenerator
          paragraphId={paragraphId}
          startOpen
          onIdle={() => setAiOpen(false)}
          onQuestionCompleted={() => setAiCount((c) => c + 1)}
        />
      )}

    </section>
  );
}
