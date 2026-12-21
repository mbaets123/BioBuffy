import { createLinkFilter } from "./links";

/**
 * Zet de stream van OpenRouter om naar wat de browser nodig heeft: alleen de tekst.
 * Model, aanbieder, kosten en foutdetails blijven op de server. De vorm blijft
 * `data: {"choices":[{"delta":{"content":"…"}}]}` en eindigt met `data: [DONE]`.
 *
 * Breekt OpenRouter halverwege af, dan houdt de leerling wat er al stond. Stopt de leerling
 * zelf, dan stopt cancel() ook het verzoek aan OpenRouter.
 */
export function toClientStream(
  upstream: ReadableStream<Uint8Array>,
  fix?: (text: string) => string
): ReadableStream<Uint8Array> {
  const reader = upstream.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const links = createLinkFilter(fix);
  let buffer = "";

  const line = (text: string) =>
    encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`);

  /** Tekst uit één SSE-regel; null betekent: hier stopt het. */
  function read(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed.startsWith("data:")) return "";
    const data = trimmed.slice(5).trim();
    if (data === "[DONE]") return null;
    try {
      const parsed = JSON.parse(data);
      if (parsed.error) {
        console.error("[chat] stream afgebroken door OpenRouter:", parsed.error.code ?? "onbekend");
        return null;
      }
      const content: unknown = parsed.choices?.[0]?.delta?.content;
      return typeof content === "string" ? content : "";
    } catch {
      return ""; // keep-alive commentaar
    }
  }

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const finish = () => {
        const rest = links.flush();
        if (rest) controller.enqueue(line(rest));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      };
      try {
        // Doorlezen tot er iets te sturen is, anders vraagt de browser niet opnieuw
        for (;;) {
          const { done, value } = await reader.read();
          buffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          let text = "";
          let stop = done;
          for (const raw of lines) {
            const part = read(raw);
            if (part === null) { stop = true; break; }
            text += part;
          }
          const ready = text ? links.push(text) : "";
          if (ready) controller.enqueue(line(ready));
          if (stop) {
            finish();
            if (!done) reader.cancel().catch(() => {});
            return;
          }
          if (ready) return;
        }
      } catch (err) {
        if (!(err instanceof Error && err.name === "AbortError")) {
          console.error("[chat] stream fout:", err instanceof Error ? err.name : "onbekend");
        }
        try { finish(); } catch { /* de browser is al weg */ }
      }
    },
    cancel() {
      return reader.cancel().catch(() => {});
    },
  });
}
