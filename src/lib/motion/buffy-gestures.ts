import type { Motion } from "./motion";

/** Gebaren van Buffy. `svg` is de <svg> uit components/buffy/Buffy.tsx. */

type Svg = SVGSVGElement | null;

export function nod(m: Motion, svg: Svg, times = 2, delay = 0): Promise<void> {
  return m.animate(svg?.querySelector(".by-hoofd"), [
    { transform: "none" },
    { transform: "translateY(9px) scaleY(.97)", offset: 0.4 },
    { transform: "translateY(-3px)", offset: 0.8 },
    { transform: "none" },
  ], { duration: 230, iterations: times, easing: "ease-in-out", delay });
}

export function flickEar(m: Motion, svg: Svg, side: "l" | "r" = "l", delay = 0): Promise<void> {
  const d = side === "l" ? 1 : -1;
  return m.animate(
    svg?.querySelector(`.by-oor-${side}`),
    [0, 16, -9, 7, 0].map((deg) => ({ transform: `rotate(${deg * d}deg)` })),
    { duration: 420, easing: "ease-in-out", delay }
  );
}

export function blink(m: Motion, svg: Svg): void {
  svg?.querySelectorAll(".by-lid").forEach((lid) =>
    void m.animate(lid, [
      { transform: "translateY(-37px)" },
      { transform: "none", offset: 0.45 },
      { transform: "none", offset: 0.55 },
      { transform: "translateY(-37px)" },
    ], { duration: 170, easing: "ease-in-out" })
  );
}

export function jump(m: Motion, svg: Svg, height: number, delay = 0): Promise<void> {
  return m.animate(svg, [
    { transform: "scale(1.05,.93)" },
    { transform: `translateY(-${height}px) scale(.97,1.04)`, offset: 0.42 },
    { transform: "scale(1.04,.95)", offset: 0.8 },
    { transform: "none" },
  ], { duration: 520, easing: "ease-out", delay });
}
