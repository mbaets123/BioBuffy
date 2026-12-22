"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { normalize, isCloseEnough, shuffle } from "@/lib/text-utils";
import { evaluateAnswer, MAX_ANSWER_LENGTH } from "@/lib/evaluate";
import { toetsKey } from "@/lib/progress";
import { useStoredState } from "@/lib/use-stored-state";
import type { Question } from "@/types";
import { Buffy } from "@/components/buffy/Buffy";
import { BuffyThinking } from "@/components/buffy/BuffyThinking";
import { EASE, FADE } from "@/lib/motion/motion";
import { useMotion } from "@/lib/motion/use-motion";
import { QuestionSlide, type Step } from "./QuestionSlide";
import { ResultMark, type Mark } from "./ResultMark";

/* ─── types ─────────────────────────────────────────────────── */

type Phase = "intro" | "questions" | "ai-assess" | "results";

interface ToetsQuestion extends Question {
  shuffledOptions: string[] | undefined;
}

interface ToetsAnswer {
  questionId: string;
  studentAnswer: string;
  /** 0 = fout, 0.5 = deels goed, 1 = goed, null = open/wacht op AI */
  score: number | null;
  skipped: boolean;
  /** Open vraag die Buffy niet kon nakijken (storing): telt niet mee voor het cijfer */
  unassessed?: boolean;
  aiFeedback?: string;
  aiTip?: string;
}

export interface SavedTestState {
  testQuestions: ToetsQuestion[];
  currentIdx: number;
  answers: ToetsAnswer[];
  timeLeft: number;
  timeLimitSec: number;
}

interface ToetsModeProps {
  questions: Question[];
  paragraphTitle: string;
  paragraphs?: { id: string; title: string }[];
  onClose: () => void;
}

/* ─── constants ─────────────────────────────────────────────── */

const C           = "#E94E5B";
/** Rood voor tekst en voor vlakken met witte tekst: C zelf is daar te licht voor. */
const C_TEXT      = "var(--gres-red-text)";
const C_FILL      = "var(--gres-red)";
const BATCH_SIZE  = 3; // parallel AI calls per batch (rate-limit safe)

const CARD_CLASS = "scroll-mt-20 rounded-2xl border-2 p-4 outline-none animate-fade-in sm:p-6";
const CARD_STYLE = { borderColor: `${C}50`, background: `linear-gradient(135deg, ${C}06 0%, ${C}02 100%)` };

const TIME_OPTIONS = [
  { label: "5 min",  seconds: 300  },
  { label: "10 min", seconds: 600  },
  { label: "15 min", seconds: 900  },
  { label: "20 min", seconds: 1200 },
  { label: "25 min", seconds: 1500 },
];

const DIFF_LABELS: Record<number, { label: string; color: string }> = {
  1: { label: "Basis",     color: "text-green-700 dark:text-green-400"   },
  2: { label: "Toepassen", color: "text-gres-red"                        },
  3: { label: "Uitdaging", color: "text-orange-700 dark:text-orange-400" },
  4: { label: "Expert",    color: "text-purple-600 dark:text-purple-400" },
};

/* ─── helpers ───────────────────────────────────────────────── */

/** ~6 vragen per 5 minuten, gecapt op beschikbare pool */
function calcQuestionCount(timeLimitSec: number, poolSize: number): number {
  const target = Math.round(timeLimitSec / 300 * 6);
  return Math.min(target, poolSize);
}

function calcCijfer(points: number, total: number): number {
  if (total === 0) return 1;
  return Math.round(((points / total) * 9 + 1) * 10) / 10;
}

// 10.0 → "10", 7.5 → "7,5"
function formatCijfer(c: number): string {
  return (c % 1 === 0 ? c.toFixed(0) : c.toFixed(1)).replace(".", ",");
}

/** 1.5 → "1,5" */
function formatPoints(points: number): string {
  return String(points).replace(".", ",");
}

function cijferColor(c: number): string {
  if (c >= 7)   return "text-green-700 dark:text-green-400";
  if (c >= 5.5) return "text-amber-700 dark:text-amber-400";
  return "text-gres-blue"; // geen rood: onvoldoende staat er al, en wat nu helpt is oefenen
}

function formatTime(s: number): string {
  const m   = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

/** Eén uitslag per vraag, voor de rij vakjes boven het cijfer. */
function markOf(a: ToetsAnswer | undefined): Mark {
  if (!a) return "todo";
  if (a.unassessed) return "unchecked";
  if (a.score === 1) return "correct";
  if (a.score === 0.5) return "partial";
  return a.skipped ? "skipped" : "wrong";
}

const MARK_WORDS: Record<Mark, string> = {
  correct: "goed", partial: "deels goed", wrong: "fout", skipped: "overgeslagen",
  unchecked: "niet nagekeken", todo: "niet gemaakt", open: "zelf vergeleken",
};

/* ─── onderdelen ────────────────────────────────────────────── */

/** Bolletje per vraag. De ring schuift mee naar de vraag waar je nu bent. */
function QuestionDots({ questions, answers, currentIdx, step }: {
  questions: ToetsQuestion[]; answers: ToetsAnswer[]; currentIdx: number; step: Step | null;
}) {
  const ringRef = useRef<HTMLSpanElement>(null);
  useMotion(step?.n ?? null, (m) => {
    const dot = ringRef.current?.parentElement;
    const from = (step?.direction === 1 ? dot?.previousElementSibling : dot?.nextElementSibling) as HTMLElement | null | undefined;
    if (!dot || !from) return;
    void m.animate(ringRef.current, [
      { transform: `translate(${from.offsetLeft - dot.offsetLeft}px, ${from.offsetTop - dot.offsetTop}px)` },
      { transform: "none" },
    ], { duration: 260, easing: EASE.inOut });
  });

  return (
    <div aria-hidden="true" className="relative mb-4 flex flex-wrap gap-2 px-1">
      {questions.map((q, i) => {
        const a = answers.find(ans => ans.questionId === q.id);
        const isCurrent = i === currentIdx;
        return (
          <div key={q.id} className="relative h-2 w-2 shrink-0 rounded-full"
            style={{ background: isCurrent ? C : a?.skipped ? "#9ca3af" : a ? `${C}80` : "#9ca3af55" }}>
            {isCurrent && (
              <span ref={ringRef} className="absolute -inset-1 rounded-full border-2" style={{ borderColor: C }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** "Laatste minuut": schuift één keer in beeld en staat daarna stil. */
function TimeMessage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useMotion("start", (m) => void m.animate(ref.current, [
    { opacity: 0, transform: "translateX(-8px)" },
    { opacity: 1, transform: "none" },
  ], { duration: 300 }));
  return <span ref={ref} className="block">{children}</span>;
}

/** De uitslag: eerst je antwoorden, vraag voor vraag, en die worden samen je cijfer. */
function GradeReveal({ marks, children, grade }: { marks: Mark[]; grade: React.ReactNode; children: React.ReactNode }) {
  const cellsRef = useRef<HTMLDivElement>(null);
  const gradeRef = useRef<HTMLDivElement>(null);
  const restRef = useRef<HTMLDivElement>(null);

  useMotion("uitslag", (m) => {
    const cells = [...(cellsRef.current?.children ?? [])];
    // Bij dertig vragen gaat elk vakje sneller: het geheel duurt nooit langer dan een seconde
    const pace = Math.min(55, 700 / Math.max(cells.length, 1));
    const end = cells.length * pace + 160;
    cells.forEach((cell, i) => void m.animate(cell, [
      { opacity: 0, transform: "translateY(10px) scale(.5)" },
      { opacity: 1, transform: "none" },
    ], { duration: 240, delay: i * pace }));
    void m.animate(gradeRef.current, [
      { opacity: 0, transform: "scale(.82)" },
      { opacity: 1, transform: "none" },
    ], { duration: 320, delay: end });
    void m.animate(restRef.current, FADE, { duration: 240, delay: end + 200 });
  });

  const words = (Object.keys(MARK_WORDS) as Mark[])
    .map(mark => ({ word: MARK_WORDS[mark], n: marks.filter(x => x === mark).length }))
    .filter(({ n }) => n > 0)
    .map(({ word, n }) => `${n} ${word}`)
    .join(", ");

  return (
    <div className="mb-6 text-center">
      <p className="mb-2 text-sm font-bold text-muted-foreground">Jouw cijfer</p>
      <div ref={cellsRef} role="img" aria-label={`Je antwoorden: ${words}`} className="mx-auto mb-3 flex max-w-md flex-wrap justify-center gap-1.5">
        {marks.map((mark, i) => <ResultMark key={i} mark={mark} className="h-6 w-6" />)}
      </div>
      <div ref={gradeRef}>{grade}</div>
      <div ref={restRef}>{children}</div>
    </div>
  );
}

/* ─── component ─────────────────────────────────────────────── */

export function ToetsMode({ questions, paragraphTitle, paragraphs, onClose }: ToetsModeProps) {

  /* paragraph info */
  const allParagraphIds = [...new Set(questions.map(q => q.paragraphId))];
  const showParagraphFilter = allParagraphIds.length > 1;
  const paragraphsInfo = paragraphs
    ? paragraphs.filter(p => allParagraphIds.includes(p.id))
    : allParagraphIds.map(id => ({ id, title: id }));

  const saveKey = toetsKey(paragraphTitle);

  /* ── setup state ── */
  const [phase, setPhase]               = useState<Phase>("intro");
  const [timeLimitSec, setTimeLimitSec] = useState(900);
  const [selectedDiff, setSelectedDiff] = useState<number | "all">("all");
  const [selectedParagraphs, setSelectedParagraphs] = useState<Set<string>>(
    () => new Set(allParagraphIds)
  );
  // Lopende toets in localStorage, zodat een refresh of dichtgeklapte laptop niets kost
  const [savedState, setSavedState] = useStoredState<SavedTestState | null>(saveKey, null);

  /* ── test state ── */
  const [testQuestions, setTestQuestions] = useState<ToetsQuestion[]>([]);
  const [currentIdx, setCurrentIdx]       = useState(0);
  const [answers, setAnswers]             = useState<ToetsAnswer[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [timeLeft, setTimeLeft]           = useState(0);
  const [timeTaken, setTimeTaken]         = useState(0);
  const timerRef      = useRef<ReturnType<typeof setInterval> | null>(null);
  const assessRunning = useRef(false);
  const timeLeftRef   = useRef(0); // always-current time for saving
  const deadlineRef   = useRef(0); // tijdstip waarop de toets afloopt
  const timeUpRef     = useRef<() => void>(() => {});
  const aiDownRef     = useRef(false); // nakijken mislukte al eens tijdens deze ronde

  /* ── ai-assess state ── */
  const [assessProgress, setAssessProgress] = useState(0);
  const [assessTotal,    setAssessTotal]    = useState(0);

  /* ── results/confirm state ── */
  const [showReview,   setShowReview]   = useState(false);
  const [stoppedEarly, setStoppedEarly] = useState(false);
  // stop confirmation
  const [stopConfirm, setStopConfirm] = useState(false);

  /* ── volgende of vorige vraag laten schuiven ── */
  const [step, setStep] = useState<Step | null>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  function goTo(idx: number, direction: Step["direction"]) {
    const leaving = (questionRef.current?.cloneNode(true) ?? null) as HTMLElement | null;
    setStep(prev => ({ n: (prev?.n ?? 0) + 1, direction, leaving }));
    setCurrentIdx(idx);
  }

  /* ── timer ── */
  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  // Rekent met een eindtijd in plaats van tikken te tellen: een tabblad op de
  // achtergrond vertraagt setInterval, en dan zou de leerling extra tijd krijgen.
  const startTimer = useCallback((seconds: number) => {
    stopTimer();
    deadlineRef.current = Date.now() + seconds * 1000;
    timeLeftRef.current = seconds;
    setTimeLeft(seconds);
    timerRef.current = setInterval(() => {
      const next = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      timeLeftRef.current = next;
      setTimeLeft(next);
      if (next === 0) {
        stopTimer();
        timeUpRef.current();
      }
    }, 500);
  }, [stopTimer]);

  useEffect(() => () => stopTimer(), [stopTimer]);

  /* ── pool ── */
  function getPool(): Question[] {
    return questions.filter(q => {
      const diffOk = selectedDiff === "all" || q.difficulty === selectedDiff;
      const paraOk = selectedParagraphs.size === 0 || selectedParagraphs.has(q.paragraphId);
      return diffOk && paraOk;
    });
  }

  function saveProgress(updatedAnswers: ToetsAnswer[], nextIdx: number) {
    setSavedState({
      testQuestions,
      currentIdx: nextIdx,
      answers:    updatedAnswers,
      timeLeft:   timeLeftRef.current,
      timeLimitSec,
    });
  }

  /* ── tijd is op: resterende vragen tellen als overgeslagen ── */
  function handleTimeUp() {
    setTimeTaken(timeLimitSec);
    const filled = [...answers];
    for (let i = filled.length; i < testQuestions.length; i++) {
      const sa = i === currentIdx ? currentAnswer : "";
      filled.push({
        questionId:    testQuestions[i].id,
        studentAnswer: sa,
        // Een open antwoord dat al getypt was, kijkt Buffy alsnog na
        score:         testQuestions[i].type === "open" && sa.trim() ? null : 0,
        skipped:       true,
      });
    }
    setAnswers(filled);
    moveToNextPhase(filled);
  }

  /* ── start test ── */
  function startTest() {
    const pool = getPool();
    if (pool.length === 0) return;
    const count = calcQuestionCount(timeLimitSec, pool.length);
    const shuffled: ToetsQuestion[] = shuffle(pool).slice(0, count).map(q => ({
      ...q,
      shuffledOptions: q.options ? shuffle(q.options) : undefined,
    }));
    setTestQuestions(shuffled);
    setStep(null);
    setAnswers([]);
    setCurrentIdx(0);
    setCurrentAnswer("");
    setStoppedEarly(false);
    setStopConfirm(false);
    setSavedState(null);
    assessRunning.current = false;
    startTimer(timeLimitSec);
    setPhase("questions");
  }

  /* resume saved test */
  function handleResume(state: SavedTestState) {
    setTestQuestions(state.testQuestions);
    setStep(null);
    setAnswers(state.answers);
    setCurrentIdx(state.currentIdx);
    setCurrentAnswer("");
    setStoppedEarly(false);
    setStopConfirm(false);
    // Zonder dit rekent "tijd bezig" met de limiet die toevallig in het startscherm stond
    setTimeLimitSec(state.timeLimitSec);
    assessRunning.current = false;
    startTimer(state.timeLeft);
    setPhase("questions");
  }

  /* stop with confirmation — called after user confirms */
  function doStopTest() {
    stopTimer();
    setTimeTaken(timeLimitSec - timeLeftRef.current);
    setStoppedEarly(true);
    setStopConfirm(false);
    moveToNextPhase(answers);
  }

  /* ── submit answer ── */
  function submitAnswer() {
    const q = testQuestions[currentIdx];
    if (!q) return;

    let score: number | null;
    if      (q.type === "multiple-choice") score = normalize(currentAnswer) === normalize(q.answer) ? 1 : 0;
    else if (q.type === "fill-in")         score = isCloseEnough(currentAnswer, q.answer) ? 1 : 0;
    else                                   score = currentAnswer.trim() ? null : 0;

    const updated = [...answers, { questionId: q.id, studentAnswer: currentAnswer, score, skipped: false }];
    setAnswers(updated);
    setCurrentAnswer("");
    setStopConfirm(false);

    if (currentIdx + 1 < testQuestions.length) {
      saveProgress(updated, currentIdx + 1);
      goTo(currentIdx + 1, 1);
    } else {
      stopTimer();
      setTimeTaken(timeLimitSec - timeLeftRef.current);
      moveToNextPhase(updated);
    }
  }

  /* ── skip ── */
  function handleSkip() {
    const q = testQuestions[currentIdx];
    if (!q) return;
    // open question with typed text → still evaluate with AI (score=null, skipped=true for display)
    const hasText = q.type === "open" && currentAnswer.trim();
    const updated = [...answers, {
      questionId:    q.id,
      studentAnswer: currentAnswer,
      score:         hasText ? null : (0 as number | null),
      skipped:       true,
    }];
    setAnswers(updated);
    setCurrentAnswer("");
    setStopConfirm(false);

    if (currentIdx + 1 < testQuestions.length) {
      saveProgress(updated, currentIdx + 1);
      goTo(currentIdx + 1, 1);
    } else {
      stopTimer();
      setTimeTaken(timeLimitSec - timeLeftRef.current);
      moveToNextPhase(updated);
    }
  }

  /* go back to previous question */
  function handleGoBack() {
    if (currentIdx === 0) return;
    setStopConfirm(false);
    const prevIdx = currentIdx - 1;
    const prevQ   = testQuestions[prevIdx];
    const prevAns = answers.find(a => a.questionId === prevQ.id);
    const remaining = answers.filter(a => a.questionId !== prevQ.id);
    setAnswers(remaining);
    setCurrentAnswer(prevAns?.studentAnswer ?? "");
    goTo(prevIdx, -1);
    saveProgress(remaining, prevIdx);
  }

  /* ── phase transition ── */
  function moveToNextPhase(finalAnswers: ToetsAnswer[]) {
    setSavedState(null);
    // Alle antwoorden zonder score (ook overgeslagen-met-tekst) gaan naar Buffy
    const hasOpen = finalAnswers.some(a => a.score === null);
    if (hasOpen) {
      setPhase("ai-assess");
      runAiAssessment(finalAnswers);
    } else {
      setPhase("results");
    }
  }

  /* Eén open vraag nakijken. Geeft score null als het na meerdere pogingen niet lukt. */
  async function evaluateOne(
    entry: ToetsAnswer,
    q: ToetsQuestion,
  ): Promise<{ score: number | null; feedback?: string; tip?: string }> {
    // Een volle limiet (429) lost zichzelf binnen een minuut op: daar loont wachten.
    // Bij een storing proberen we het nog één keer; ligt de AI er echt uit, dan laten
    // we de leerling niet per vraag opnieuw wachten.
    let attemptsLeft = aiDownRef.current ? 1 : 2;
    let waitedForLimit = 0;
    while (attemptsLeft > 0) {
      attemptsLeft--;
      const result = await evaluateAnswer({
        question:      q.question,
        correctAnswer: q.answer,
        studentAnswer: entry.studentAnswer,
        paragraphId:   q.paragraphId,
      });
      if (result.ok) {
        const ev = result.evaluation;
        return {
          score:    ev.score === "goed" ? 1 : ev.score === "deels" ? 0.5 : 0,
          feedback: ev.feedback,
          tip:      ev.tip || undefined,
        };
      }
      const limited = result.reason === "busy";
      if (limited && waitedForLimit < 4) {
        waitedForLimit++;
        attemptsLeft++; // wachten op de limiet kost geen poging
        await new Promise(r => setTimeout(r, 4000 * waitedForLimit));
      } else if (attemptsLeft > 0) {
        await new Promise(r => setTimeout(r, 1500));
      }
    }
    aiDownRef.current = true;
    return { score: null };
  }

  /* parallel batched AI evaluation */
  async function runAiAssessment(finalAnswers: ToetsAnswer[]) {
    if (assessRunning.current) return;
    assessRunning.current = true;
    aiDownRef.current = false;

    const toAssess = finalAnswers.filter(a => a.score === null);
    setAssessTotal(toAssess.length);
    setAssessProgress(0);

    let current = [...finalAnswers];

    for (let i = 0; i < toAssess.length; i += BATCH_SIZE) {
      const batch = toAssess.slice(i, i + BATCH_SIZE);

      const results = await Promise.all(
        batch.map(async entry => {
          const q = testQuestions.find(tq => tq.id === entry.questionId);
          if (!q) return { id: entry.questionId, score: null, feedback: undefined, tip: undefined };
          const r = await evaluateOne(entry, q);
          return { id: entry.questionId, ...r };
        })
      );

      for (const r of results) {
        current = current.map(a =>
          a.questionId === r.id
            ? { ...a, score: r.score, unassessed: r.score === null, aiFeedback: r.feedback, aiTip: r.tip }
            : a
        );
      }

      setAssessProgress(p => p + batch.length);
      setAnswers([...current]);

      // Small pause between batches to respect rate limits
      if (i + BATCH_SIZE < toAssess.length) {
        await new Promise(r => setTimeout(r, 600));
      }
    }

    assessRunning.current = false;
    setPhase("results");
  }

  /* ── paragraph toggle ── */
  function toggleParagraph(id: string) {
    setSelectedParagraphs(prev => {
      const next = new Set(prev);
      if (next.has(id) && next.size > 1) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // De timer loopt in een interval en moet de meest recente antwoorden zien
  useEffect(() => {
    timeUpRef.current = handleTimeUp;
  });

  /* Nieuwe vraag of nieuw scherm: begin bovenaan. Zonder dit sta je na een lange vraag halverwege
     de volgende. Het invoerveld krijgt alleen op een computer meteen de focus: op een telefoon
     springt het toetsenbord anders over de vraag heen. */
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    card.scrollIntoView({ block: "start" });
    const field = card.querySelector<HTMLElement>("textarea, input[type=text], [data-slot=input]");
    if (phase === "questions" && field && window.matchMedia("(hover: hover)").matches) {
      field.focus({ preventScroll: true });
    } else {
      card.focus({ preventScroll: true });
    }
  }, [phase, currentIdx]);

  /* ── results helpers ── */
  const totalPoints       = answers.reduce((s, a) => s + (a.score ?? 0), 0);
  const fullyCorrectCount = answers.filter(a => a.score === 1).length;
  const partialCount      = answers.filter(a => a.score === 0.5).length;
  const skippedCount      = answers.filter(a => a.skipped).length;
  const unassessedCount   = answers.filter(a => a.unassessed).length;
  const gradeDenominator  = (stoppedEarly ? answers.length : testQuestions.length) - unassessedCount;
  const hasGrade          = gradeDenominator > 0;
  const cijfer            = calcCijfer(totalPoints, gradeDenominator);

  const diffBreakdown = [1, 2, 3, 4].map(d => {
    const counts = (q: ToetsQuestion) => {
      const a = answers.find(ans => ans.questionId === q.id);
      if (a?.unassessed) return false;
      return stoppedEarly ? !!a : true;
    };
    const qs  = testQuestions.filter(q => q.difficulty === d && counts(q));
    const pts = qs.reduce((s, q) => s + (answers.find(a => a.questionId === q.id)?.score ?? 0), 0);
    return { diff: d, total: qs.length, pts };
  }).filter(d => d.total > 0);

  const reviewAnswers = testQuestions
    .map(q => ({ q, a: answers.find(a => a.questionId === q.id) }))
    .filter(({ a }) => a && (a.score ?? 0) < 1);

  /* ── keyboard ── */
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey && currentAnswer.trim()) {
      e.preventDefault();
      submitAnswer();
    }
  }

  /* ════════════════════════════════════════
     RENDER
  ════════════════════════════════════════ */

  /* ── INTRO ── */
  if (phase === "intro") {
    const pool = getPool();
    const questionCount = calcQuestionCount(timeLimitSec, pool.length);

    return (
      <div>
        <div ref={cardRef} tabIndex={-1} className={CARD_CLASS} style={CARD_STYLE}>

          {/* Header */}
          <div className="mb-5 flex items-center gap-3">
            <Buffy mood="blij" className="w-14" />
            <div>
              <h2 className="text-lg font-bold text-foreground">Oefentoets</h2>
              <p className="text-sm text-muted-foreground">{paragraphTitle}</p>
            </div>
            <button onClick={onClose}
              className="ml-auto min-h-11 shrink-0 px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              ✕ Sluiten
            </button>
          </div>

          {/* Resume saved test prompt */}
          {savedState && (
            <div className="mb-5 rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3"
              style={{ borderColor: `${C}30`, background: `${C}08` }}>
              <div>
                <p className="text-sm font-semibold" style={{ color: C_TEXT }}>
                  💾 Je toets is nog niet af
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {savedState.answers.length} van {savedState.testQuestions.length} vragen beantwoord
                  · {formatTime(savedState.timeLeft)} over
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button onClick={() => handleResume(savedState)} size="sm"
                  className="text-white hover:opacity-90"
                  style={{ background: C_FILL, border: "none" }}>
                  Ga verder
                </Button>
                <Button onClick={() => setSavedState(null)}
                  size="sm" variant="outline" >
                  Weggooien
                </Button>
              </div>
            </div>
          )}

          {/* Tijdlimiet */}
          <div className="mb-5">
            <p className="mb-2 text-sm font-bold text-foreground">⏱ Hoeveel tijd heb je?</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {TIME_OPTIONS.map(({ label, seconds }) => {
                const qCount = calcQuestionCount(seconds, pool.length);
                return (
                  <button key={seconds} aria-pressed={timeLimitSec === seconds} onClick={() => setTimeLimitSec(seconds)}
                    className={cn("rounded-xl border py-2.5 text-sm font-semibold transition-all flex flex-col items-center gap-0.5",
                      timeLimitSec === seconds ? "text-white shadow-md" : "bg-card")}
                    style={timeLimitSec === seconds
                      ? { background: C_FILL, borderColor: C_FILL }
                      : { borderColor: `${C}35` }}>
                    <span>{label}</span>
                    <span className={cn("text-xs font-normal", timeLimitSec === seconds ? "" : "text-muted-foreground")}>
                      {qCount} vragen
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paragrafen filter */}
          {showParagraphFilter && (
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-bold text-foreground">📚 Waarover?</p>
                <button onClick={() => setSelectedParagraphs(new Set(allParagraphIds))}
                  className="min-h-11 text-sm font-medium underline underline-offset-4"
                  style={{ color: C_TEXT }}>
                  Kies alles
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {paragraphsInfo.map(p => {
                  const count   = questions.filter(q => q.paragraphId === p.id).length;
                  const checked = selectedParagraphs.has(p.id);
                  return (
                    <label key={p.id}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all select-none",
                        checked ? "text-white" : "bg-card hover:opacity-80"
                      )}
                      style={checked ? { background: C_FILL, borderColor: C_FILL } : { borderColor: `${C}30` }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleParagraph(p.id)}
                        disabled={checked && selectedParagraphs.size === 1}
                        className="h-4 w-4 shrink-0 accent-white" />
                      <span className="flex-1 font-medium">{p.title}</span>
                      <span className={cn("shrink-0 text-xs", checked ? "" : "text-muted-foreground")}>
                        {count} vragen
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Niveau filter */}
          <div className="mb-5">
            <p className="mb-2 text-sm font-bold text-foreground">🎯 Hoe moeilijk?</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {([
                { value: "all" as const, label: "Alle niveaus" },
                { value: 1, label: "★ Basis"       },
                { value: 2, label: "★★ Toepassen"  },
                { value: 3, label: "★★★ Uitdaging" },
                { value: 4, label: "★★★★ Expert"  },
              ] as const).map(({ value, label }) => {
                const count = value === "all"
                  ? questions.filter(q => selectedParagraphs.has(q.paragraphId)).length
                  : questions.filter(q => q.difficulty === value && selectedParagraphs.has(q.paragraphId)).length;
                return (
                  <button key={String(value)} aria-pressed={selectedDiff === value} onClick={() => setSelectedDiff(value)}
                    disabled={count === 0}
                    className={cn("min-h-11 rounded-xl border px-2 py-2.5 text-sm font-semibold transition-all disabled:opacity-40",
                      selectedDiff === value ? "text-white shadow-md" : "bg-card")}
                    style={selectedDiff === value
                      ? { background: C_FILL, borderColor: C_FILL }
                      : { borderColor: `${C}30` }}>
                    {label}
                    <span className="ml-1 font-normal">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spelregels */}
          <div className="mb-5 rounded-xl border p-4 text-sm space-y-1.5 bg-white/60 dark:bg-gray-900/40"
            style={{ borderColor: `${C}20` }}>
            <p className="font-semibold text-foreground mb-2">📋 Zo werkt het</p>
            {([
              `Je krijgt ${questionCount} vragen door elkaar.`,
              "Pas aan het eind zie je wat goed en fout was.",
              null, // rendered separately below
              `Je hebt ${timeLimitSec / 60} minuten. Is de tijd op, dan stopt de toets.`,
              "Je kunt een vraag terug, en eerder stoppen mag ook.",
            ] as (string | null)[]).map((rule, i) => (
              <p key={i} className="text-muted-foreground flex gap-2">
                <span className="font-bold shrink-0" style={{ color: C_TEXT }}>{i + 1}.</span>
                {rule !== null ? rule : (
                  <span>
                    Buffy kijkt je open vragen na:{" "}
                    <span className="font-semibold" style={{ color: C_TEXT }}>niet goed</span> (0 punten),{" "}
                    <span className="font-semibold text-amber-700 dark:text-gres-yellow">deels goed</span> (een half punt) of{" "}
                    <span className="font-semibold text-green-700 dark:text-green-400">goed</span> (1 punt).
                  </span>
                )}
              </p>
            ))}
          </div>

          <div className="flex gap-3">
            <Button onClick={startTest} disabled={pool.length === 0}
              className="flex-1 text-white font-semibold hover:opacity-90 transition-opacity"
              style={{ background: C_FILL, border: "none" }}>
              🚀 Start toets ({questionCount} vragen)
            </Button>
            <Button onClick={onClose} variant="outline" className="text-muted-foreground">
              Annuleren
            </Button>
          </div>
        </div>
      </div>
    );
  }

  /* ── QUESTIONS ── */
  if (phase === "questions") {
    const q           = testQuestions[currentIdx];
    if (!q) return null;
    const pct         = currentIdx / testQuestions.length;
    // Eén keer melden en dan stilstaan: een knipperende klok helpt niemand nadenken
    const lastMinute  = timeLeft > 0 && timeLeft <= 60;
    const timeMessage = !lastMinute ? null : timeLeft > 30 ? "Laatste minuut" : "Rond je antwoord af";

    return (
      <div>
        <div ref={cardRef} tabIndex={-1} className={CARD_CLASS} style={CARD_STYLE}>

          {/* Top bar: timer + progress counter */}
          <div className="mb-3 flex items-center gap-3">
            <div className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-base font-bold tabular-nums shrink-0 transition-colors duration-700",
                lastMinute && "bg-[#FBD877] text-[#5A3B00]")}
              style={!lastMinute ? { background: `${C}18`, color: C_TEXT } : undefined}>
              <span aria-hidden="true">⏱</span>
              <span className="sr-only">Tijd over:</span>
              <span>{formatTime(timeLeft)}</span>
            </div>
            {/* Staat naast de klok, zodat de vraag niet verspringt als de zin erbij komt */}
            <p role="status" className="text-sm leading-tight font-semibold text-amber-900 empty:-ml-3 dark:text-[#FBD877]">
              {timeMessage && <TimeMessage key={timeMessage}>{timeMessage}</TimeMessage>}
            </p>
            <div className="ml-auto flex flex-1 items-center justify-end gap-2">
              <div className={cn("relative h-2 w-full overflow-hidden rounded-full", lastMinute && "max-sm:hidden")} style={{ background: `${C}15` }}>
                <div className="absolute inset-0 origin-left rounded-full transition-transform duration-300"
                  style={{ transform: `scaleX(${pct})`, background: C }} />
              </div>
              <span className="text-sm font-semibold text-muted-foreground whitespace-nowrap">
                <span className={cn(lastMinute && "max-sm:sr-only")}>Vraag </span>{currentIdx + 1} van {testQuestions.length}
              </span>
            </div>
          </div>

          <QuestionDots questions={testQuestions} answers={answers} currentIdx={currentIdx} step={step} />

          {/* Question card */}
          <QuestionSlide step={step} cardRef={questionRef}>
          <div className="rounded-2xl border bg-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className={cn("text-xs font-bold", DIFF_LABELS[q.difficulty]?.color)}>
                {"★".repeat(q.difficulty)} {DIFF_LABELS[q.difficulty]?.label}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                {q.type === "multiple-choice" ? "Meerkeuze" : q.type === "open" ? "Open vraag" : "Invulvraag"}
              </span>
            </div>

            <p id="toetsvraag" className="mb-4 text-base font-medium leading-relaxed">{q.question}</p>

            <div className="space-y-3">
              {q.type === "multiple-choice" && q.shuffledOptions && (
                <RadioGroup aria-labelledby="toetsvraag" value={currentAnswer} onValueChange={setCurrentAnswer}>
                  {q.shuffledOptions.map((option, i) => (
                    <label key={i}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-base transition-all",
                        currentAnswer === option ? "text-white" : "bg-card hover:opacity-80"
                      )}
                      style={currentAnswer === option
                        ? { background: C_FILL, borderColor: C_FILL }
                        : { borderColor: `${C}20` }}>
                      <RadioGroupItem value={option} />
                      {option}
                    </label>
                  ))}
                </RadioGroup>
              )}

              {q.type === "fill-in" && (
                <Input value={currentAnswer} onChange={e => setCurrentAnswer(e.target.value)}
                  onKeyDown={handleKeyDown} placeholder="Typ je antwoord..." aria-labelledby="toetsvraag" autoComplete="off" />
              )}

              {q.type === "open" && (
                <Textarea value={currentAnswer} onChange={e => setCurrentAnswer(e.target.value)}
                  placeholder="Schrijf je antwoord..." aria-labelledby="toetsvraag" maxLength={MAX_ANSWER_LENGTH} className="min-h-24" />
              )}

              {/* Action row */}
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                {/* back button */}
                {currentIdx > 0 && (
                  <button onClick={handleGoBack}
                    className="min-h-11 rounded-lg px-3 text-sm text-muted-foreground hover:text-foreground transition-colors">
                    ← Terug
                  </button>
                )}

                <Button onClick={submitAnswer} disabled={!currentAnswer.trim()}
                  className="text-white hover:opacity-90 transition-opacity"
                  style={{ background: C_FILL, border: "none" }}>
                  {currentIdx + 1 < testQuestions.length ? "Volgende →" : "Afronden ✓"}
                </Button>

                <button onClick={handleSkip}
                  className="min-h-11 rounded-lg px-3 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Overslaan
                </button>

                {/* stop with inline confirmation */}
                <div className="ml-auto flex items-center gap-2">
                  {!stopConfirm ? (
                    <button onClick={() => setStopConfirm(true)}
                      className="min-h-11 rounded-lg px-3 text-sm font-medium transition-colors hover:opacity-70"
                      style={{ color: C_TEXT }}>
                      ■ Stop toets
                    </button>
                  ) : (
                    <>
                      <span className="text-sm">Echt stoppen?</span>
                      <button onClick={doStopTest}
                        className="min-h-11 min-w-11 rounded-lg px-3 text-sm font-bold text-white transition-opacity hover:opacity-80"
                        style={{ background: C_FILL }}>
                        Ja
                      </button>
                      <button onClick={() => setStopConfirm(false)}
                        className="min-h-11 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                        Nee
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
          </QuestionSlide>
        </div>
      </div>
    );
  }

  /* ── AI ASSESS ── */
  if (phase === "ai-assess") {
    const pct = assessTotal > 0 ? assessProgress / assessTotal : 0;
    return (
      <div>
        <div ref={cardRef} tabIndex={-1} className={cn(CARD_CLASS, "py-10 text-center")} style={CARD_STYLE}>
          <BuffyThinking className="mb-1 flex-col text-base font-bold" buffyClassName="w-24">Buffy kijkt je antwoorden na...</BuffyThinking>
          <p className="text-sm text-muted-foreground mb-6">
            {assessProgress < assessTotal
              ? `Open vraag ${assessProgress + 1} van ${assessTotal}`
              : "Bijna klaar..."}
          </p>
          <div className="relative h-3 w-full max-w-xs mx-auto overflow-hidden rounded-full"
            style={{ background: `${C}18` }}>
            <div className="absolute inset-y-0 left-0 rounded-full w-full origin-left transition-transform duration-500"
              style={{ transform: `scaleX(${pct})`, background: C }} />
          </div>
        </div>
      </div>
    );
  }

  /* ── RESULTS ── */
  if (phase === "results") {
    const passed = hasGrade && cijfer >= 5.5;

    return (
      <div>
        <div ref={cardRef} tabIndex={-1} className={CARD_CLASS} style={CARD_STYLE}>

          <GradeReveal
            marks={testQuestions.map(q => markOf(answers.find(a => a.questionId === q.id)))}
            grade={hasGrade ? (
              <p className={cn("text-7xl font-black tabular-nums", cijferColor(cijfer))}>
                {formatCijfer(cijfer)}
              </p>
            ) : (
              <p className="text-5xl font-black text-muted-foreground">—</p>
            )}
          >
            <p className="mt-1 text-sm font-semibold text-muted-foreground">
              {hasGrade
                ? passed ? "Voldoende!" : "Nog geen voldoende. Bekijk hieronder wat je nog kunt oefenen 💪"
                : answers.length === 0
                ? "Nog geen cijfer: je hebt nog geen vraag beantwoord."
                : "Nog geen cijfer: er kon geen vraag worden nagekeken."}
            </p>
            {unassessedCount > 0 && (
              <p className="mx-auto mt-3 max-w-md rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/60 px-3 py-2 text-sm text-amber-900 dark:text-amber-200">
                Buffy kon {unassessedCount} open {unassessedCount === 1 ? "vraag" : "vragen"} niet nakijken.
                {" "}Die {unassessedCount === 1 ? "telt" : "tellen"} niet mee voor je cijfer. Vergelijk je antwoord hieronder zelf met het goede antwoord.
              </p>
            )}
            {stoppedEarly && (
              <p className="mt-2 text-sm text-muted-foreground">
                Toets gestopt na {answers.length} van {testQuestions.length} vragen
                · {formatTime(timeTaken)} bezig geweest
              </p>
            )}
          </GradeReveal>

          {/* Stats */}
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Goed",       value: String(fullyCorrectCount), icon: <ResultMark mark="correct" className="h-6 w-6" /> },
              { label: "Deels goed", value: String(partialCount),      icon: <ResultMark mark="partial" className="h-6 w-6" /> },
              { label: stoppedEarly ? "Niet gemaakt" : "Overgeslagen",
                value: stoppedEarly
                  ? String(testQuestions.length - answers.length)
                  : String(skippedCount),
                icon: <ResultMark mark={stoppedEarly ? "todo" : "skipped"} className="h-6 w-6" /> },
              { label: "Tijd", value: formatTime(timeTaken), icon: <span aria-hidden="true">⏱️</span> },
            ].map(({ label, value, icon }) => (
              <div key={label} className="rounded-xl border bg-card p-3 text-center">
                <div className="mb-1 flex h-7 items-center justify-center text-lg">{icon}</div>
                <p className="text-lg font-bold text-foreground">{value}</p>
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>

          {/* Per-level breakdown */}
          <div className="mb-5 space-y-2">
            <p className="text-sm font-bold text-foreground mb-2">Per niveau</p>
            {diffBreakdown.map(({ diff, total, pts }) => {
              const pct = total > 0 ? pts / total : 0;
              const { label, color } = DIFF_LABELS[diff];
              return (
                <div key={diff} className="flex items-center gap-3">
                  <span className={cn("w-32 shrink-0 text-xs font-semibold sm:w-36", color)}>
                    {"★".repeat(diff)} {label}
                  </span>
                  <div className="relative flex-1 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                    <div className="absolute inset-y-0 left-0 rounded-full w-full origin-left"
                      style={{
                        transform: `scaleX(${pct})`,
                        background: pct >= 0.7 ? "#22c55e" : pct >= 0.5 ? "#f59e0b" : C,
                      }} />
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground w-16 text-right shrink-0">
                    {formatPoints(pts)} / {total}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Review wrong/partial */}
          {reviewAnswers.length > 0 && (
            <div className="mb-5">
              <button onClick={() => setShowReview(!showReview)} aria-expanded={showReview}
                className="flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-all hover:opacity-80"
                style={{ borderColor: `${C}40`, background: `${C}08`, color: C_TEXT }}>
                <span className={cn("text-xs transition-transform", showReview && "rotate-90")}>▶</span>
                Bekijk {reviewAnswers.length} {reviewAnswers.length === 1 ? "vraag" : "vragen"} om van te leren
              </button>

              {showReview && (
                <div className="mt-3 space-y-3 animate-fade-in">
                  {reviewAnswers.map(({ q, a }) => (
                    <div key={q.id} className="rounded-xl border bg-card p-4 space-y-2"
                      style={{ borderColor: `${C}25` }}>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className={cn("text-xs font-bold", DIFF_LABELS[q.difficulty]?.color)}>
                          {"★".repeat(q.difficulty)} {DIFF_LABELS[q.difficulty]?.label}
                        </span>
                        {a?.score === 0.5 && (
                          <span className="rounded-full bg-amber-100 dark:bg-amber-950/30 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                            Deels goed (0,5 pt)
                          </span>
                        )}
                        {a?.unassessed && (
                          <span className="rounded-full bg-amber-100 dark:bg-amber-950/30 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                            Niet nagekeken
                          </span>
                        )}
                        {a?.score === 0 && !a?.skipped && (
                          <span className="rounded-full px-2 py-0.5 text-xs font-bold text-white"
                            style={{ background: C_FILL }}>
                            Fout
                          </span>
                        )}
                        {a?.skipped && !a?.unassessed && (
                          <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs font-bold text-muted-foreground">
                            Overgeslagen
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-medium leading-relaxed">{q.question}</p>

                      {a?.studentAnswer && (
                        <div className="rounded-lg border p-2.5"
                          style={{ background: `${C}07`, borderColor: `${C}20` }}>
                          <p className="text-xs font-bold text-muted-foreground mb-0.5">Jouw antwoord</p>
                          <p className="text-sm text-foreground/80 whitespace-pre-wrap">{a.studentAnswer}</p>
                        </div>
                      )}

                      {a?.aiFeedback && (
                        <div className="rounded-lg border border-gres-blue/15 bg-gres-blue/5 p-2.5">
                          <p className="text-xs font-bold text-gres-blue mb-0.5">Buffy zegt</p>
                          <p className="text-sm text-foreground/80">{a.aiFeedback}</p>
                          {a.aiTip && <p className="mt-1 text-sm text-muted-foreground">💡 {a.aiTip}</p>}
                        </div>
                      )}

                      <div className="rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-100 dark:border-green-900 p-2.5">
                        <p className="text-xs font-bold text-muted-foreground mb-0.5">Goed antwoord</p>
                        <p className="text-sm text-foreground/80 font-medium">{q.answer}</p>
                      </div>

                      {q.explanation && (
                        <div className="rounded-lg bg-gres-yellow/10 border border-gres-yellow/20 p-2.5">
                          <p className="text-xs font-bold text-gres-blue mb-0.5">Uitleg</p>
                          <p className="text-sm text-foreground/80 leading-relaxed">{q.explanation}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => { setPhase("intro"); setShowReview(false); }}
              className="text-white hover:opacity-90 transition-opacity"
              style={{ background: C_FILL, border: "none" }}>
              🔄 Opnieuw
            </Button>
            <Button onClick={onClose} variant="outline" className="text-muted-foreground">
              Sluiten
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
