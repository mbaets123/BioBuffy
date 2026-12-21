"use client";

import { useSyncExternalStore, useCallback } from "react";
import { readStored, subscribeStored } from "./use-stored-state";

/**
 * Voortgang van de leerling: per paragraaf één sleutel in localStorage, met per vraag het
 * laatste resultaat. Alles wat voortgang leest of schrijft gebruikt deze sleutels.
 */

/** "open" = open vraag gemaakt maar niet nagekeken; "partial" = door Buffy deels goed gerekend. */
export type QuestionResult = "correct" | "partial" | "wrong" | "open";
export type Progress = Record<string, QuestionResult>;

export const NO_PROGRESS: Progress = {};

/** Laatst geopende paragraaf, voor "Ga verder waar je was" op de homepage. */
export const LAST_PARAGRAPH_KEY = "biobuffy-last-paragraph";

export function progressKey(paragraphId: string): string {
  return `biobuffy-progress-v2-${paragraphId}`;
}

/** Sleutel van een lopende oefentoets, zie ToetsMode. */
export function toetsKey(chapterTitle: string): string {
  return `biobuffel-toets-${chapterTitle.slice(0, 60)}`;
}

/** Hoeveel vragen een paragraaf heeft. Komt van de server; de browser weet alleen wat er gemaakt is. */
export interface ParagraphTotal {
  id: string;
  total: number;
}

function countMade({ id, total }: ParagraphTotal): number {
  const progress = readStored<Progress | null>(progressKey(id), null);
  // De opslag kan vragen bevatten die niet meer bestaan: nooit meer dan het totaal tonen
  return progress ? Math.min(Object.keys(progress).length, total) : 0;
}

/**
 * Aantal gemaakte vragen per paragraaf, in dezelfde volgorde als `paragraphs`.
 * Op de server en bij de eerste render overal 0, daarna de echte stand.
 */
export function useMadeCounts(paragraphs: ParagraphTotal[]): number[] {
  const ids = paragraphs.map((p) => p.id).join("|");
  const snapshot = useSyncExternalStore(
    useCallback(
      (notify) => {
        const stops = ids.split("|").map((id) => subscribeStored(progressKey(id), notify));
        return () => stops.forEach((stop) => stop());
      },
      [ids]
    ),
    // Een string, zodat React ziet dat er niets veranderd is
    () => paragraphs.map(countMade).join("|"),
    () => ""
  );
  const counts = snapshot.split("|").map(Number);
  return paragraphs.map((_, i) => counts[i] || 0);
}
