import type { ChatMessage } from "./chat-history";

const STEP_RE = /\b(vraag|begrip)\s+(\d+)\s+van\s+(?:de\s+)?(\d+)/gi;
const SCORE_RE = /(\d+)\s+van\s+de\s+(\d+)(\s+(?:vragen|begrippen|antwoorden))?\s+goed/gi;

export interface Progress {
  /** Aanwijzing voor de AI: welke stand hoort bij goed, welke bij fout, en wat daarna. */
  hint: string;
  /** Verbetert een verkeerd getelde stand in het antwoord. */
  fixScore: (text: string) => string;
}

/**
 * Waar staan we in de quiz of begrippenronde? Een taalmodel telt slecht over meerdere
 * berichten, dus de code rekent de nieuwe stand uit en controleert hem in het antwoord. Null als
 * Buffy's vorige bericht geen genummerde vraag was.
 */
export function readProgress(messages: readonly ChatMessage[]): Progress | null {
  const previous = messages.filter((m) => m.role === "assistant");
  const step = [...(previous[previous.length - 1]?.content ?? "").matchAll(STEP_RE)].pop();
  if (!step) return null;

  const label = step[1].toLowerCase() === "vraag" ? "Vraag" : "Begrip";
  const current = Number(step[2]);
  const total = Number(step[3]);
  if (current < 1 || total < current || total > 20) return null;

  // De laatste stand die Buffy noemde; bij vraag 1 is er nog geen
  const scores = previous.flatMap((m) => [...m.content.matchAll(SCORE_RE)]);
  const right = current === 1 ? 0 : Math.min(Number(scores.pop()?.[1] ?? 0), current - 1);

  const next = current === total
    ? `Dit was de laatste: noem dit de eindstand, sluit af en stel geen nieuwe vraag.`
    : `Ga daarna in hetzelfde bericht door met "${label} ${current + 1} van ${total}".`;
  const hint = `De leerling reageert op ${label.toLowerCase()} ${current} van ${total}. Is het antwoord goed, dan is de stand "${right + 1} van de ${current} goed"; anders "${right} van de ${current} goed" en geef je meteen het goede antwoord. ${next} Is dit geen antwoord maar een vraag of een zorgsignaal, reageer dan daarop.`;

  return {
    hint,
    // Er kan per antwoord hooguit één goed bij komen; "3 van de 3" na een fout is dus nooit waar
    fixScore: (text) =>
      text.replace(SCORE_RE, (_, count: string, __, noun = "") =>
        `${Math.min(Math.max(Number(count), right), right + 1)} van de ${current}${noun} goed`),
  };
}
