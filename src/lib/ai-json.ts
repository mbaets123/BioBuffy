import {
  AI_MODEL, AI_TIMEOUT_MS, OPENROUTER_URL, openRouterHeaders, parseAiJson, PROVIDER_PRIVACY,
} from "./ai-config";

import { stripLinks } from "./links";

type JsonSchema = Record<string, unknown>;

export const STRING = { type: "string" } as const;
export const BOOLEAN = { type: "boolean" } as const;

/** Object-schema waarin elk veld verplicht is. De volgorde telt: het model vult van boven naar beneden in. */
export function objectSchema(properties: Record<string, JsonSchema>): JsonSchema {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}

/** Fout van OpenRouter zelf (storing, limiet), dus niet een onbruikbaar antwoord. */
export class AiUnavailableError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`OpenRouter ${status}`);
    this.status = status;
    this.name = "AiUnavailableError";
  }
}

/** Vraagt de AI om JSON in een vaste vorm. Geeft null als het antwoord geen bruikbare JSON is. */
export async function askAiJson(options: {
  apiKey: string;
  system: string;
  user: string;
  name: string;
  schema: JsonSchema;
  temperature: number;
  max_tokens: number;
  reasoning?: { effort: "minimal" | "low" };
}): Promise<Record<string, unknown> | null> {
  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: openRouterHeaders(options.apiKey),
    signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    body: JSON.stringify({
      model: AI_MODEL,
      temperature: options.temperature,
      max_tokens: options.max_tokens,
      ...(options.reasoning ? { reasoning: options.reasoning } : {}),
      provider: PROVIDER_PRIVACY,
      response_format: {
        type: "json_schema",
        json_schema: { name: options.name, strict: true, schema: options.schema },
      },
      messages: [
        { role: "system", content: options.system },
        { role: "user", content: options.user },
      ],
    }),
  });
  if (!response.ok) throw new AiUnavailableError(response.status);

  const data = await response.json();
  const content: unknown = data.choices?.[0]?.message?.content;
  return typeof content === "string" ? parseAiJson(content) : null;
}

/**
 * Tekst van een leerling gaat tussen tags in het bericht. Zonder eigen < en > kan die tekst
 * de tag niet zelf sluiten en zich voordoen als instructie.
 */
export function asData(text: string): string {
  return text.replace(/</g, "‹").replace(/>/g, "›");
}

/** Tekst uit de browser: bijsnijden en begrenzen. */
export function clip(value: unknown, max: number): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

/** Tekst van de AI die de leerling te zien krijgt: ook zonder links (zie links.ts). */
export function aiText(value: unknown, max: number): string | null {
  return typeof value === "string" ? clip(stripLinks(value), max) : null;
}
