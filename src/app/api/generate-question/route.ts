import { NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import {
  AI_MODEL, AI_SETTINGS, AI_TIMEOUT_MS, OPENROUTER_URL, TRANSCRIPT_LIMIT,
  isOverLimit, logUsage, openRouterHeaders, parseAiJson, requireApiKey,
} from "@/lib/ai-config";
import {
  getClientIp, isCrossSiteRequest, isValidParagraphId, jsonError, readJsonBody,
} from "@/lib/api-helpers";
import {
  formatConcepts, formatGoals, getParagraphContext, type ParagraphContext,
} from "@/lib/paragraph-context";
import { getQuestions } from "@/lib/questions";
import { shuffle } from "@/lib/text-utils";

const QUESTION_TYPES = ["multiple-choice", "open", "fill-in"] as const;
type QuestionType = (typeof QUESTION_TYPES)[number];

interface SourceQuestion {
  question: string;
  answer: string;
  options?: string[];
}

interface GeneratedQuestion {
  type: QuestionType;
  question: string;
  options?: string[];
  answer: string;
  explanation: string;
  feedbackCorrect?: string;
  feedbackWrong?: string;
}

/** Eén mislukte poging vangen we zelf op, zodat de leerling niet opnieuw hoeft te klikken. */
const MAX_ATTEMPTS = 2;

function text(value: unknown, max: number): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

/**
 * Controleert het AI-antwoord en geeft alleen de velden terug die de client verwacht.
 * Geeft null als de vraag niet betrouwbaar na te kijken is — liever geen vraag dan een
 * vraag waarbij het "goede" antwoord niet klopt.
 */
function sanitizeQuestion(raw: Record<string, unknown> | null): GeneratedQuestion | null {
  if (!raw) return null;
  const type = QUESTION_TYPES.find((t) => t === raw.type);
  const question = text(raw.question, 800);
  const answer = text(raw.answer, 800);
  const explanation = text(raw.explanation, 1200);
  if (!type || !question || !answer || !explanation) return null;

  const result: GeneratedQuestion = {
    type,
    question,
    answer,
    explanation,
    feedbackCorrect: text(raw.feedbackCorrect, 200) ?? undefined,
    feedbackWrong: text(raw.feedbackWrong, 200) ?? undefined,
  };

  if (type === "multiple-choice") {
    if (!Array.isArray(raw.options)) return null;
    const norm = (s: string) => s.trim().toLowerCase();
    const options: string[] = [];
    for (const o of raw.options) {
      const option = text(o, 200);
      if (option && !options.some((existing) => norm(existing) === norm(option))) options.push(option);
    }
    if (options.length < 3) return null;

    const wanted = norm(answer);
    let match = options.find((o) => norm(o) === wanted);
    if (!match) {
      // "B. Celkern" of "De celkern." → alleen accepteren als precies één optie past
      const candidates = options.filter((o) => wanted.includes(norm(o)) || norm(o).includes(wanted));
      if (candidates.length === 1) match = candidates[0];
    }
    if (!match) return null;
    result.answer = match;
    // Het model zet het goede antwoord bijna altijd vooraan: schudden, anders is het altijd "A"
    result.options = shuffle(options);
  }

  return result;
}

function buildSystemPrompt(
  context: ParagraphContext,
  difficulty: number,
  questionType: QuestionType,
  sourceQuestion: SourceQuestion | null
): string {
  const difficultyBlocks: Record<number, string> = {
    1: `NIVEAU 1 — REPRODUCTIE (Je herhaalt wat je hebt geleerd)
De leerling hoeft alleen feiten, definities of kenmerken te herinneren die letterlijk in de lesstof staan.
KENMERKEN: directe kennisvragen, herkenning, benoemen, opsommen.
VOORBEELD: "Wat is de functie van het celmembraan?" of "Noem twee kenmerken van zoogdieren."
NIET DOEN: situaties schetsen of de leerling laten redeneren — dat is niveau 2+.`,

    2: `NIVEAU 2 — TOEPASSING 1 (Je gebruikt de stof in een bekende situatie)
De leerling past geleerde kennis toe in een situatie die lijkt op wat in de les is behandeld.
KENMERKEN: herkenbare context, bekende voorbeelden, toepassen van een geleerde regel.
VOORBEELD: "In de les leerde je dat planten zonlicht nodig hebben voor fotosynthese. Een plant staat op de vensterbank in het zonlicht. Wat maakt deze plant met behulp van zonlicht?"
NIET DOEN: volledig nieuwe situaties bedenken — dat is niveau 3.`,

    3: `NIVEAU 3 — TOEPASSING 2 (Je gebruikt de stof in een nieuwe situatie)
De leerling past kennis toe in een situatie die NIET in de les is behandeld — een nieuw voorbeeld, een ander organisme, een andere context.
KENMERKEN: onbekende context, transfer van kennis, nieuw scenario.
VOORBEELD: "Een duiker ziet diep in de oceaan een vis die licht geeft in het donker. Welk biologisch verschijnsel is dit een voorbeeld van?"
NIET DOEN: alleen feiten vragen (dat is niveau 1) of vragen om verbanden te leggen tussen meerdere concepten (dat is niveau 4).`,

    4: `NIVEAU 4 — INZICHT (Je moet zelf verbanden leggen en nadenken)
De leerling moet ZELF verbanden leggen tussen meerdere concepten, redeneren over oorzaak-gevolg, of kritisch nadenken.
Plaats de vraag in een van deze contexten (ZONDER de context expliciet te benoemen):
- Leefwereldcontext: situatie uit het dagelijks leven van een tiener
- Beroepscontext: situatie vanuit een beroep (arts, boer, dierenarts, laborant, etc.)
- Wetenschappelijke context: een onderzoek, experiment of wetenschappelijke waarneming
KENMERKEN: verbanden leggen, redeneren, vergelijken, verklaren waarom, oorzaak-gevolg.
VOORBEELD: "Een boer merkt dat zijn gewassen minder goed groeien sinds hij een kas heeft gebouwd met groen glas. Verklaar met je kennis over fotosynthese waarom dit kan gebeuren."
NIET DOEN: simpele feitenvragen of directe toepassing — de leerling moet echt nadenken en meerdere begrippen combineren.`,
  };

  const explanationLength = difficulty >= 3
    ? "De uitleg moet helder en leerzaam zijn (3-5 zinnen). Leg het verband uit dat de leerling moest zien."
    : "De uitleg moet kort, helder en leerzaam zijn (2-3 zinnen).";

  const sourceBlock = sourceQuestion
    ? `BASISVRAAG (gebruik dit als inhoudelijke basis, maar maak een VARIATIE):
Vraag: "${sourceQuestion.question}"
Antwoord: "${sourceQuestion.answer}"${sourceQuestion.options ? `\nOpties: ${JSON.stringify(sourceQuestion.options)}` : ""}

VARIATIE-INSTRUCTIES:
- Gebruik hetzelfde leerdoel en hetzelfde biologische concept als de basisvraag
- Verander de context: gebruik een andere naam, situatie, locatie of invalshoek
- Bij multiple-choice: verzin nieuwe foute opties, verander de volgorde van de opties
- Bij open: vraag naar hetzelfde concept maar formuleer de vraag anders
- De variatie moet DUIDELIJK anders zijn dan de basisvraag, maar over exact hetzelfde gaan`
    : `OPDRACHT: Genereer een vraag op basis van de lesstof hieronder.`;

  const systemPrompt = `Je bent een biologiedocent die oefenvragen maakt voor vmbo t - havo leerjaar 1.

${sourceBlock}

NIVEAU:
${difficultyBlocks[difficulty]}

PARAGRAAF: "${context.title}"

LEERDOELEN:
${formatGoals(context.goals)}

KERNBEGRIPPEN:
${formatConcepts(context.concepts)}

TRANSCRIPT (samenvatting lesstof):
${context.transcript.slice(0, TRANSCRIPT_LIMIT)}

REGELS:
- De vraag MOET gebaseerd zijn op de lesstof en (indien aanwezig) de basisvraag
- Maak een vraag van type "${questionType}"
- Houd je STRIKT aan het beschreven niveau. Een niveau 1 vraag mag NOOIT een situatieschets bevatten. Een niveau 4 vraag MOET de leerling laten redeneren over verbanden.
- Bij multiple-choice: geef precies 4 KORTE opties (max 15 woorden per optie), waarvan 1 correct. Baseer de foute opties op veelgemaakte fouten en misconcepties van leerlingen. Gebruik GEEN "A.", "B." etc. Het "answer" veld moet EXACT overeenkomen met een van de opties.
- Bij fill-in: maak een zin met ... (drie puntjes) waar het antwoord moet komen. Het antwoord moet 1-3 woorden zijn. Geef in het "answer" veld het meest gangbare woord (zonder lidwoord).
- Bij open: stel een vraag waar de leerling in eigen woorden moet antwoorden. Geef een volledig voorbeeldantwoord in het "answer" veld.
- ${explanationLength}
- De feedback moet persoonlijk en bemoedigend zijn, chill maar niet overdreven met straattaal. Max 1 straattaalwoord per feedback.

ANTWOORD UITSLUITEND in dit exacte JSON format, zonder markdown codeblocks, op 1 regel:

Voor multiple-choice:
{"type":"multiple-choice","question":"Vraag hier","options":["optie 1","optie 2","optie 3","optie 4"],"answer":"optie 1","explanation":"Uitleg hier","feedbackCorrect":"Goed zo!","feedbackWrong":"Bijna!"}

Voor fill-in:
{"type":"fill-in","question":"Zin met ... erin","answer":"antwoord","explanation":"Uitleg hier","feedbackCorrect":"Goed zo!","feedbackWrong":"Bijna!"}

Voor open:
{"type":"open","question":"Open vraag hier","answer":"Voorbeeldantwoord hier","explanation":"Uitleg hier","feedbackCorrect":"Goed zo!","feedbackWrong":"Bijna!"}`;

  return systemPrompt;
}

export async function POST(req: NextRequest) {
  let apiKey: string;
  try { apiKey = requireApiKey(); } catch {
    return jsonError("AI is niet geconfigureerd.", 503);
  }

  if (isCrossSiteRequest(req)) return jsonError("Niet toegestaan.", 403);

  if (isOverLimit(getClientIp(req), "generate")) {
    return jsonError("Te veel verzoeken. Wacht even en probeer het opnieuw.", 429);
  }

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

  let context: ParagraphContext | null;
  let sourceQuestion: SourceQuestion | null = null;
  try {
    const [ctx, allQuestions] = await Promise.all([
      getParagraphContext(paragraphId),
      getQuestions(paragraphId),
    ]);
    context = ctx;

    // Kies een willekeurige basisvraag van dit niveau die nog niet voorbij kwam
    const sameLevel = allQuestions.filter((q) => q.difficulty === difficulty);
    if (sameLevel.length > 0) {
      const fresh = sameLevel.filter(
        (q) => !previousQuestions.some((prev) => prev.slice(0, 60) === q.question.slice(0, 60))
      );
      const pool = fresh.length > 0 ? fresh : sameLevel;
      sourceQuestion = pool[Math.floor(Math.random() * pool.length)];
    }
  } catch {
    console.error("[generate-question] lesstof ophalen mislukt");
    return jsonError("Ik kan de lesstof even niet ophalen. Probeer het zo nog een keer.", 503);
  }

  if (!context?.transcript) {
    return jsonError("Geen lesstof beschikbaar voor deze paragraaf.", 404);
  }

  const systemPrompt = buildSystemPrompt(context, difficulty, questionType, sourceQuestion);

  // Eerdere vragen komen van de client en horen daarom in het user-bericht, niet in de system prompt.
  const avoid = previousQuestions.length > 0
    ? `\n\nDeze vragen zijn al gesteld, stel GEEN vergelijkbare vraag:\n${previousQuestions.map((q) => `* "${q}"`).join("\n")}`
    : "";
  const userPrompt = `Genereer een vraag op niveau ${difficulty} over "${context.title}". Antwoord in JSON.${avoid}`;

  try {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: openRouterHeaders(apiKey),
        signal: AbortSignal.timeout(AI_TIMEOUT_MS),
        body: JSON.stringify({
          model: AI_MODEL,
          temperature: AI_SETTINGS.generate.temperature,
          max_tokens: AI_SETTINGS.generate.max_tokens,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        console.error("[generate-question] OpenRouter error:", response.status);
        return jsonError("AI is even niet beschikbaar. Probeer het straks opnieuw.", 502);
      }

      const data = await response.json();
      const content: unknown = data.choices?.[0]?.message?.content;
      const question = sanitizeQuestion(typeof content === "string" ? parseAiJson(content) : null);

      if (question) {
        // Fire-and-forget analytics
        logUsage(supabaseServer, {
          route: "generate",
          paragraph_id: paragraphId,
          difficulty,
          question_type: question.type,
        });
        return Response.json({ question });
      }
      console.warn(`[generate-question] onbruikbare vraag (poging ${attempt})`);
    }
    return jsonError("Die vraag ging even mis. Probeer het opnieuw.", 502);
  } catch (err) {
    console.error("[generate-question] fout:", err instanceof Error ? err.name : "onbekend");
    return jsonError("Er ging iets mis bij het genereren. Probeer het opnieuw.", 502);
  }
}
