"use client";

import { useRef } from "react";
import { EASE, Motion } from "@/lib/motion/motion";
import { useMotion } from "@/lib/motion/use-motion";

/** Een stap in de toets: vooruit (1) of terug (-1). `n` telt door. */
export interface Step {
  n: number;
  direction: 1 | -1;
  /** Kopie van de vraag die weggaat, gemaakt vlak voor de stap */
  leaving: HTMLElement | null;
}

/**
 * Laat de nieuwe toetsvraag binnenschuiven: vooruit van rechts, terug van links. De oude vraag
 * glijdt weg als kopie van het beeld. De echte vraag is meteen te gebruiken.
 */
export function QuestionSlide({ step, cardRef, children }: {
  step: Step | null;
  /** Wijst naar de vraag in beeld; ToetsMode maakt daar de kopie van */
  cardRef: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}) {
  const ghostRef = useRef<HTMLDivElement>(null);

  useMotion(step?.n ?? null, (m) => {
    const direction = step?.direction ?? 1;
    leave(m, ghostRef.current, step?.leaving ?? null, direction);
    void m.animate(cardRef.current, [
      { opacity: 0, transform: `translateX(${54 * direction}px)` },
      { opacity: 1, transform: "none" },
    ], { duration: 230, delay: 110 });
  });

  return (
    // De kaart mag buiten zijn vak schuiven zonder dat de pagina breder wordt
    <div className="relative -mx-4 overflow-x-clip px-4 sm:-mx-6 sm:px-6">
      <div ref={cardRef}>{children}</div>
      <div ref={ghostRef} aria-hidden="true" inert className="pointer-events-none absolute inset-x-4 top-0 sm:inset-x-6" />
    </div>
  );
}

function leave(m: Motion, host: HTMLElement | null, ghost: HTMLElement | null, direction: number) {
  if (!host || !ghost || m.reduced) return;
  // Een kopie mag geen dubbele id's of invoervelden met dezelfde naam opleveren
  ghost.querySelectorAll("[id], [name]").forEach((el) => {
    el.removeAttribute("id");
    el.removeAttribute("name");
  });
  host.replaceChildren(ghost);
  m.onStop(() => ghost.remove());
  void m.animate(ghost, [
    { opacity: 1, transform: "none" },
    { opacity: 0, transform: `translateX(${-46 * direction}px)` },
  ], { duration: 130, easing: EASE.in, fill: "both" }).then(() => ghost.remove());
}
