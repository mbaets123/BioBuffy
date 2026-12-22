"use client";

import { useEffect, useRef, useState } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { normalize } from "@/lib/text-utils";
import { EASE, FADE } from "@/lib/motion/motion";
import { useMotion } from "@/lib/motion/use-motion";

/** Zo lang duurt het tot de pijl bij het goede antwoord is; daarna komt de uitleg. */
export const GUIDE_MS = 420;

interface AnswerOptionsProps {
  options: string[];
  value: string;
  onValueChange: (value: string) => void;
  correctAnswer: string;
  /** Nagekeken: de opties blijven staan, met een teken en tekst bij jouw keuze en de goede */
  checked: boolean;
  labelledBy: string;
  className?: string;
}

/**
 * Meerkeuze-opties. Na het controleren zie je wat je koos en wat goed was, met tekst erbij,
 * want rood en groen ziet niet iedereen. Bij een fout loopt er een pijl van je eigen keuze
 * naar het goede antwoord.
 */
export function AnswerOptions({ options, value, onValueChange, correctAnswer, checked, labelledBy, className }: AnswerOptionsProps) {
  const groupRef = useRef<HTMLDivElement>(null);
  const isRight = (option: string) => normalize(option) === normalize(correctAnswer);
  const wrong = checked && !isRight(value);

  useMotion(checked ? value : null, (m) => {
    const right = groupRef.current?.querySelector("[data-right]");
    const delay = wrong ? GUIDE_MS : 0;
    void m.animate(right, [{ opacity: wrong ? 0.55 : 1 }, { opacity: 1 }], { duration: 220, delay });
    right?.querySelectorAll("[data-reveal]").forEach((el) => void m.animate(el, FADE, { duration: 220, delay }));
  });

  return (
    <RadioGroup
      ref={groupRef}
      value={value}
      onValueChange={(next) => onValueChange(next as string)}
      disabled={checked}
      aria-labelledby={labelledBy}
      className={cn("relative", className)}
    >
      {options.map((option) => {
        const chosen = value === option;
        const right = checked && isRight(option);
        const missed = checked && chosen && !right;
        const mark = right ? (chosen ? "✓ Jouw antwoord, goed!" : "✓ Goede antwoord") : missed ? "✗ Jouw antwoord" : null;
        return (
          <label
            key={option}
            data-right={right || undefined}
            data-missed={missed || undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-xl border px-4 py-3 text-base transition-colors",
              !checked && "cursor-pointer hover:bg-gres-blue/5",
              !checked && chosen && "border-gres-blue bg-gres-blue/5",
              missed && "border-dashed border-[#E94E5B] bg-[#E94E5B]/5",
              checked && !mark && "text-muted-foreground",
              // Ruimte voor de pijl
              wrong && mark && "pr-14"
            )}
          >
            {/* Dekkende kleur, los van de rij, zodat het goede antwoord kan oplichten */}
            {right && (
              <span data-reveal aria-hidden="true" className="absolute -inset-px rounded-xl border border-[#8AB9AE] bg-[#d6e8e3] dark:bg-[#1f3a35]" />
            )}
            <RadioGroupItem value={option} className="relative" />
            {/* Past het teken er niet naast, dan komt het onder het antwoord */}
            <span className="relative flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
              <span>{option}</span>
              {mark && <span data-reveal={right || undefined} className="text-sm font-semibold">{mark}</span>}
            </span>
          </label>
        );
      })}
      {wrong && <GuideArrow groupRef={groupRef} />}
    </RadioGroup>
  );
}

/** Pijl van jouw antwoord naar het goede. Meet de rijen, want lange antwoorden lopen over meer regels. */
function GuideArrow({ groupRef }: { groupRef: React.RefObject<HTMLDivElement | null> }) {
  const [rows, setRows] = useState<{ from: number; to: number } | null>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const tipRef = useRef<SVGPathElement>(null);

  // Meet opnieuw als de rijen van hoogte veranderen (telefoon draaien, lettertype geladen)
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const middle = (selector: string) => {
      const row = group.querySelector<HTMLElement>(selector);
      return row ? Math.round(row.offsetTop + row.offsetHeight / 2) : null;
    };
    const observer = new ResizeObserver(() => {
      const from = middle("[data-missed]");
      const to = middle("[data-right]");
      if (from !== null && to !== null) setRows({ from, to });
    });
    observer.observe(group);
    return () => observer.disconnect();
  }, [groupRef]);

  useMotion(rows ? "pijl" : null, (m) => {
    // Alleen tijdens het tekenen een streepje van precies de hele lengte
    if (!m.reduced) {
      void m.animate(lineRef.current, [
        { strokeDasharray: "1 1", strokeDashoffset: 1 },
        { strokeDasharray: "1 1", strokeDashoffset: 0 },
      ], { duration: 320, delay: 60, easing: EASE.inOut });
    }
    void m.animate(tipRef.current, FADE, { duration: 90, delay: 360 });
  });

  if (!rows) return null;
  const { from, to } = rows;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute top-0 right-3 w-9 overflow-visible text-[#3f7d6e] dark:text-[#8AB9AE]"
      height={Math.max(from, to)}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path ref={lineRef} pathLength="1" d={`M2 ${from}C40 ${from} 40 ${to} 9 ${to}`} />
      <path ref={tipRef} d={`M15 ${to - 7}L7 ${to}L15 ${to + 7}`} />
    </svg>
  );
}
