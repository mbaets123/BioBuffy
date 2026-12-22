/**
 * Kleine laag over de Web Animations API. Drie afspraken gelden voor alle beweging in de app:
 * 1. De eindtoestand komt uit React en staat er meteen. Een animatie speelt alleen de weg
 *    ernaartoe, dus stoppen of overslaan kan nooit iets half achterlaten.
 * 2. Wil iemand minder beweging, dan blijft alleen een korte overvloei (opacity) over.
 * 3. stop() breekt alles af en ruimt op. Dubbelklikken of weggaan is dus altijd veilig.
 */

export const EASE = {
  out: "cubic-bezier(.2,.8,.2,1)", // binnenkomen
  inOut: "cubic-bezier(.6,0,.3,1)", // verplaatsen
  in: "cubic-bezier(.5,0,.9,.4)", // weggaan
  spring: "cubic-bezier(.3,1.5,.5,1)", // een klein beetje doorveren
} as const;

export const FADE: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
export const RISE: Keyframe[] = [
  { opacity: 0, transform: "translateY(8px)" },
  { opacity: 1, transform: "none" },
];

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export class Motion {
  readonly reduced = prefersReducedMotion();
  private running = new Set<Animation>();
  private cleanups = new Set<() => void>();

  /** Klaar zodra de animatie klaar is. Na stop() komt die belofte nooit meer uit. */
  animate(el: Element | null | undefined, keyframes: Keyframe[], options: KeyframeAnimationOptions = {}): Promise<void> {
    return new Promise((done) => {
      if (!el) return done();
      let frames = keyframes;
      let timing: KeyframeAnimationOptions = { duration: 300, easing: EASE.out, fill: "backwards", ...options };
      if (this.reduced) {
        frames = keyframes.filter((k) => "opacity" in k).map((k) => ({ opacity: k.opacity }));
        if (frames.length < 2) return done();
        timing = { ...timing, duration: Math.min(Number(timing.duration), 180), delay: 0, iterations: 1, easing: "linear" };
      }
      const animation = el.animate(frames, timing);
      this.running.add(animation);
      animation.onfinish = () => {
        this.running.delete(animation);
        done();
      };
    });
  }

  /** Pauze in een reeksje bewegingen. Vervalt bij minder beweging. */
  wait(ms: number): Promise<void> {
    if (this.reduced) return Promise.resolve();
    return new Promise((done) => {
      const timer = setTimeout(done, ms);
      this.onStop(() => clearTimeout(timer));
    });
  }

  /**
   * Speelt pas als `el` in beeld is, bijvoorbeeld een stempel onder de vragen. Wat straks
   * binnenkomt (`hide`) is tot die tijd onzichtbaar, anders zie je het twee keer verschijnen.
   */
  whenVisible(el: Element | null, hide: (Element | null)[], play: () => void): void {
    if (!el) return;
    const holds = hide.map((h) => h?.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: "both" }));
    const release = () => holds.forEach((hold) => hold?.cancel());
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        release();
        play();
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    this.onStop(() => {
      observer.disconnect();
      release();
    });
  }

  onStop(cleanup: () => void): void {
    this.cleanups.add(cleanup);
  }

  stop(): void {
    this.running.forEach((animation) => {
      animation.onfinish = null;
      animation.cancel();
    });
    this.running.clear();
    this.cleanups.forEach((cleanup) => cleanup());
    this.cleanups.clear();
  }
}
