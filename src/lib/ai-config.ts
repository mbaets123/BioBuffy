/**
 * Shared AI configuration for all API routes.
 * Change model or parameters in one place.
 */

import { isRateLimited } from "./rate-limit";

export const AI_MODEL = "google/gemini-3.5-flash-lite";

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

/** Na zoveel ms geven we een niet-streamend AI-verzoek op, zodat een leerling niet eindeloos wacht. */
export const AI_TIMEOUT_MS = 30_000;

export const AI_SETTINGS = {
  chat: { temperature: 0.9, max_tokens: 1000 },
  generate: { temperature: 0.85, max_tokens: 700 },
  evaluate: { temperature: 0.3, max_tokens: 300 },
} as const;

/** Max characters of transcript to include in prompts */
export const TRANSCRIPT_LIMIT = 3000;

/**
 * Limieten per IP-adres. Een schoolnetwerk is één IP, dus dit is afgestemd op een
 * klas van ±30 leerlingen die tegelijk werkt, niet op één leerling. Zie rate-limit.ts
 * voor wat deze limiet wel en niet tegenhoudt.
 */
export const RATE_LIMITS = {
  chat: { perMinute: 90, perDay: 3000 },
  generate: { perMinute: 60, perDay: 2000 },
  // Ruimste limiet: een oefentoets bestaat voor een groot deel uit open vragen, en een
  // klas die samen een toets maakt levert die allemaal rond hetzelfde moment in.
  evaluate: { perMinute: 300, perDay: 6000 },
} as const;

export type AiRoute = keyof typeof RATE_LIMITS;

export function isOverLimit(ip: string, route: AiRoute): boolean {
  const { perMinute, perDay } = RATE_LIMITS[route];
  return (
    isRateLimited(ip, `${route}:minute`, perMinute, 60_000) ||
    isRateLimited(ip, `${route}:day`, perDay, 86_400_000)
  );
}

/** Throws early if the API key is missing */
export function requireApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }
  return key;
}

export function openRouterHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
}

/** Haalt het JSON-object uit een AI-antwoord, ook als er ```json-fences omheen staan. */
export function parseAiJson(content: string): Record<string, unknown> | null {
  const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  try {
    const parsed: unknown = JSON.parse(match ? match[0] : cleaned);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Fire-and-forget usage logging — never blocks the response */
export function logUsage(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  data: {
    route: AiRoute;
    paragraph_id: string;
    difficulty?: number;
    question_type?: string;
    score?: string;
  }
): void {
  Promise.resolve(supabase.from("ai_usage").insert(data)).catch(() => {/* silent */});
}
