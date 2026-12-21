"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { normalize, isCloseEnough } from "@/lib/text-utils";
import { evaluateAnswer, MAX_ANSWER_LENGTH, type Evaluation } from "@/lib/evaluate";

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
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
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
          <span className="text-lg transition-transform group-hover:scale-110">🦬</span>
          Maak een nieuwe vraag
        </button>
        {count > 0 && (
          <span className="text-xs text-muted-foreground">
            🦬 {count} extra {count === 1 ? "vraag" : "vragen"} geoefend!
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
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gres-blue text-lg shadow-md">
              🦬
            </span>
            <div className="rounded-2xl rounded-tl-sm bg-white dark:bg-gray-800 border border-gres-blue/10 px-4 py-2.5 shadow-sm">
              <p className="text-sm font-medium text-foreground">
                {intro}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Kies een niveau en een soort vraag, dan bedenk ik er een.
              </p>
            </div>
          </div>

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
            🦬 Maak een vraag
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
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gres-blue text-lg shadow-md animate-bounce">
                🦬
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">
                  Buffy denkt na over een goede vraag...
                </p>
                <div className="mt-1 flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-gres-yellow animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="h-2 w-2 rounded-full bg-gres-yellow animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="h-2 w-2 rounded-full bg-gres-yellow animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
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

  // Phase: answering — show the generated question
  if (phase === "answering" && question) {
    return (
      <div ref={panelRef} tabIndex={-1} className="mt-6 scroll-mt-20 outline-none animate-fade-in">
        <div className="rounded-2xl border-2 border-gres-yellow/30 bg-gradient-to-br from-gres-yellow/10 to-gres-blue/5 p-5">
          {/* Buffy intro */}
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gres-blue text-lg shadow-md">
              🦬
            </span>
            <div className="rounded-2xl rounded-tl-sm bg-white dark:bg-gray-800 border border-gres-blue/10 px-4 py-2.5 shadow-sm">
              <p className="text-sm font-medium text-foreground">
                Fire! Hier je vraag: 🔥
              </p>
            </div>
          </div>

          {/* Question card */}
          <div className="rounded-2xl border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-muted-foreground">
                Vraag van Buffy
              </span>
              <span className="rounded-full bg-gres-yellow/20 px-2.5 py-0.5 text-xs font-semibold text-gres-blue">
                {question.type === "multiple-choice" && "Meerkeuze"}
                {question.type === "fill-in" && "Invulvraag"}
                {question.type === "open" && "Open vraag"}
              </span>
            </div>

            <p id="ai-vraag" className="mb-4 text-base font-medium leading-relaxed">
              {question.question}
            </p>

            <div className="space-y-3">
              {question.type === "multiple-choice" && question.options && (
                <RadioGroup aria-labelledby="ai-vraag" value={answer} onValueChange={setAnswer}>
                  {question.options.map((option, i) => (
                    <label
                      key={i}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-base transition-all hover:bg-gres-blue/5",
                        answer === option && "border-gres-blue bg-gres-blue/5"
                      )}
                    >
                      <RadioGroupItem value={option} />
                      {option}
                    </label>
                  ))}
                </RadioGroup>
              )}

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

              {question.type === "open" && (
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
                  {question.type === "open" ? "🦬 Laat Buffy nakijken" : "Controleer"}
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
          </div>
        </div>
      </div>
    );
  }

  // Phase: feedback — show result with personalized feedback
  if (phase === "feedback" && question) {
    return (
      <div ref={panelRef} tabIndex={-1} className="mt-6 scroll-mt-20 outline-none animate-fade-in">
        <div className="rounded-2xl border-2 border-gres-yellow/30 bg-gradient-to-br from-gres-yellow/10 to-gres-blue/5 p-5">
          {/* Buffy feedback */}
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gres-blue text-lg shadow-md">
              🦬
            </span>
            <div
              className={cn(
                "rounded-2xl rounded-tl-sm border px-4 py-2.5 shadow-sm",
                question.type === "open" && !evaluation ? "bg-gres-blue/5 border-gres-blue/15" : "",
                question.type === "open" && evaluation?.score === "deels" ? "bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200" : "",
              )}
              style={
                question.type === "open"
                  ? evaluation?.score === "goed"
                    ? { backgroundColor: "rgba(138,185,174,0.15)", borderColor: "#8AB9AE" }
                    : evaluation?.score === "fout"
                    ? { backgroundColor: "rgba(233,78,91,0.08)", borderColor: "#E94E5B" }
                    : undefined
                  : isCorrect
                  ? { backgroundColor: "rgba(138,185,174,0.15)", borderColor: "#8AB9AE" }
                  : { backgroundColor: "rgba(233,78,91,0.08)", borderColor: "#E94E5B" }
              }
            >
              {question.type === "open" ? (
                <div role="status" className="text-sm font-medium text-foreground">
                  <p>
                    {evaluating
                      ? "Even kijken naar je antwoord... 🧠"
                      : evaluation
                        ? evaluation.feedback
                        : evalFailed
                          ? "Ik kon je antwoord nu even niet nakijken. Vergelijk het zelf met het voorbeeld hieronder 📝"
                          : "Goed bezig! Vergelijk je antwoord met het voorbeeld 📝"}
                  </p>
                  {evaluation?.tip && (
                    <p className="mt-1 font-normal text-foreground/70">💡 {evaluation.tip}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm font-medium text-foreground">
                  {isCorrect
                    ? (question.feedbackCorrect || "Goed zo bro! 🔥✅")
                    : (question.feedbackWrong || "Bijna! Maar geen stress 💪")}
                </p>
              )}
            </div>
          </div>

          {/* Result */}
          <div className="rounded-2xl border bg-card p-5 space-y-3">
            <p className="text-base font-medium leading-relaxed text-muted-foreground">
              {question.question}
            </p>

            {/* Open question: AI evaluation */}
            {question.type === "open" ? (
              <div className="space-y-3">
                {/* Jouw antwoord */}
                <div className="rounded-lg bg-white dark:bg-gray-800 border border-gres-blue/10 p-3">
                  <p className="mb-1 text-xs font-bold text-muted-foreground">
                    Jouw antwoord
                  </p>
                  <p className="text-sm text-foreground/80">{answer}</p>
                </div>

                {/* Voorbeeldantwoord + uitleg — inklapbaar */}
                <button
                  onClick={() => setShowExample(!showExample)}
                  aria-expanded={showExample}
                  className="flex w-full items-center min-h-11 gap-2 rounded-lg border border-gres-yellow/30 bg-gres-yellow/5 px-3 py-2.5 text-left text-sm font-medium text-gres-blue transition-colors hover:bg-gres-yellow/10"
                >
                  <span className={cn("transition-transform text-xs", showExample && "rotate-90")}>▶</span>
                  Bekijk het voorbeeldantwoord en de uitleg
                </button>
                {showExample && (
                  <div className="rounded-xl bg-gres-yellow/10 border border-gres-yellow/20 p-4 space-y-2 animate-fade-in">
                    <p className="text-sm text-foreground/80">
                      <span className="font-semibold text-gres-blue">Voorbeeldantwoord: </span>
                      {question.answer}
                    </p>
                    <p className="text-sm leading-relaxed text-foreground/70">
                      <span className="font-semibold text-gres-blue">Uitleg: </span>
                      {question.explanation}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* MC / fill-in: compact score */
              <div className="space-y-3">
                <div
                  className="rounded-xl px-4 py-3 border"
                  style={
                    isCorrect
                      ? { backgroundColor: "rgba(138,185,174,0.15)", borderColor: "#8AB9AE" }
                      : { backgroundColor: "rgba(233,78,91,0.08)", borderColor: "#E94E5B" }
                  }
                >
                  <p className="text-sm">
                    <span className="font-bold">{isCorrect ? "✅ Goed zo!" : "❌ Helaas, niet juist."}</span>
                    {!isCorrect && (
                      <span className="text-foreground/60"> — Het goede antwoord is: <span className="font-semibold text-foreground/80">{question.answer}</span></span>
                    )}
                  </p>
                </div>

                {/* Uitleg — altijd zichtbaar bij MC/fill-in */}
                <div className="rounded-xl bg-gres-yellow/10 border border-gres-yellow/20 p-4">
                  <p className="text-sm leading-relaxed text-foreground/80">
                    <span className="font-semibold text-gres-blue">Uitleg: </span>
                    {question.explanation}
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                onClick={() => generateQuestion(selectedType)}
                className="bg-gres-blue hover:bg-gres-blue-light text-white"
              >
                🦬 Nog zo&apos;n vraag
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

          {/* Counter */}
          {count > 0 && (
            <p className="mt-3 text-center text-sm text-muted-foreground">
              🦬 {count} extra {count === 1 ? "vraag" : "vragen"} geoefend!
            </p>
          )}
        </div>
      </div>
    );
  }

  return null;
}
