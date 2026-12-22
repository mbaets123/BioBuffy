import type { Motion } from "./motion";

const LEAVES = [
  { shape: "M2 14C1 6 6 1 15 1c0 9-5 14-13 13Z", fill: "#6FA398" },
  { shape: "M2 14C1 6 6 1 15 1c0 9-5 14-13 13Z", fill: "#8DB255" },
  { shape: "M8 15C2 11 2 5 8 1c6 4 6 10 0 14Z", fill: "#E9B636" },
];

/** Blaadjes vanuit één punt, de confetti van een biologie-app. `host` is een leeg vlak. */
export function leafBurst(m: Motion, host: HTMLElement | null, x: number, y: number, count = 18): void {
  if (!host || m.reduced) return;
  for (let i = 0; i < count; i++) {
    const { shape, fill } = LEAVES[i % LEAVES.length];
    const leaf = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    leaf.setAttribute("viewBox", "0 0 16 16");
    leaf.style.cssText = `position:absolute;width:18px;height:18px;left:${x - 9}px;top:${y - 9}px`;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", shape);
    path.setAttribute("fill", fill);
    leaf.append(path);
    host.append(leaf);

    // Een waaier omhoog. Vaste variatie per blaadje, dus elke keer hetzelfde beeld
    const angle = -Math.PI * (0.08 + (0.84 * i) / (count - 1));
    const reach = 80 + ((i * 37) % 60);
    const dx = Math.cos(angle) * reach;
    const dy = Math.sin(angle) * reach;
    const spin = (i % 2 ? 1 : -1) * (120 + ((i * 53) % 160));
    m.onStop(() => leaf.remove());
    void m
      .animate(leaf, [
        { opacity: 1, transform: "scale(.3)" },
        { opacity: 1, transform: `translate(${dx}px,${dy}px) rotate(${spin * 0.6}deg)`, offset: 0.38, easing: "ease-in" },
        { opacity: 0, transform: `translate(${dx * 1.25}px,${dy + 130}px) rotate(${spin * 1.6}deg) scale(.9)` },
      ], { duration: 950 + ((i * 71) % 260), easing: "cubic-bezier(.1,.7,.3,1)", fill: "both" })
      .then(() => leaf.remove());
  }
}
