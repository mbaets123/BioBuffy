"use client";

import { useEffect, useRef } from "react";
import { Motion, prefersReducedMotion } from "@/lib/motion/motion";
import { blink, flickEar } from "@/lib/motion/buffy-gestures";
import { Buffy, type BuffyMood } from "./Buffy";

interface BuffyMascotProps {
  mood?: BuffyMood;
  body?: boolean;
  className?: string;
  /** Aantal tekens dat de leerling aan het typen is. Dan kijkt Buffy mee naar het invoerveld. */
  typed?: number;
}

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

/** Ogen en hoofd richten; x en y lopen van -1 tot 1. Null = weer recht vooruit. */
function look(svg: SVGSVGElement, at: { x: number; y: number } | null) {
  svg.querySelectorAll<SVGGElement>(".by-pupil").forEach((pupil) => {
    pupil.style.transform = at ? `translate(${at.x * 6}px, ${at.y * 7}px)` : "";
  });
  const head = svg.querySelector<SVGGElement>(".by-hoofd");
  if (head) head.style.transform = at ? `rotate(${at.x * 5}deg)` : "";
}

/**
 * Buffy die meekijkt: zijn ogen volgen de muis en wat je typt, en hij knippert af en toe.
 * Licht gehouden: één listener, hooguit één stap per frame, en alles staat stil zodra hij uit
 * beeld is. Op een telefoon volgt hij alleen het typen, bij minder beweging doet hij niets.
 */
export function BuffyMascot({ mood = "neutraal", body, className, typed = 0 }: BuffyMascotProps) {
  const ref = useRef<SVGSVGElement>(null);
  const typing = useRef(false);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || prefersReducedMotion()) return;
    typing.current = typed > 0;
    look(svg, typed > 0 ? { x: clamp(typed / 20 - 1), y: 1 } : null);
  }, [typed]);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || prefersReducedMotion()) return;
    const motion = new Motion();
    const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let timer: ReturnType<typeof setTimeout>;
    let frame = 0;
    let pointer = { x: 0, y: 0 };

    const follow = () => {
      frame = 0;
      if (typing.current) return;
      const box = svg.getBoundingClientRect();
      look(svg, {
        x: clamp((pointer.x - box.left - box.width / 2) / 260),
        y: clamp((pointer.y - box.top - box.height * 0.45) / 220),
      });
    };
    const onMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
      frame ||= requestAnimationFrame(follow);
    };
    const live = () => {
      timer = setTimeout(() => {
        blink(motion, svg);
        if (Math.random() < 0.35) void flickEar(motion, svg, Math.random() < 0.5 ? "l" : "r");
        live();
      }, 3000 + Math.random() * 3500);
    };
    const rest = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("pointermove", onMove);
    };

    const observer = new IntersectionObserver(([entry]) => {
      rest();
      if (!entry.isIntersecting) return;
      live();
      if (hasMouse) window.addEventListener("pointermove", onMove, { passive: true });
    });
    observer.observe(svg);
    return () => {
      observer.disconnect();
      rest();
      motion.stop();
    };
  }, []);

  return <Buffy ref={ref} mood={mood} body={body} className={className} />;
}
