import { NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { AI_SETTINGS, isOverLimit, logUsage, requireApiKey } from "@/lib/ai-config";
import { AiUnavailableError, aiText, askAiJson, clip } from "@/lib/ai-json";
import {
  getClientIp, isCrossSiteRequest, isValidParagraphId, jsonError, readJsonBody,
} from "@/lib/api-helpers";
import {
  buildGradingInput, buildGradingPrompt, EMPTY_ANSWER_EVALUATION, GRADING_SCHEMA,
  isDontKnow, isEmptyAnswer, isFakeEvaluation, SCORES, type Evaluation,
} from "@/lib/grading";
import { getParagraphContext, type ParagraphContext } from "@/lib/paragraph-context";

export async function POST(req: NextRequest) {
  let apiKey: string;
  try { apiKey = requireApiKey(); } catch {
    return jsonError("AI is niet geconfigureerd.", 503);
  }

  if (isCrossSiteRequest(req)) return jsonError("Niet toegestaan.", 403);

  const body = await readJsonBody(req);
  const question = clip(body?.question, 500);
  const correctAnswer = clip(body?.correctAnswer, 1000);
  const studentAnswer = clip(body?.studentAnswer, 1000);
  const paragraphId = body && isValidParagraphId(body.paragraphId) ? body.paragraphId : null;

  if (!question || !correctAnswer || !studentAnswer) {
    return jsonError("Er ontbreekt een vraag of antwoord.", 400);
  }

  // Pas tellen als het verzoek klopt: een klas deelt één IP en één teller.
  if (isOverLimit(getClientIp(req), "evaluate")) {
    return jsonError("Te veel verzoeken. Wacht even.", 429);
  }

  // "...", "asdf" of een nagemaakte beoordeling: daar hoeft geen AI naar te kijken
  if (isEmptyAnswer(studentAnswer) || isFakeEvaluation(studentAnswer)) {
    return Response.json({ evaluation: EMPTY_ANSWER_EVALUATION });
  }

  // Lesstof erbij voor een eerlijker oordeel. Lukt het ophalen niet, dan beoordelen
  // we alleen op het voorbeeldantwoord in plaats van de leerling te laten wachten.
  let context: ParagraphContext | null = null;
  if (paragraphId) {
    try {
      context = await getParagraphContext(paragraphId);
    } catch {
      console.error("[evaluate-answer] lesstof ophalen mislukt");
    }
  }

  try {
    const parsed = await askAiJson({
      apiKey,
      name: "nakijken",
      schema: GRADING_SCHEMA,
      system: buildGradingPrompt(context),
      user: buildGradingInput(question, correctAnswer, studentAnswer),
      ...AI_SETTINGS.evaluate,
    });

    const aiScore = SCORES.find((s) => s === String(parsed?.score ?? "").trim().toLowerCase());
    const feedback = aiText(parsed?.feedback, 600);

    // Geen inhoud loggen: in het antwoord kan tekst van de leerling staan.
    if (!aiScore || !feedback) {
      console.error("[evaluate-answer] onbruikbaar AI-antwoord");
      return jsonError("Ik kon je antwoord nu niet nakijken. Probeer het opnieuw.", 502);
    }

    // Bij "weet ik niet" geeft de AI alleen de hint; de score staat vast.
    const score = isDontKnow(studentAnswer) ? "fout" : aiScore;
    const evaluation: Evaluation = {
      score,
      feedback,
      tip: score === "goed" ? "" : aiText(parsed?.tip, 400) ?? "",
      watGoed: score === "fout" ? undefined : aiText(parsed?.watGoed, 200) ?? undefined,
      watMist: score === "goed" ? undefined : aiText(parsed?.watMist, 200) ?? undefined,
    };

    // Fire-and-forget analytics
    logUsage(supabaseServer, {
      route: "evaluate",
      paragraph_id: paragraphId || "",
      score: evaluation.score,
    });

    return Response.json({ evaluation });
  } catch (err) {
    if (err instanceof AiUnavailableError) {
      console.error("[evaluate-answer] OpenRouter error:", err.status);
      return jsonError("AI is even niet beschikbaar.", 502);
    }
    console.error("[evaluate-answer] fout:", err instanceof Error ? err.name : "onbekend");
    return jsonError("Ik kon je antwoord nu niet nakijken. Probeer het opnieuw.", 502);
  }
}
