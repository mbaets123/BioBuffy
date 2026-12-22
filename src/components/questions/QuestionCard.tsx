"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { normalize, isCloseEnough, seededRandom, shuffle } from "@/lib/text-utils";
import { evaluateAnswer, MAX_ANSWER_LENGTH, type Evaluation, type Score } from "@/lib/evaluate";
import type { QuestionResult } from "@/lib/progress";
import type { Question } from "@/types";
import { Buffy } from "@/components/buffy/Buffy";
import { BuffyThinking } from "@/components/buffy/BuffyThinking";
import { Appear } from "@/lib/motion/Appear";
import { AnswerOptions, GUIDE_MS } from "./AnswerOptions";
import { FeedbackBox } from "./FeedbackBox";
import { SCORE_STYLE } from "./score-style";

const DIFFICULTY_LABELS: Record<number, string> = {
  1: "Basis",
  2: "Toepassen",
  3: "Uitdaging",
  4: "Expert",
};

const PREVIOUS_LABELS: Record<QuestionResult, { text: string; className: string }> = {
  correct: { text: "✓ Eerder goed", className: "bg-[#8AB9AE]/25 text-[#2f5a50] dark:text-[#a9d3c9]" },
  partial: { text: "Eerder deels goed", className: "bg-gres-yellow/20 text-amber-900 dark:text-amber-200" },
  wrong: { text: "Eerder fout", className: "bg-[#E94E5B]/12 text-gres-red" },
  open: { text: "Eerder gemaakt", className: "bg-muted" },
};

const SCORE_RESULT: Record<Score, QuestionResult> = { goed: "correct", deels: "partial", fout: "wrong" };

const SELF_RATING: { score: Score; label: string }[] = [
  { score: "goed", label: "✅ Goed" },
  { score: "deels", label: "🟡 Deels goed" },
  { score: "fout", label: "❌ Nog niet" },
];

/**
 * answering → invullen; checking → Buffy kijkt na; checked → oordeel van Buffy of van de
 * meerkeuze/invul-controle; comparing → open vraag die de leerling zelf vergelijkt.
 */
type Phase = "answering" | "checking" | "checked" | "comparing";

interface QuestionCardProps {
  question: Question;
  index: number;
  /** Laat zien dat de leerling deze vraag bij een eerder bezoek al maakte. */
  previous?: QuestionResult;
  onAnswered?: (questionId: string, result: QuestionResult) => void;
}

export function QuestionCard({ question, index, previous, onAnswered }: QuestionCardProps) {
  const isOpen = question.type === "open";
  const [answer, setAnswer] = useState("");
  const [phase, setPhase] = useState<Phase>("answering");
  const [attempt, setAttempt] = useState(0);
  const [score, setScore] = useState<Score | null>(null);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [showExample, setShowExample] = useState(false);

  // In de database staat het goede antwoord meestal op plek B. De volgorde hangt alleen af van
  // de vraag en de poging: server en browser tonen hetzelfde, en opnieuw proberen husselt opnieuw.
  const options = useMemo(
    () => shuffle(question.type === "multiple-choice" ? question.options ?? [] : [], seededRandom(`${question.id}:${attempt}`)),
    [question.id, question.type, question.options, attempt]
  );

  const questionId = useId();
  const resultRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Verlaat de leerling de vraag, dan hoeft Buffy niet verder te kijken
  useEffect(() => () => abortRef.current?.abort(), []);

  // De knop waar de focus op stond is weg zodra er een resultaat is: zet de focus daarop,
  // zodat toetsenbord en schermlezer verdergaan waar er iets te lezen valt.
  useEffect(() => {
    if (phase === "checked" || phase === "comparing") resultRef.current?.focus({ preventScroll: true });
  }, [phase]);

  function finish(result: Score) {
    setScore(result);
    onAnswered?.(question.id, SCORE_RESULT[result]);
  }

  function handleSubmit() {
    if (!answer.trim()) return;
    if (isOpen) {
      void checkWithBuffy();
      return;
    }
    const correct = question.type === "fill-in"
      ? isCloseEnough(answer, question.answer)
      : normalize(answer) === normalize(question.answer);
    finish(correct ? "goed" : "fout");
    setPhase("checked");
  }

  async function checkWithBuffy() {
    setCheckError(null);
    setPhase("checking");
    const controller = new AbortController();
    abortRef.current = controller;
    const result = await evaluateAnswer(
      {
        question: question.question,
        correctAnswer: question.answer,
        studentAnswer: answer,
        paragraphId: question.paragraphId,
      },
      controller.signal
    );
    if (controller.signal.aborted) return;

    if (!result.ok) {
      setCheckError(
        result.reason === "busy"
          ? "Het is even druk bij mij. Wacht een minuutje en probeer het nog eens, of vergelijk je antwoord zelf."
          : "Het nakijken lukte niet. Dat ligt niet aan jou. Probeer het nog eens, of vergelijk je antwoord zelf."
      );
      setPhase("answering");
      return;
    }
    setEvaluation(result.evaluation);
    finish(result.evaluation.score);
    setPhase("checked");
  }

  function handleCompare() {
    if (!answer.trim()) return;
    setCheckError(null);
    onAnswered?.(question.id, "open");
    setPhase("comparing");
  }

  /** Bij een open vraag blijft de tekst staan: verbeteren is leerzamer dan opnieuw beginnen. */
  function handleRetry(keepAnswer: boolean) {
    if (!keepAnswer) setAnswer("");
    setAttempt((n) => n + 1);
    setScore(null);
    setEvaluation(null);
    setShowExample(false);
    setPhase("answering");
    if (keepAnswer) requestAnimationFrame(() => answerRef.current?.focus());
  }

  const answering = phase === "answering" || phase === "checking";
  const style = score ? SCORE_STYLE[score] : null;
  const allGood = score === "goed";
  // Bij een foute meerkeuze wijst eerst de pijl het goede antwoord aan, daarna komt de uitleg
  const feedbackDelay = options.length > 0 && score === "fout" ? GUIDE_MS + 60 : 60;

  return (
    <div className={cn("rounded-2xl border bg-card p-4 transition-colors sm:p-5", !answering && style?.card)}>
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold">Vraag {index + 1}</span>
          {previous && answering && (
            <span className={cn("rounded-full px-2.5 py-0.5", PREVIOUS_LABELS[previous]?.className)}>
              {PREVIOUS_LABELS[previous]?.text}
            </span>
          )}
        </span>
        <span className="flex items-center gap-2">
          <span>
            <span aria-hidden="true" className="text-gres-yellow">{"★".repeat(question.difficulty)}</span>{" "}
            {DIFFICULTY_LABELS[question.difficulty]}
          </span>
          <span className="rounded-full bg-muted px-2.5 py-0.5">
            {question.type === "multiple-choice" && "Meerkeuze"}
            {question.type === "open" && "Open vraag"}
            {question.type === "fill-in" && "Invulvraag"}
          </span>
        </span>
      </div>

      {/* Question */}
      <p id={questionId} className="mb-4 text-base font-medium leading-relaxed">
        {question.question}
      </p>

      {options.length > 0 && (
        <AnswerOptions
          options={options}
          value={answer}
          onValueChange={setAnswer}
          correctAnswer={question.answer}
          checked={!answering}
          labelledBy={questionId}
          className="mb-3"
        />
      )}

      {/* Answer input */}
      {answering && (
        <div className="space-y-3">
          {question.type === "fill-in" && (
            <Input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Typ je antwoord..."
              aria-labelledby={questionId}
              autoComplete="off"
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            />
          )}

          {isOpen && (
            <Textarea
              ref={answerRef}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Schrijf je antwoord in je eigen woorden..."
              aria-labelledby={questionId}
              maxLength={MAX_ANSWER_LENGTH}
              readOnly={phase === "checking"}
              className="min-h-24"
            />
          )}

          {checkError && (
            <p role="alert" className="rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
              {checkError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={handleSubmit}
              disabled={!answer.trim() || phase === "checking"}
              className="bg-gres-blue text-white hover:bg-gres-blue-light"
            >
              {isOpen && <Buffy className="w-6" />}
              {!isOpen ? "Controleer" : checkError ? "Probeer opnieuw" : "Laat Buffy nakijken"}
            </Button>
            {isOpen && (
              <Button onClick={handleCompare} disabled={!answer.trim() || phase === "checking"} variant="outline">
                Zelf vergelijken
              </Button>
            )}
            <div role="status">
              {phase === "checking" && <BuffyThinking>Buffy leest je antwoord...</BuffyThinking>}
            </div>
          </div>
        </div>
      )}

      {/* Result */}
      {!answering && (
        <div ref={resultRef} tabIndex={-1} className="space-y-3 outline-none">
          {isOpen && (
            <div className="rounded-xl border border-gres-blue/10 bg-background p-4">
              <p className="mb-1 text-xs font-bold text-muted-foreground">Jouw antwoord</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{answer}</p>
            </div>
          )}

          {phase === "checked" && score && (
            <FeedbackBox score={score} delay={feedbackDelay}>
              {evaluation && (
                <div className="mt-1 space-y-2 text-sm leading-relaxed">
                  <p>{evaluation.feedback}</p>
                  {evaluation.tip && <p>💡 <strong>Tip:</strong> {evaluation.tip}</p>}
                </div>
              )}
              {question.type === "fill-in" && !allGood && (
                <p className="mt-1 text-sm">
                  Het goede antwoord is: <strong>{question.answer}</strong>
                </p>
              )}
            </FeedbackBox>
          )}

          {/* Na het nakijken staat het voorbeeldantwoord achter een knop: eerst zelf verbeteren */}
          {isOpen && phase === "checked" && (
            <button
              onClick={() => setShowExample(!showExample)}
              aria-expanded={showExample}
              className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-gres-yellow/40 bg-gres-yellow/10 px-4 text-left text-sm font-semibold text-gres-blue transition-colors hover:bg-gres-yellow/20"
            >
              <span aria-hidden="true" className={cn("text-xs transition-transform", showExample && "rotate-90")}>▶</span>
              {showExample ? "Verberg het voorbeeldantwoord" : "Bekijk het voorbeeldantwoord"}
            </button>
          )}

          {(!isOpen || showExample || phase === "comparing") && (
            <Appear delay={isOpen ? 0 : feedbackDelay + 60} className="space-y-3 rounded-xl border border-gres-yellow/20 bg-gres-yellow/10 p-4 text-sm leading-relaxed">
              {isOpen && (
                <div>
                  <p className="mb-1 text-xs font-bold text-gres-blue">Voorbeeldantwoord</p>
                  <p>{question.answer}</p>
                </div>
              )}
              {question.explanation && (
                <div>
                  <p className="mb-1 text-xs font-bold text-gres-blue">Uitleg</p>
                  <p>{question.explanation}</p>
                </div>
              )}
            </Appear>
          )}

          {phase === "comparing" && (
            <div role="group" aria-label="Hoe goed was jouw antwoord?">
              <p className="mb-2 text-sm font-semibold">
                Staan de belangrijkste punten ook in jouw antwoord?
              </p>
              <div className="flex flex-wrap gap-2">
                {SELF_RATING.map(({ score: value, label }) => (
                  <Button
                    key={value}
                    variant="outline"
                    aria-pressed={score === value}
                    onClick={() => finish(value)}
                    className={cn(score === value && "border-gres-blue ring-2 ring-gres-blue/40")}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <Button
            onClick={() => handleRetry(isOpen && !allGood)}
            variant={allGood || phase === "comparing" ? "outline" : "default"}
            className={allGood || phase === "comparing" ? "" : "bg-gres-blue text-white hover:bg-gres-blue-light"}
          >
            {allGood ? "Nog een keer" : isOpen ? "✏️ Verbeter mijn antwoord" : "Opnieuw proberen"}
          </Button>
        </div>
      )}
    </div>
  );
}
