import { unstable_cache } from "next/cache";
import { supabaseServer } from "./supabase-server";
import type { Chapter, Paragraph, Concept } from "@/types";

/* ---------- helpers ---------- */

function mapParagraph(
  p: Record<string, unknown>,
  goals: Record<string, unknown>[],
  concepts: Record<string, unknown>[]
): Paragraph {
  return {
    id: p.id as string,
    chapterId: p.chapter_id as string,
    title: p.title as string,
    order: p.order as number,
    videoUrl: (p.video_url as string) || "",
    transcript: (p.transcript as string) || "",
    infographicUrl: (p.infographic_url as string) || "",
    slideUrl: (p.slide_url as string) || "",
    isExtra: (p.is_extra as boolean) || false,
    learningGoals: goals
      .filter((g) => g.paragraph_id === p.id)
      .map((g) => g.text as string),
    concepts: concepts
      .filter((c) => c.paragraph_id === p.id)
      .map((c): Concept => ({ term: c.term as string, definition: c.definition as string })),
  };
}

/* ---------- Homepage: alle hoofdstukken ---------- */

export const getChapters = unstable_cache(async function _getChapters(): Promise<Chapter[]> {
  const [chaptersRes, paragraphsRes, goalsRes, conceptsRes] = await Promise.all([
    supabaseServer.from("chapters").select("*").order("order"),
    supabaseServer.from("paragraphs").select("id, chapter_id, title, \"order\", is_extra").order("order"),
    supabaseServer.from("learning_goals").select("paragraph_id, text").order("order"),
    supabaseServer.from("concepts").select("paragraph_id, term, definition").order("order"),
  ]);

  // Elke fout gooien: een half gevuld resultaat zou anders een minuut gecachet blijven.
  for (const res of [chaptersRes, paragraphsRes, goalsRes, conceptsRes]) {
    if (res.error) throw res.error;
  }

  return (chaptersRes.data || []).map((ch) => ({
    id: ch.id,
    title: ch.title,
    description: ch.description,
    order: ch.order,
    icon: ch.icon,
    paragraphs: (paragraphsRes.data || [])
      .filter((p) => p.chapter_id === ch.id)
      .map((p) => mapParagraph(p, goalsRes.data || [], conceptsRes.data || [])),
  }));
}, ["chapters-all"], { revalidate: 60 });

/* ---------- Hoofdstuk-pagina: één hoofdstuk ---------- */

export function getChapter(chapterId: string): Promise<Chapter | null> {
  return unstable_cache(
    async () => {
      const { data: ch, error } = await supabaseServer
        .from("chapters")
        .select("*")
        .eq("id", chapterId)
        .single();

      // Alleen "bestaat niet" is een 404. Een storing gooien we, zodat de foutpagina
      // verschijnt en de mislukte poging niet als "onbekend hoofdstuk" in de cache belandt.
      if (error) {
        if (error.code === "PGRST116") return null;
        throw error;
      }
      if (!ch) return null;

      const [paragraphsRes, goalsRes, conceptsRes] = await Promise.all([
        supabaseServer.from("paragraphs").select("id, chapter_id, title, \"order\", is_extra, video_url, infographic_url, slide_url").eq("chapter_id", chapterId).order("order"),
        supabaseServer.from("learning_goals").select("paragraph_id, text, \"order\"").like("paragraph_id", `${chapterId}-%`).order("order"),
        supabaseServer.from("concepts").select("paragraph_id, term, definition, \"order\"").like("paragraph_id", `${chapterId}-%`).order("order"),
      ]);

      for (const res of [paragraphsRes, goalsRes, conceptsRes]) {
        if (res.error) throw res.error;
      }

      return {
        id: ch.id,
        title: ch.title,
        description: ch.description,
        order: ch.order,
        icon: ch.icon,
        paragraphs: (paragraphsRes.data || []).map((p) =>
          mapParagraph(p, goalsRes.data || [], conceptsRes.data || [])
        ),
      };
    },
    ["chapter", chapterId],
    { revalidate: 60 }
  )();
}

/* ---------- Paragraaf-pagina: één paragraaf + chapter context ---------- */

export async function getParagraph(
  chapterId: string,
  paragraphId: string
): Promise<{ chapter: Chapter; paragraph: Paragraph } | null> {
  const chapter = await getChapter(chapterId);
  if (!chapter) return null;

  const paragraph = chapter.paragraphs.find((p) => p.id === paragraphId);
  if (!paragraph) return null;

  return { chapter, paragraph };
}
