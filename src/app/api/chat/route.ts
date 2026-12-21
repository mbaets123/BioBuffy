import { NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import {
  AI_MODEL, AI_SETTINGS, CHAT_TIMEOUT_MS, OPENROUTER_URL, PROVIDER_PRIVACY,
  isOverLimit, logUsage, openRouterHeaders, requireApiKey,
} from "@/lib/ai-config";
import {
  getClientIp, isCrossSiteRequest, isValidParagraphId, jsonError, MAX_CHAT_BODY_BYTES, readJsonBody,
} from "@/lib/api-helpers";
import { buildChatPrompt, withReminder } from "@/lib/buffy-prompt";
import { MAX_USER_MESSAGE_LENGTH, sanitizeMessages } from "@/lib/chat-history";
import { readProgress } from "@/lib/chat-progress";
import { toClientStream } from "@/lib/chat-stream";
import { getParagraphContext, type ParagraphContext } from "@/lib/paragraph-context";

export async function POST(req: NextRequest) {
  let apiKey: string;
  try { apiKey = requireApiKey(); } catch {
    return jsonError("AI is niet geconfigureerd.", 503);
  }

  if (isCrossSiteRequest(req)) return jsonError("Niet toegestaan.", 403);

  const body = await readJsonBody(req, MAX_CHAT_BODY_BYTES);
  const paragraphId = body && isValidParagraphId(body.paragraphId) ? body.paragraphId : null;
  const messages = body ? sanitizeMessages(body.messages) : null;

  if (messages === "te lang") {
    return jsonError(`Dat bericht is te lang voor mij. Maak het korter dan ${MAX_USER_MESSAGE_LENGTH} tekens 🦬`, 400);
  }
  if (!paragraphId || !messages) {
    return jsonError("Dat bericht kon ik niet lezen. Probeer het opnieuw.", 400);
  }

  // Pas tellen als het verzoek klopt: een klas deelt één IP en één teller.
  if (isOverLimit(getClientIp(req), "chat")) {
    return jsonError("Je stuurt te veel berichten. Wacht 1 minuutje en probeer het dan opnieuw 🦬", 429);
  }

  let context: ParagraphContext | null;
  try {
    context = await getParagraphContext(paragraphId);
  } catch {
    console.error("[chat] lesstof ophalen mislukt");
    return jsonError("Ik kan de lesstof even niet ophalen. Probeer het zo nog een keer 🦬", 503);
  }

  if (!context?.transcript) {
    return jsonError("Voor deze paragraaf heb ik nog geen lesstof, dus ik kan je hier nog niet helpen.", 404);
  }

  const last = messages[messages.length - 1];
  const progress = readProgress(messages);
  let response: Response;
  try {
    response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: openRouterHeaders(apiKey),
      // Stopt de leerling of sluit hij de pagina, dan stopt de AI ook met schrijven.
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(CHAT_TIMEOUT_MS)]),
      body: JSON.stringify({
        model: AI_MODEL,
        stream: true,
        ...AI_SETTINGS.chat,
        provider: PROVIDER_PRIVACY,
        messages: [
          { role: "system", content: buildChatPrompt(context) },
          ...messages.slice(0, -1),
          { role: "user", content: withReminder(last.content, context.title, progress?.hint ?? null) },
        ],
      }),
    });
  } catch {
    return jsonError("AI is even niet beschikbaar. Probeer het straks opnieuw.", 502);
  }

  if (!response.ok || !response.body) {
    console.error("[chat] OpenRouter error:", response.status);
    return jsonError("AI is even niet beschikbaar. Probeer het straks opnieuw.", 502);
  }

  // Fire-and-forget analytics
  logUsage(supabaseServer, { route: "chat", paragraph_id: paragraphId });

  return new Response(toClientStream(response.body, progress?.fixScore), {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
