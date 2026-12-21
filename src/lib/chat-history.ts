export type ChatMessage = { role: "user" | "assistant"; content: string };

export const MAX_USER_MESSAGE_LENGTH = 500;
/** Een rap of opa-uitleg is langer; daarvan is het begin en het eind genoeg als geheugen. */
const MAX_ASSISTANT_MESSAGE_LENGTH = 1500;
const MAX_MESSAGES = 20;
/** Wat er per bericht naar de AI gaat is hiermee begrensd, hoe lang het gesprek ook is. */
const MAX_HISTORY_BYTES = 12_000;

const byteLength = (text: string) => new TextEncoder().encode(text).length;

/** Bewaart begin en eind: de quizvraag waar de leerling op antwoordt staat onderaan. */
function shorten(text: string): string {
  if (text.length <= MAX_ASSISTANT_MESSAGE_LENGTH) return text;
  const half = Math.floor(MAX_ASSISTANT_MESSAGE_LENGTH / 2) - 2;
  return `${text.slice(0, half)} … ${text.slice(-half)}`;
}

/**
 * De geschiedenis komt van de browser: controleren en inkorten, oudste berichten eerst weg.
 * Zo loopt een lang gesprek nooit vast op een limiet.
 */
export function sanitizeMessages(raw: unknown): ChatMessage[] | "te lang" | null {
  if (!Array.isArray(raw)) return null;
  const last = raw[raw.length - 1];
  if (last?.role !== "user" || typeof last.content !== "string" || !last.content.trim()) return null;
  if (last.content.length > MAX_USER_MESSAGE_LENGTH) return "te lang";

  const result: ChatMessage[] = [];
  let bytes = 0;
  for (const m of raw.slice(-MAX_MESSAGES).reverse()) {
    if (!m || typeof m.content !== "string" || !m.content.trim()) continue;
    if (m.role !== "user" && m.role !== "assistant") continue;
    const content: string =
      m.role === "user" ? m.content.slice(0, MAX_USER_MESSAGE_LENGTH) : shorten(m.content);
    bytes += byteLength(content);
    if (bytes > MAX_HISTORY_BYTES) break;
    result.unshift({ role: m.role, content });
  }
  return result;
}
