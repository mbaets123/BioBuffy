/**
 * Eenvoudige rate limiter in het geheugen van de serverinstantie.
 *
 * Let op wat dit wel en niet doet:
 * - Elke Vercel-instantie heeft een eigen teller, en na een koude start is hij leeg.
 *   Dit remt dus toevallig of onhandig gebruik, maar houdt geen gerichte aanval tegen.
 * - De echte bescherming tegen een leeggetrokken AI-tegoed is de bestedingslimiet
 *   op de OpenRouter-key. Voor een harde limiet is gedeelde opslag nodig (bv. Upstash).
 * - Een IP is geen persoon: een hele klas op het schoolnetwerk deelt er één.
 *   De limieten in ai-config.ts zijn daarom op een klas afgestemd, niet op één leerling.
 */

const buckets = new Map<string, Map<string, { count: number; resetAt: number }>>();

/** Pas opruimen als een bucket echt groot wordt, niet bij elk verzoek. */
const CLEANUP_THRESHOLD = 5_000;

export function isRateLimited(
  ip: string,
  bucket: string,
  limit: number,
  windowMs: number
): boolean {
  let map = buckets.get(bucket);
  if (!map) {
    map = new Map();
    buckets.set(bucket, map);
  }

  const now = Date.now();

  if (map.size > CLEANUP_THRESHOLD) {
    for (const [key, entry] of map) {
      if (now > entry.resetAt) map.delete(key);
    }
  }

  const entry = map.get(ip);
  if (!entry || now > entry.resetAt) {
    map.set(ip, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count++;
  // Precies `limit` verzoeken per venster zijn toegestaan; het volgende wordt geweigerd.
  return entry.count > limit;
}
