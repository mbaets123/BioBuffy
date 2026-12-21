import type { NextRequest } from "next/server";

/** Paragraaf-id's zien eruit als "5-1"; ruim genoeg voor extra paragrafen. */
const PARAGRAPH_ID_RE = /^[A-Za-z0-9_-]{1,20}$/;

/** Een request-body van een leerling is klein; alles daarboven is geen normaal gebruik. */
export const MAX_BODY_BYTES = 32_000;

/**
 * De browser stuurt 20 berichten mee, waarvan 10 van Buffy (max_tokens 1000, ± 4 kB). Dat past
 * hier altijd in; chat-history.ts kapt daarna af op wat er echt naar de AI gaat.
 */
export const MAX_CHAT_BODY_BYTES = 64_000;

export function isValidParagraphId(value: unknown): value is string {
  return typeof value === "string" && PARAGRAPH_ID_RE.test(value);
}

/**
 * IP van de bezoeker. Op Vercel is `x-vercel-forwarded-for` de betrouwbare header:
 * `x-forwarded-for` kan door een proxy vóór Vercel (of de client zelf) gezet zijn.
 */
export function getClientIp(req: NextRequest): string {
  const header =
    req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-forwarded-for");
  return header?.split(",")[0]?.trim() || "unknown";
}

/**
 * Weigert verzoeken die aantoonbaar van een andere website komen.
 * Dit is hygiëne, geen beveiliging: een script kan de Origin-header vervalsen.
 * Een ontbrekende header laten we door, zodat een leerling nooit onterecht vastloopt.
 */
export function isCrossSiteRequest(req: NextRequest): boolean {
  if (req.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

/**
 * Leest de JSON-body. Geeft null bij een te grote, lege of ongeldige body. De grootte telt in
 * bytes en tijdens het lezen: een verzoek zonder content-length wordt zo ook op tijd gestopt.
 */
export async function readJsonBody(
  req: NextRequest,
  maxBytes: number = MAX_BODY_BYTES
): Promise<Record<string, unknown> | null> {
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > maxBytes || !req.body) return null;
  try {
    const reader = req.body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    const parsed: unknown = JSON.parse(text + decoder.decode());
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}
