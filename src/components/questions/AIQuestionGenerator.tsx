"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { normalize, isCloseEnough } from "@/lib/text-utils";
import { evaluateAnswer, MAX_ANSWER_LENGTH, type Evaluation } from "@/lib/evaluate";
import { Buffy, type BuffyMood } from "@/components/buffy/Buffy";
import { BuffyThinking } from "@/components/buffy/BuffyThinking";
import { Appear } from "@/lib/motion/Appear";
import { AnswerOptions, GUIDE_MS } from "./AnswerOptions";
import { FeedbackBox } from "./FeedbackBox";

interface AIQuestion {
  type: "multiple-choice" | "fill-in" | "open";
  question: string;
  options?: string[];
  answer: string;
  /** Invulvragen: andere woorden die ook goed zijn, bijvoorbeeld "biceps" naast "armbuigspier" */
  acceptedAnswers?: string[];
  explanation: string;
  feedbackCorrect?: string;
  feedbackWrong?: string;
}

type Phase = "idle" | "picking" | "loading" | "answering" | "feedback";
type QuestionType = "multiple-choice" | "open" | "fill-in" | "random";

const BUFFEL_INTROS = [
  "Yo, jij hebt er zin in! 🦬🔥",
  "Lekker bezig bro! 💯",
  "Nice, dooroefenen? Respect! 🔥",
  "Ayo, die motivatie is fire! 🦬",
  "Jij gaat het goed doen op de toets! 💪",
  "Lekker doorknallen, love it! 🧠",
  "Chill dat je dooroefent bro! 🦬✅",
  "Jij stopt niet hè? Top! 🔥",
];

const LEVEL_INFO = [
  { level: 1, label: "Basis", emoji: "★" },
  { level: 2, label: "Toepassen", emoji: "★★" },
  { level: 3, label: "Uitdaging", emoji: "★★★" },
  { level: 4, label: "Expert", emoji: "★★★★" },
];

const TYPE_OPTIONS: { type: QuestionType; label: string; emoji: string }[] = [
  { type: "multiple-choice", label: "Meerkeuze", emoji: "🔘" },
  { type: "open", label: "Open", emoji: "✍️" },
  { type: "fill-in", label: "Invul", emoji: "📝" },
  { type: "random", label: "Willekeurig", emoji: "🎲" },
];

function randomIntro(): string {
  return BUFFEL_INTROS[Math.floor(Math.random() * BUFFEL_INTROS.length)];
}

/** Buffy met een tekstballon. */
function BuffySays({ mood = "blij", children }: { mood?: BuffyMood; children: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <Buffy mood={mood} className="w-14" />
      <div className="mt-1 rounded-2xl rounded-tl-sm border border-gres-blue/10 bg-white px-4 py-2.5 text-sm shadow-sm dark:bg-gray-800">
        {children}
      </div>
    </div>
  );
}

interface AIQuestionGeneratorProps {
  paragraphId: string;
  /** If true, start in picking phase immediately */
  startOpen?: boolean;
  /** Called when generator returns to idle */
  onIdle?: () => void;
  /** Called each time a question is answered (for parent counter) */
  onQuestionCompleted?: () => void;
}

export function AIQuestionGenerator({ paragraphId, startOpen, onIdle, onQuestionCompleted }: AIQuestionGeneratorProps) {
  const [phase, setPhase] = useState<Phase>(startOpen ? "picking" : "idle");
  const [intro, setIntro] = useState(() => (startOpen ? randomIntro() : ""));
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [question, setQuestion] = useState<AIQuestion | null>(null);
  const [answer, setAnswer] = useState("");
  const [isCorrect, setIsCorrect] = useState(false);
  const [error, setError] = useState("");
  const [count, setCount] = useState(0);
  const [previousQuestions, setPreviousQuestions] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evalFailed, setEvalFailed] = useState(false);
  const [showExample, setShowExample] = useState(false);

  const [selectedType, setSelectedType] = useState<QuestionType>("multiple-choice");
  const abortRef = useRef<AbortController | null>(null);

  const evalRef = useRef<AbortController | null>(null);

  // Niets van de vorige vraag laten hangen, ook geen beoordeling die nog onderweg is
  const clearFeedback = useCallback(() => {
    evalRef.current?.abort();
    setEvaluation(null);
    setEvaluating(false);
    setEvalFailed(false);
    setShowExample(false);
    setIsCorrect(false);
  }, []);

  const startPicking = useCallback(() => {
    setIntro(randomIntro());
    setPhase("picking");
    setError("");
    clearFeedback();
  }, [clearFeedback]);

  // Verlaat de leerling de pagina, dan hoeft de AI geen vraag meer te maken
  useEffect(() => () => {
    abortRef.current?.abort();
    evalRef.current?.abort();
  }, []);

  // Elk scherm vervangt het vorige: houd de focus erbij, zodat toetsenbord en schermlezer
  // niet terugvallen naar het begin van de pagina
  const panelRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // De vraag blijft staan bij het nakijken: alleen de focus gaat naar het resultaat
    if (phase === "feedback") {
      resultRef.current?.focus({ preventScroll: true });
      return;
    }
    panelRef.current?.focus({ preventScroll: true });
    panelRef.current?.scrollIntoView({ block: "nearest" });
  }, [phase]);

  async function generateQuestion(questionType: QuestionType) {
    clearFeedback();
    setPhase("loading");
    setAnswer("");
    setQuestion(null);
    setError("");

    // Abort any in-progress request
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    const resolvedType = questionType === "random"
      ? (["multiple-choice", "open", "fill-in"] as const)[Math.floor(Math.random() * 3)]
      : questionType;

    try {
      const res = await fetch("/api/generate-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paragraphId, difficulty: selectedLevel, questionType: resolvedType, previousQuestions }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Er ging iets mis. Probeer het opnieuw.");
        setPhase("picking");
        return;
      }

      const data = await res.json();
      setQuestion(data.question);
      setPreviousQuestions((prev) => [...prev, data.question.question]);
      setPhase("answering");
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError("Verbindingsfout. Probeer het opnieuw.");
      setPhase("picking");
    }
  }

  function handleCancelLoading() {
    abortRef.current?.abort();
    setPhase("picking");
  }

  async function handleSubmit() {
    if (!answer.trim() || !question) return;
    onQuestionCompleted?.();
    if (question.type === "open") {
      setCount((c) => c + 1);
      setPhase("feedback");
      setEvaluating(true);
      setEvaluation(null);
      setEvalFailed(false);
      const controller = new AbortController();
      evalRef.current = controller;
      const result = await evaluateAnswer(
        {
          question: question.question,
          correctAnswer: question.answer,
          studentAnswer: answer,
          paragraphId,
        },
        controller.signal
      );
      if (controller.signal.aborted) return;
      if (result.ok) {
        setEvaluation(result.evaluation);
      } else {
        // Niet doen alsof het is nagekeken: zeg het, en laat het voorbeeldantwoord meteen zien
        setEvalFailed(true);
        setShowExample(true);
      }
      setEvaluating(false);
      return;
    }
    const correct = question.type === "fill-in"
      ? [question.answer, ...(question.acceptedAnswers ?? [])].some((right) => isCloseEnough(answer, right))
      : normalize(answer) === normalize(question.answer);
    setIsCorrect(correct);
    setCount((c) => c + 1);
    setPhase("feedback");
  }

  function handleReset() {
    abortRef.current?.abort();
    clearFeedback();
    setPhase("idle");
    setQuestion(null);
    setAnswer("");
    setError("");
  }

  // Track whether component has left idle at least once
  const hasStarted = useRef(false);

  // Notify parent when RETURNING to idle (not on initial mount)
  useEffect(() => {
    if (phase !== "idle") {
      hasStarted.current = true;
    } else if (hasStarted.current && onIdle) {
      onIdle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Phase: idle — if parent controls the trigger, render nothing
  if (phase === "idle") {
    if (onIdle) return null;

    return (
      <div className="mt-6 flex flex-col items-center gap-2">
        <button
          onClick={startPicking}
          className="group flex items-center gap-2 rounded-full border-2 border-dashed border-gres-yellow/40 bg-gres-yellow/10 px-5 py-3 text-sm font-semibold text-gres-blue transition-all hover:border-gres-yellow hover:bg-gres-yellow/20 hover:shadow-md"
        >
          <Buffy className="w-7" />
          Maak een nieuwe vraag
        </button>
        {count > 0 && (
          <span className="text-xs text-muted-foreground">
            {count} extra {count === 1 ? "vraag" : "vragen"} geoefend!
          </span>
        )}
      </div>
    );
  }

  // Phase: picking — choose difficulty + type in one screen
  if (phase === "picking") {
    return (
      <div ref={panelRef} tabIndex={-1} className="mt-6 scroll-mt-20 outline-none animate-fade-in">
        <div className="rounded-2xl border-2 border-gres-yellow/30 bg-gradient-to-br from-gres-yellow/10 to-gres-blue/5 p-5">
          {/* Buffy speech bubble */}
          <BuffySays>
            <p className="font-medium">{intro}</p>
            <p className="mt-1 text-muted-foreground">
              Kies een niveau en een soort vraag, dan bedenk ik er een.
            </p>
          </BuffySays>

          {error && (
            <p role="alert" className="mb-3 rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/60 px-3 py-2 text-center text-sm text-amber-900 dark:text-amber-200">
              {error}
            </p>
          )}

          {/* Difficulty level */}
          <div className="mb-4">
            <p className="mb-2 text-sm font-bold">
              Hoe moeilijk?
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LEVEL_INFO.map(({ level, label, emoji }) => (
                <button
                  key={level}
                  aria-pressed={selectedLevel === level}
                  onClick={() => setSelectedLevel(level)}
                  className={cn(
                    "group rounded-xl border p-3 text-center transition-all active:scale-95",
                    selectedLevel === level
                      ? "border-gres-blue bg-gres-blue/10 shadow-md ring-2 ring-gres-blue/20"
                      : "bg-card hover:border-gres-blue/30 hover:shadow-sm"
                  )}
                >
                  <span aria-hidden="true" className="block text-base text-gres-yellow">{emoji}</span>
                  <span className="mt-1 block text-sm font-semibold text-foreground">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Question type */}
          <div className="mb-4">
            <p className="mb-2 text-sm font-bold">
              Wat voor vraag?
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TYPE_OPTIONS.map(({ type, label, emoji }) => (
                <button
                  key={type}
                  aria-pressed={selectedType === type}
                  onClick={() => setSelectedType(type)}
                  className={cn(
                    "group rounded-xl border p-3 text-center transition-all active:scale-95",
                    selectedType === type
                      ? "border-gres-blue bg-gres-blue/10 shadow-md ring-2 ring-gres-blue/20"
                      : "bg-card hover:border-gres-blue/30 hover:shadow-sm"
                  )}
                >
                  <span aria-hidden="true" className="block text-lg">{emoji}</span>
                  <span className="mt-1 block text-sm font-semibold text-foreground">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Generate button */}
          <Button
            onClick={() => generateQuestion(selectedType)}
            className="w-full bg-gres-blue hover:bg-gres-blue-light text-white"
          >
            <Buffy className="w-6" /> Maak een vraag
          </Button>

          <button
            onClick={handleReset}
            className="mt-2 min-h-11 w-full text-center text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Annuleren
          </button>
        </div>
      </div>
    );
  }

  // Phase: loading
  if (phase === "loading") {
    return (
      <div ref={panelRef} tabIndex={-1} className="mt-6 scroll-mt-20 outline-none animate-fade-in">
        <div className="rounded-2xl border-2 border-gres-yellow/30 bg-gradient-to-br from-gres-yellow/10 to-gres-blue/5 p-6">
          <div className="flex items-center justify-between gap-3">
            <div role="status">
              <BuffyThinking buffyClassName="w-16">Buffy denkt na over een goede vraag...</BuffyThinking>
            </div>
            <button
              onClick={handleCancelLoading}
              className="min-h-11 shrink-0 px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              ✕ Annuleer
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Phase: answering en feedback. Eén scherm: de vraag en de opties blijven staan als je
  // antwoord nagekeken is, net als bij de gewone oefenvragen.
  if ((phase === "answering" || phase === "feedback") && question) {
    const answering = phase === "answering";
    const isOpen = question.type === "open";
    const isChoice = question.type === "multiple-choice" && !!question.options;
    const score = isOpen ? evaluation?.score : isCorrect ? "goed" : "fout";
    const feedbackDelay = isChoice && !isCorrect ? GUIDE_MS + 60 : 60;

    return (
      <div ref={panelRef} tabIndex={-1} className="mt-6 scroll-mt-20 outline-none animate-fade-in">
        <div className="rounded-2xl border-2 border-gres-yellow/30 bg-gradient-to-br from-gres-yellow/10 to-gres-blue/5 p-4 sm:p-5">
          <BuffySays>
            <p className="font-medium">Fire! Hier je vraag: 🔥</p>
          </BuffySays>

          {/* Question card */}
          <div className="rounded-2xl border bg-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-muted-foreground">
                Vraag van Buffy
              </span>
              <span className="rounded-full bg-gres-yellow/20 px-2.5 py-0.5 text-xs font-semibold text-gres-blue">
                {question.type === "multiple-choice" && "Meerkeuze"}
                {question.type === "fill-in" && "Invulvraag"}
                {isOpen && "Open vraag"}
              </span>
            </div>

            <p id="ai-vraag" className="mb-4 text-base font-medium leading-relaxed">
              {question.question}
            </p>

            {isChoice && (
              <AnswerOptions
                options={question.options!}
                value={answer}
                onValueChange={setAnswer}
                correctAnswer={question.answer}
                checked={!answering}
                labelledBy="ai-vraag"
                className="mb-3"
              />
            )}

            {answering ? (
              <div className="space-y-3">
                {question.type === "fill-in" && (
                  <Input
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Typ je antwoord..."
                    aria-labelledby="ai-vraag"
                    autoComplete="off"
                    onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                  />
                )}

                {isOpen && (
                  <Textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Schrijf je antwoord..."
                    aria-labelledby="ai-vraag"
                    maxLength={MAX_ANSWER_LENGTH}
                    className="min-h-24"
                  />
                )}

                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={handleSubmit}
                    disabled={!answer.trim()}
                    className="bg-gres-blue hover:bg-gres-blue-light text-white"
                  >
                    {isOpen && <Buffy className="w-6" />}
                    {isOpen ? "Laat Buffy nakijken" : "Controleer"}
                  </Button>
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    className="text-muted-foreground"
                  >
                    Annuleren
                  </Button>
                </div>
              </div>
            ) : (
              <div ref={resultRef} tabIndex={-1} className="space-y-3 outline-none">
                {!isChoice && (
                  <div className="rounded-xl border border-gres-blue/10 bg-background p-4">
                    <p className="mb-1 text-xs font-bold text-muted-foreground">Jouw antwoord</p>
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{answer}</p>
                  </div>
                )}

                {/* Voor een open vraag komt het oordeel later binnen: voorlezen zodra het er is */}
                <div role={isOpen ? "status" : undefined}>
                  {isOpen && evaluating && <BuffyThinking>Buffy leest je antwoord...</BuffyThinking>}
                  {isOpen && evalFailed && (
                    <p className="rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                      Ik kon je antwoord nu even niet nakijken. Vergelijk het zelf met het voorbeeld hieronder.
                    </p>
                  )}
                  {score && (
                    <FeedbackBox score={score} delay={feedbackDelay}>
                      <div className="mt-1 space-y-2 text-sm leading-relaxed">
                        {isOpen ? (
                          <>
                            <p>{evaluation?.feedback}</p>
                            {evaluation?.tip && <p>💡 <strong>Tip:</strong> {evaluation.tip}</p>}
                          </>
                        ) : (
                          <p>{isCorrect ? question.feedbackCorrect : question.feedbackWrong || "Geen stress, kijk even naar de uitleg 💪"}</p>
                        )}
                        {question.type === "fill-in" && !isCorrect && (
                          <p>Het goede antwoord is: <strong>{question.answer}</strong></p>
                        )}
                      </div>
                    </FeedbackBox>
                  )}
                </div>

                {/* Bij een open vraag staat het voorbeeldantwoord achter een knop: eerst zelf denken */}
                {isOpen && (
                  <button
                    onClick={() => setShowExample(!showExample)}
                    aria-expanded={showExample}
                    className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-gres-yellow/40 bg-gres-yellow/10 px-4 text-left text-sm font-semibold text-gres-blue transition-colors hover:bg-gres-yellow/20"
                  >
                    <span aria-hidden="true" className={cn("text-xs transition-transform", showExample && "rotate-90")}>▶</span>
                    Bekijk het voorbeeldantwoord en de uitleg
                  </button>
                )}

                {(!isOpen || showExample) && (
                  <Appear delay={isOpen ? 0 : feedbackDelay + 60} className="space-y-3 rounded-xl border border-gres-yellow/20 bg-gres-yellow/10 p-4 text-sm leading-relaxed">
                    {isOpen && (
                      <div>
                        <p className="mb-1 text-xs font-bold text-gres-blue">Voorbeeldantwoord</p>
                        <p>{question.answer}</p>
                      </div>
                    )}
                    <div>
                      <p className="mb-1 text-xs font-bold text-gres-blue">Uitleg</p>
                      <p>{question.explanation}</p>
                    </div>
                  </Appear>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    onClick={() => generateQuestion(selectedType)}
                    className="bg-gres-blue hover:bg-gres-blue-light text-white"
                  >
                    <Buffy className="w-6" /> Nog zo&apos;n vraag
                  </Button>
                  <Button onClick={startPicking} variant="outline">
                    Ander niveau
                  </Button>
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    className="text-muted-foreground"
                  >
                    Klaar
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Counter */}
          {!answering && count > 0 && (
            <p className="mt-3 text-center text-sm text-muted-foreground">
              {count} extra {count === 1 ? "vraag" : "vragen"} geoefend!
            </p>
          )}
        </div>
      </div>
    );
  }

  return null;
}
