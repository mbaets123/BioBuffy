"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * State die in localStorage bewaard blijft (voortgang, chat, een lopende toets).
 *
 * Via useSyncExternalStore in plaats van "lezen in useEffect en dan setState":
 * de server en de eerste client-render zien allebei de fallback, daarna pas de
 * opgeslagen waarde. Zo ontstaat er geen hydration-verschil.
 */

/**
 * "local" blijft staan tot de leerling het wist. "session" verdwijnt als het tabblad dichtgaat;
 * dat gebruikt de chat, omdat op een schoolcomputer de volgende leerling anders kan meelezen.
 */
export type StorageKind = "local" | "session";

function storage(kind: StorageKind): Storage {
  return kind === "session" ? sessionStorage : localStorage;
}

type Entry = { raw: string | null; value: unknown; memoryOnly: boolean };

const cache = new Map<string, Entry>();
const listeners = new Map<string, Set<() => void>>();

/** Leest één sleutel. Dezelfde inhoud geeft steeds dezelfde referentie terug. */
export function readStored<T>(key: string, fallback: T, kind: StorageKind = "local"): T {
  const hit = cache.get(key);
  // Lukte opslaan niet (opslag vol of geblokkeerd), dan blijft de waarde in het geheugen leidend.
  if (hit?.memoryOnly) return hit.value as T;

  let raw: string | null = null;
  try {
    raw = storage(kind).getItem(key);
  } catch {
    /* opslag niet beschikbaar */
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

/** Schrijft één sleutel en waarschuwt alles wat hem leest. `null` wist de sleutel. */
export function writeStored<T>(key: string, value: T | null, kind: StorageKind = "local"): void {
  const raw = value === null ? null : JSON.stringify(value);
  let memoryOnly = false;
  try {
    if (raw === null) storage(kind).removeItem(key);
    else storage(kind).setItem(key, raw);
  } catch {
    memoryOnly = true;
  }
  cache.set(key, { raw, value, memoryOnly });
  listeners.get(key)?.forEach((notify) => notify());
}

/** Wist elke sleutel die met een van deze woorden begint, in beide soorten opslag. */
export function clearStored(prefixes: string[], kinds: StorageKind[] = ["local", "session"]): void {
  for (const kind of kinds) {
    try {
      for (const key of Object.keys(storage(kind))) {
        if (prefixes.some((prefix) => key.startsWith(prefix))) writeStored(key, null, kind);
      }
    } catch {
      /* opslag niet beschikbaar: dan staat er ook niets */
    }
  }
}

export function subscribeStored(key: string, notify: () => void): () => void {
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
  fallback: T,
  kind: StorageKind = "local"
): [T, (next: T | null | ((prev: T) => T | null)) => void] {
  const value = useSyncExternalStore(
    useCallback((notify) => subscribeStored(key, notify), [key]),
    () => {
      const stored = readStored<T | null>(key, fallback, kind);
      return stored === null ? fallback : stored;
    },
    () => fallback
  );

  const setValue = useCallback(
    (next: T | null | ((prev: T) => T | null)) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T | null)(readStored<T | null>(key, fallback, kind) ?? fallback)
          : next;
      writeStored(key, resolved, kind);
    },
    [key, fallback, kind]
  );

  return [value, setValue];
}
