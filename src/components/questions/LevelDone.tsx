"use client";

import { useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { Buffy } from "@/components/buffy/Buffy";
import { EASE, FADE } from "@/lib/motion/motion";
import { jump } from "@/lib/motion/buffy-gestures";
import { leafBurst } from "@/lib/motion/leaf-burst";
import { useMotion } from "@/lib/motion/use-motion";

interface DoneProps {
  title: string;
  text: string;
  /** Telt op zodra het niveau of de paragraaf nu af is; null bij oude voortgang (dan stil). */
  celebrate: number | null;
  children: React.ReactNode;
}

const PANEL = "relative rounded-2xl border border-gres-yellow/50 bg-gres-yellow/10 p-4 sm:p-5";
const TITLE = "font-heading text-xl leading-tight text-gres-blue";

/** Een niveau is klaar: Buffy's hoef stempelt het af. */
export function LevelDone({ level, title, text, celebrate, children }: DoneProps & { level: string }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const stampRef = useRef<SVGSVGElement>(null);

  useMotion(celebrate, (m) => m.whenVisible(panelRef.current, [stampRef.current], async () => {
    await m.animate(stampRef.current, [
      { opacity: 0, transform: "rotate(-11deg) scale(2.1)" },
      { opacity: 1, transform: "rotate(-11deg) scale(.94)" },
    ], { duration: 230, delay: 120, easing: EASE.in });
    void m.animate(panelRef.current, [
      { transform: "translateY(3px)" },
      { transform: "translateY(-1px)" },
      { transform: "none" },
    ], { duration: 200 });
  }));

  return (
    <div ref={panelRef} className={cn(PANEL, "overflow-hidden")}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className={TITLE}>{title}</p>
          <p className="mt-1 text-sm leading-relaxed">{text}</p>
        </div>
        <HoofStamp ref={stampRef} level={level} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/** Alle vragen van de paragraaf gemaakt: dit is het grote gebaar, dus alleen hier. */
export function ParagraphDone({ title, text, celebrate, children }: DoneProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const buffyRef = useRef<SVGSVGElement>(null);
  const leavesRef = useRef<HTMLDivElement>(null);

  useMotion(celebrate, (m) => m.whenVisible(panelRef.current, [buffyRef.current], async () => {
    const buffy = buffyRef.current;
    const box = leavesRef.current;
    await m.animate(buffy, [
      { ...FADE[1], transform: "translateY(100%)" },
      { ...FADE[1], transform: "translateY(-5%)", offset: 0.8 },
      { ...FADE[1], transform: "none" },
    ], { duration: 380 });
    if (box) leafBurst(m, box, box.offsetWidth / 2, 90);
    await jump(m, buffy, 14);
    await jump(m, buffy, 9);
  }));

  return (
    <div ref={panelRef} className={PANEL}>
      <div className="mb-3 flex h-40 justify-center overflow-hidden border-b-3 border-gres-yellow">
        <Buffy ref={buffyRef} body mood="trots" className="mt-1 w-32 self-start" />
      </div>
      <p className={TITLE}>{title}</p>
      <p className="mt-1 text-sm leading-relaxed">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
      {/* Leeg vlak voor de blaadjes; clip, zodat de pagina er niet breder van wordt */}
      <div ref={leavesRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-x-clip" />
    </div>
  );
}

function HoofStamp({ level, ref }: { level: string; ref: React.Ref<SVGSVGElement> }) {
  const id = useId();
  return (
    <svg ref={ref} viewBox="0 0 104 104" aria-hidden="true" className="w-22 shrink-0 -rotate-[11deg] self-start text-[#2F7D6B] sm:w-26 dark:text-[#8AB9AE]">
      <defs>
        <path id={`${id}boven`} d="M16 52a36 36 0 1 1 72 0" />
        <path id={`${id}onder`} d="M7.5 52a44.5 44.5 0 0 0 89 0" />
      </defs>
      <circle cx="52" cy="52" r="49" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="52" cy="52" r="31" fill="none" stroke="currentColor" strokeWidth="2" />
      <g fill="currentColor">
        <path d="M50 33C41 34 36 45 37 56C38 64 43 68 47 66C50 64 50.5 46 50 33Z" />
        <path d="M54 33C63 34 68 45 67 56C66 64 61 68 57 66C54 64 53.5 46 54 33Z" />
        <circle cx="43" cy="73" r="3" />
        <circle cx="61" cy="73" r="3" />
        <g className="font-heading" fontSize={level.length > 7 ? 11 : 12.5} letterSpacing="1.2" textAnchor="middle">
          <text><textPath href={`#${id}boven`} startOffset="50%">{level.toUpperCase()}</textPath></text>
          <text><textPath href={`#${id}onder`} startOffset="50%">KLAAR</textPath></text>
        </g>
      </g>
    </svg>
  );
}
