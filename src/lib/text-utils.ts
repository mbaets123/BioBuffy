/**
 * Shared text utilities for answer comparison in questions.
 */

export function normalize(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/^(de|het|een)\s+/i, "")
    .replace(/\s+/g, " ")
    .replace(/[.,!?;:'"()-]/g, "");
}

export function levenshtein(a: string, b: string): number {
  const m = a.length,
    n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
  return dp[m][n];
}

/** Twee buurletters omgewisseld, zoals "celkren" voor "celkern". */
function isAdjacentSwap(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const i = [...a].findIndex((ch, idx) => ch !== b[idx]);
  return (
    i >= 0 &&
    i < a.length - 1 &&
    a[i] === b[i + 1] &&
    a[i + 1] === b[i] &&
    a.slice(i + 2) === b.slice(i + 2)
  );
}

/**
 * Staat een typfout toe, maar alleen waar dat geen ander begrip oplevert.
 *
 * - Korte antwoorden (t/m 4 letters) en antwoorden met een cijfer moeten exact kloppen:
 *   "oor" is geen typfout van "oog" en "RNA" geen typfout van "DNA".
 * - Middellange antwoorden (5-8 letters) mogen één letter te veel of te weinig hebben,
 *   of twee omgewisselde letters. Een vervangen letter telt niet als typfout, want dat
 *   maakt van "bloed" een "bloem".
 * - Lange antwoorden mogen twee fouten bevatten.
 */
export function isCloseEnough(student: string, correct: string): boolean {
  const s = normalize(student);
  const c = normalize(correct);
  if (s === c) return true;
  if (!s || c.length <= 4 || /\d/.test(c)) return false;
  if (c.length <= 8) {
    if (isAdjacentSwap(s, c)) return true;
    return Math.abs(s.length - c.length) === 1 && levenshtein(s, c) === 1;
  }
  return levenshtein(s, c) <= 2;
}

/** Eerlijk schudden (Fisher–Yates). `sort(() => Math.random() - 0.5)` geeft een scheve verdeling. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Toevalsgenerator die bij dezelfde `seed` altijd dezelfde reeks geeft (FNV-1a en mulberry32).
 * Voor `shuffle` in een component die ook op de server rendert: met Math.random zouden server
 * en browser een andere volgorde tonen.
 */
export function seededRandom(seed: string): () => number {
  let state = 2166136261;
  for (const ch of seed) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
