import { NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { AI_SETTINGS, isOverLimit, logUsage, requireApiKey } from "@/lib/ai-config";
import { AiUnavailableError, askAiJson, asData } from "@/lib/ai-json";
import {
  getClientIp, isCrossSiteRequest, isValidParagraphId, jsonError, readJsonBody,
} from "@/lib/api-helpers";
import { stripLinks } from "@/lib/links";
import { getParagraphContext, type ParagraphContext } from "@/lib/paragraph-context";
import {
  applyCheck, buildCheckInput, buildCheckPrompt, buildCheckSchema, buildQuestionPrompt,
  buildQuestionSchema, chooseAssignment, fitsLevel, QUESTION_TYPES, sanitizeQuestion,
  type Assignment, type GeneratedQuestion, type QuestionType,
} from "@/lib/question-maker";
import { getQuestions } from "@/lib/questions";
import { shuffle } from "@/lib/text-utils";

/** Afgekeurde vragen vangen we zelf op, zodat de leerling niet opnieuw hoeft te klikken. */
const MAX_ATTEMPTS = 3;

/** Eén vraag maken en laten controleren. Null: afgekeurd, probeer een andere. */
async function makeQuestion(
  apiKey: string,
  context: ParagraphContext,
  assignment: Assignment,
  previous: string[]
): Promise<GeneratedQuestion | null> {
  // Eerdere vragen komen uit de browser en horen daarom in het user-bericht, niet in de system prompt.
  const avoid = previous.length > 0
    ? `\n\nDeze vragen zijn al gesteld. Vraag iets anders:\n${previous.map((q) => `- ${asData(q)}`).join("\n")}`
    : "";
  const question = sanitizeQuestion(
    await askAiJson({
      apiKey,
      name: "oefenvraag",
      schema: buildQuestionSchema(assignment.type),
      system: buildQuestionPrompt(context, assignment),
      user: `Maak de vraag.${avoid}`,
      ...AI_SETTINGS.generate,
    }),
    assignment
  );
  if (!question) return null;

  return applyCheck(
    question,
    await askAiJson({
      apiKey,
      name: "controle",
      schema: buildCheckSchema(question.type),
      system: buildCheckPrompt(context, question.type),
      user: buildCheckInput(question),
      ...AI_SETTINGS.check,
    })
  );
}

export async function POST(req: NextRequest) {
  let apiKey: string;
  try { apiKey = requireApiKey(); } catch {
    return jsonError("AI is niet geconfigureerd.", 503);
  }

  if (isCrossSiteRequest(req)) return jsonError("Niet toegestaan.", 403);

  const body = await readJsonBody(req);
  const paragraphId = body && isValidParagraphId(body.paragraphId) ? body.paragraphId : null;
  const difficulty =
    typeof body?.difficulty === "number" && Number.isInteger(body.difficulty) &&
    body.difficulty >= 1 && body.difficulty <= 4
      ? body.difficulty
      : null;
  const questionType: QuestionType =
    QUESTION_TYPES.find((t) => t === body?.questionType) ?? "multiple-choice";
  const previousQuestions: string[] = Array.isArray(body?.previousQuestions)
    ? body.previousQuestions
        .slice(-5)
        .filter((q: unknown): q is string => typeof q === "string" && q.trim().length > 0)
        .map((q: string) => q.replace(/\s+/g, " ").slice(0, 150))
    : [];

  if (!paragraphId || !difficulty) {
    return jsonError("Kies eerst een niveau.", 400);
  }

  // Pas tellen als het verzoek klopt: een klas deelt één IP en één teller.
  const ip = getClientIp(req);
  if (isOverLimit(ip, "generate")) {
    return jsonError("Te veel verzoeken. Wacht even en probeer het opnieuw.", 429);
  }

  let context: ParagraphContext | null;
  let sameLevel: Awaited<ReturnType<typeof getQuestions>>;
  try {
    const [ctx, allQuestions] = await Promise.all([
      getParagraphContext(paragraphId),
      getQuestions(paragraphId),
    ]);
    context = ctx;
    sameLevel = allQuestions.filter((q) => q.difficulty === difficulty);
  } catch {
    console.error("[generate-question] lesstof ophalen mislukt");
    return jsonError("Ik kan de lesstof even niet ophalen. Probeer het zo nog een keer.", 503);
  }

  if (!context?.transcript) {
    return jsonError("Geen lesstof beschikbaar voor deze paragraaf.", 404);
  }

  const send = (question: GeneratedQuestion) => {
    // Fire-and-forget analytics
    logUsage(supabaseServer, {
      route: "generate",
      paragraph_id: paragraphId,
      difficulty,
      question_type: question.type,
    });
    return Response.json({ question });
  };

  try {
    /** Klopt inhoudelijk, maar is makkelijker of moeilijker dan gevraagd: beter dan geen vraag. */
    let spare: GeneratedQuestion | null = null;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      // Elke poging kost twee AI-aanroepen en telt dus mee. Is de limiet op, dan volgt hieronder een vraag zonder AI.
      if (attempt > 1 && isOverLimit(ip, "generate")) break;
      const assignment = chooseAssignment(context, sameLevel, difficulty, questionType, previousQuestions);
      const question = await makeQuestion(apiKey, context, assignment, previousQuestions);
      if (question && fitsLevel(question, difficulty)) return send(question);
      spare ??= question;
      console.warn(`[generate-question] vraag afgekeurd (poging ${attempt})`);
    }
    if (spare) return send(spare);

    // Niets bruikbaars: dan een vraag van de docent zelf, als die er is
    const own = sameLevel.filter((q) => q.type === questionType);
    if (own.length > 0) {
      const q = own[Math.floor(Math.random() * own.length)];
      return send({
        type: questionType,
        question: stripLinks(q.question),
        answer: q.answer,
        explanation: stripLinks(q.explanation),
        ...(questionType === "multiple-choice" ? { options: shuffle(q.options ?? []) } : {}),
      });
    }
    return jsonError("Die vraag ging even mis. Probeer het opnieuw.", 502);
  } catch (err) {
    if (err instanceof AiUnavailableError) {
      console.error("[generate-question] OpenRouter error:", err.status);
      return jsonError("AI is even niet beschikbaar. Probeer het straks opnieuw.", 502);
    }
    console.error("[generate-question] fout:", err instanceof Error ? err.name : "onbekend");
    return jsonError("Er ging iets mis bij het genereren. Probeer het opnieuw.", 502);
  }
}
