/** Laat Buffy een open antwoord nakijken (POST /api/evaluate-answer). */

export type Score = "goed" | "deels" | "fout";

export interface Evaluation {
  score: Score;
  feedback: string;
  tip?: string;
}

export type EvaluateResult =
  | { ok: true; evaluation: Evaluation }
  /** busy = te veel verzoeken (429), het helpt om even te wachten */
  | { ok: false; reason: "busy" | "failed" };

/** Zoveel tekens leest de server van een antwoord. */
export const MAX_ANSWER_LENGTH = 1000;

const SCORES: readonly string[] = ["goed", "deels", "fout"];

export async function evaluateAnswer(
  input: { question: string; correctAnswer: string; studentAnswer: string; paragraphId: string },
  signal?: AbortSignal
): Promise<EvaluateResult> {
  try {
    const res = await fetch("/api/evaluate-answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal,
    });
    if (!res.ok) return { ok: false, reason: res.status === 429 ? "busy" : "failed" };
    const evaluation = (await res.json())?.evaluation;
    if (!SCORES.includes(evaluation?.score) || typeof evaluation.feedback !== "string") {
      return { ok: false, reason: "failed" };
    }
    // De AI zet soms *nadruk* in de tekst; die tonen we als gewone tekst
    const plain = (text: unknown) => (typeof text === "string" ? text.replace(/\*+/g, "") : "");
    return {
      ok: true,
      evaluation: { ...evaluation, feedback: plain(evaluation.feedback), tip: plain(evaluation.tip) },
    };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
