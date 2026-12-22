"use client";

import { useEffectEvent, useLayoutEffect } from "react";
import { Motion } from "./motion";

/**
 * Speelt `play` zodra `trigger` een nieuwe waarde krijgt, en breekt af bij de volgende of als het
 * onderdeel verdwijnt. Bij `null` gebeurt er niets: zo blijft oude voortgang gewoon stilstaan.
 * Een layout-effect, zodat de eerste stand er al staat voordat de browser tekent.
 */
export function useMotion(trigger: string | number | null, play: (m: Motion) => void): void {
  const onPlay = useEffectEvent(play);
  useLayoutEffect(() => {
    if (trigger === null) return;
    const motion = new Motion();
    onPlay(motion);
    return () => motion.stop();
  }, [trigger]);
}
