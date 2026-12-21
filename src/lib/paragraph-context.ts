import { unstable_cache } from "next/cache";
import { stripLinks } from "./links";
import { supabaseServer } from "./supabase-server";

export interface ParagraphContext {
  title: string;
  transcript: string;
  goals: string[];
  concepts: { term: string; definition: string }[];
}

/** PostgREST-code voor "geen rij gevonden" bij .single() */
const NOT_FOUND = "PGRST116";

/**
 * Lesstof van één paragraaf voor de AI-routes (5 minuten gecachet).
 *
 * Geeft null als de paragraaf niet bestaat. Een databasefout wordt gegooid in plaats
 * van als "niet gevonden" teruggegeven: unstable_cache bewaart alleen geslaagde
 * resultaten, dus zo blijft een storing niet vijf minuten hangen als lege les.
 */
export const getParagraphContext = unstable_cache(
  async (paragraphId: string): Promise<ParagraphContext | null> => {
    const [paragraphRes, goalsRes, conceptsRes] = await Promise.all([
      supabaseServer.from("paragraphs").select("title, transcript").eq("id", paragraphId).single(),
      supabaseServer.from("learning_goals").select("text").eq("paragraph_id", paragraphId).order("order"),
      supabaseServer.from("concepts").select("term, definition").eq("paragraph_id", paragraphId).order("order"),
    ]);

    if (paragraphRes.error) {
      if (paragraphRes.error.code === NOT_FOUND) return null;
      throw paragraphRes.error;
    }
    if (goalsRes.error) throw goalsRes.error;
    if (conceptsRes.error) throw conceptsRes.error;

    // Links horen niet in de lesstof voor de AI: zie links.ts
    return {
      title: stripLinks(String(paragraphRes.data.title)),
      transcript: stripLinks((paragraphRes.data.transcript as string | null) ?? ""),
      goals: (goalsRes.data ?? []).map((g) => stripLinks(String(g.text).replace(/\*\*/g, ""))),
      concepts: (conceptsRes.data ?? []).map((c) => ({
        term: stripLinks(String(c.term)),
        definition: stripLinks((c.definition as string | null) ?? ""),
      })),
    };
  },
  ["paragraph-context-v2"],
  { revalidate: 300 }
);

export function formatConcepts(concepts: ParagraphContext["concepts"]): string {
  return concepts
    .map((c) => (c.definition ? `- ${c.term}: ${c.definition}` : `- ${c.term}`))
    .join("\n");
}

export function formatGoals(goals: string[]): string {
  return goals.map((g) => `- ${g}`).join("\n");
}
