"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * State die in localStorage bewaard blijft (voortgang, chat, een lopende toets).
 *
 * Via useSyncExternalStore in plaats van "lezen in useEffect en dan setState":
 * de server en de eerste client-render zien allebei de fallback, daarna pas de
 * opgeslagen waarde. Zo ontstaat er geen hydration-verschil.
 */

type Entry = { raw: string | null; value: unknown; memoryOnly: boolean };

const cache = new Map<string, Entry>();
const listeners = new Map<string, Set<() => void>>();

function read<T>(key: string, fallback: T): T {
  const hit = cache.get(key);
  // Lukte opslaan niet (opslag vol of geblokkeerd), dan blijft de waarde in het geheugen leidend.
  if (hit?.memoryOnly) return hit.value as T;

  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    /* localStorage niet beschikbaar */
  }
  if (hit && hit.raw === raw) return hit.value as T;

  let value: T = fallback;
  if (raw !== null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      /* corrupte opslag: fallback gebruiken */
    }
  }
  cache.set(key, { raw, value, memoryOnly: false });
  return value;
}

function write<T>(key: string, value: T | null): void {
  const raw = value === null ? null : JSON.stringify(value);
  let memoryOnly = false;
  try {
    if (raw === null) localStorage.removeItem(key);
    else localStorage.setItem(key, raw);
  } catch {
    memoryOnly = true;
  }
  cache.set(key, { raw, value, memoryOnly });
  listeners.get(key)?.forEach((notify) => notify());
}

function subscribe(key: string, notify: () => void): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(notify);
  // Ook bijwerken als de leerling dezelfde pagina in een ander tabblad open heeft
  const onStorage = (e: StorageEvent) => {
    if (e.key === key) notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    set.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * @param fallback Waarde als er niets is opgeslagen. Geef een stabiele referentie mee
 *                 (een constante buiten de component), geen nieuw object per render.
 * @returns `[waarde, zetWaarde]` — `zetWaarde(null)` wist de opslag.
 */
export function useStoredState<T>(
  key: string,
  fallback: T
): [T, (next: T | null | ((prev: T) => T | null)) => void] {
  const value = useSyncExternalStore(
    useCallback((notify) => subscribe(key, notify), [key]),
    () => {
      const stored = read<T | null>(key, fallback);
      return stored === null ? fallback : stored;
    },
    () => fallback
  );

  const setValue = useCallback(
    (next: T | null | ((prev: T) => T | null)) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T | null)(read<T | null>(key, fallback) ?? fallback)
          : next;
      write(key, resolved);
    },
    [key, fallback]
  );

  return [value, setValue];
}
