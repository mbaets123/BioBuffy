"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import type { Score } from "@/lib/evaluate";
import { Buffy } from "@/components/buffy/Buffy";
import { FADE, RISE } from "@/lib/motion/motion";
import { blink, flickEar, nod } from "@/lib/motion/buffy-gestures";
import { useMotion } from "@/lib/motion/use-motion";
import { SCORE_STYLE } from "./score-style";

interface FeedbackBoxProps {
  score: Score;
  /** Wacht met binnenkomen tot de pijl naar het goede antwoord er staat */
  delay?: number;
  children?: React.ReactNode;
}

/**
 * Het oordeel, met Buffy die van achter het vak omhoog komt en knikt. Dit verschijnt alleen
 * vlak na het controleren, dus de beweging hoort altijd bij iets wat de leerling net deed.
 */
export function FeedbackBox({ score, delay = 60, children }: FeedbackBoxProps) {
  const style = SCORE_STYLE[score];
  const boxRef = useRef<HTMLDivElement>(null);
  const buffyRef = useRef<SVGSVGElement>(null);

  useMotion(score, async (m) => {
    const buffy = buffyRef.current;
    void m.animate(boxRef.current, score === "goed" ? RISE : FADE, { duration: 220, delay });
    await m.animate(buffy, [
      { transform: "translateY(105%)" },
      { transform: "translateY(-6%)", offset: 0.75 },
      { transform: "none" },
    ], { duration: 340, delay: delay + 100 });
    void flickEar(m, buffy);
    if (score === "goed") void nod(m, buffy, 2);
    else if (!m.reduced) blink(m, buffy);
  });

  return (
    <div ref={boxRef} className={cn("grid grid-cols-[3.75rem_minmax(0,1fr)] gap-3 rounded-xl border pr-4 pl-3", style.box)}>
      {/* Raampje: de hoorns steken boven het vak uit, de onderkant valt achter de rand */}
      <div className="relative -mt-4 min-h-20 overflow-hidden">
        <Buffy ref={buffyRef} mood={style.mood} className="absolute bottom-0 left-0 w-full" />
      </div>
      <div className="self-center py-4">
        <p className="text-base font-bold">{style.title}</p>
        {children}
      </div>
    </div>
  );
}
