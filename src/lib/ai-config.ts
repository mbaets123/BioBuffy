/**
 * Shared AI configuration for all API routes.
 * Change model or parameters in one place.
 */

import { isRateLimited } from "./rate-limit";

/** Alleen lokaal te vervangen, om modellen te vergelijken met scripts/eval. In productie telt dit niet. */
const EVAL_MODEL = process.env.NODE_ENV === "production" ? undefined : process.env.EVAL_AI_MODEL;

/** Het model wisselen is alleen deze regel. */
export const AI_MODEL = EVAL_MODEL || "google/gemini-3.5-flash-lite";

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

/** Na zoveel ms geven we een niet-streamend AI-verzoek op, zodat een leerling niet eindeloos wacht. */
export const AI_TIMEOUT_MS = 30_000;

/** Een heel chatantwoord duurt normaal een paar seconden; daarna hangt er iets. */
export const CHAT_TIMEOUT_MS = 60_000;

export const AI_SETTINGS = {
  // "minimal" = zo min mogelijk nadenken, anders wacht de leerling op het eerste woord
  chat: { temperature: 0.6, max_tokens: 1000, reasoning: { effort: "minimal" } },
  // Kort laten nadenken: de denkstappen tellen mee in max_tokens
  generate: { temperature: 0.8, max_tokens: 2000, reasoning: { effort: "low" } },
  // Nakijken en controleren moeten elke keer hetzelfde oordeel geven
  check: { temperature: 0, max_tokens: 1500, reasoning: { effort: "low" } },
  evaluate: { temperature: 0, max_tokens: 1000, reasoning: { effort: "minimal" } },
} as const;

/**
 * Alleen aanbieders die berichten niet bewaren en er niet op trainen: leerlingen kunnen
 * ondanks de waarschuwing toch iets persoonlijks typen.
 */
export const PROVIDER_PRIVACY = { data_collection: "deny", zdr: true } as const;

/** Max characters of transcript to include in prompts. De langste les is ± 3300 tekens. */
export const TRANSCRIPT_LIMIT = 4000;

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
