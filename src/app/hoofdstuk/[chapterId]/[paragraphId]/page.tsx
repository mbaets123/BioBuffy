import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ParagraphSidebar } from "@/components/paragraph/ParagraphSidebar";
import { Separator } from "@/components/ui/separator";
import { QuestionSection } from "@/components/questions/QuestionSection";
import { AIBuddyChat } from "@/components/ai/AIBuddyChat";
import { HighlightText } from "@/components/ui/highlight-text";
import { ConceptChip } from "@/components/ui/ConceptChip";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { getParagraph } from "@/lib/data";
import { getQuestions } from "@/lib/questions";
import { getYouTubeId } from "@/lib/youtube";

interface ParagraphPageProps {
  params: Promise<{ chapterId: string; paragraphId: string }>;
}

export async function generateMetadata({ params }: ParagraphPageProps): Promise<Metadata> {
  const { chapterId, paragraphId } = await params;
  const result = await getParagraph(chapterId, paragraphId).catch(() => null);
  return result
    ? { title: `${result.chapter.order}.${result.paragraph.order} ${result.paragraph.title}` }
    : {};
}

export default async function ParagraphPage({ params }: ParagraphPageProps) {
  const { chapterId, paragraphId } = await params;
  const [result, questions] = await Promise.all([
    getParagraph(chapterId, paragraphId),
    getQuestions(paragraphId),
  ]);
  if (!result) return notFound();

  const { chapter, paragraph } = result;
  const videoId = getYouTubeId(paragraph.videoUrl);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 md:pb-8">
        {/* Sidebar - altijd fixed, zweeft over de content */}
        <div className="fixed bottom-4 right-4 z-40 md:top-20 md:bottom-auto">
          <ParagraphSidebar chapter={chapter} />
        </div>

        {/* Main content */}
        <div className="space-y-8">
          {/* Navigatie + Page title */}
          <div>
            {(() => {
              const currentIndex = chapter.paragraphs.findIndex((p) => p.id === paragraph.id);
              const prev = currentIndex > 0 ? chapter.paragraphs[currentIndex - 1] : null;
              const next = currentIndex < chapter.paragraphs.length - 1 ? chapter.paragraphs[currentIndex + 1] : null;

              return (
                <div className="mb-4 flex items-center justify-between">
                  {prev ? (
                    <Link
                      href={`/hoofdstuk/${chapter.id}/${prev.id}`}
                      className="group inline-flex items-center gap-2 rounded-xl border border-gres-blue/15 bg-card px-3 py-2 text-xs transition-all hover:shadow-sm hover:border-gres-blue/30"
                    >
                      <span className="text-muted-foreground">←</span>
                      <span className="font-semibold text-gres-blue group-hover:text-gres-blue-light">
                        {chapter.order}.{prev.order} {prev.title}
                      </span>
                    </Link>
                  ) : (
                    <div />
                  )}
                  {next ? (
                    <Link
                      href={`/hoofdstuk/${chapter.id}/${next.id}`}
                      className="group inline-flex items-center gap-2 rounded-xl border border-gres-yellow/25 bg-gres-yellow/5 px-3 py-2 text-xs transition-all hover:shadow-sm hover:border-gres-yellow/40"
                    >
                      <span className="font-semibold text-gres-blue group-hover:text-gres-blue-light">
                        {chapter.order}.{next.order} {next.title}
                      </span>
                      <span className="text-muted-foreground">→</span>
                    </Link>
                  ) : (
                    <Link
                      href={`/hoofdstuk/${chapter.id}`}
                      className="group inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-800 px-3 py-2 text-xs transition-all hover:shadow-sm hover:border-green-300"
                    >
                      <span className="font-semibold text-green-700 dark:text-green-400 group-hover:text-green-800 dark:group-hover:text-green-300">
                        Terug naar overzicht
                      </span>
                      <span>✅</span>
                    </Link>
                  )}
                </div>
              );
            })()}
            <div className="mb-1 flex items-center gap-2">
              <span className="font-heading text-2xl text-gres-yellow">
                {chapter.order}.{paragraph.order}
              </span>
              <div className="h-0.5 w-6 rounded-full bg-gres-yellow" />
            </div>
            <h1 className="font-heading text-2xl tracking-wide text-gres-blue sm:text-3xl">
              {paragraph.title}
            </h1>
          </div>

          {/* Leerdoelen & Begrippen — volle breedte */}
          <section className="overflow-hidden rounded-2xl border border-gres-yellow/20 bg-gres-yellow/10">
            <div className="grid gap-0 md:grid-cols-2">
              <div className="p-6">
                <div className="mb-3 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gres-blue text-xs text-white">
                    🎯
                  </span>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Deze les leer je..
                  </h2>
                </div>
                <ul className="space-y-2.5">
                  {paragraph.learningGoals.map((goal, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gres-yellow/30 text-xs text-gres-blue font-bold">
                        ✓
                      </span>
                      <HighlightText text={goal} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-gres-yellow/20 p-6 md:border-l md:border-t-0">
                <div className="mb-3 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gres-yellow text-xs">
                    📚
                  </span>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Kernbegrippen
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {paragraph.concepts.map((concept, i) => (
                    <ConceptChip key={i} term={concept.term} definition={concept.definition} />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Twee-koloms hoofdlayout */}
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">

            {/* Linkerkolom: video + infographic */}
            <div className="space-y-6">

              {/* Video */}
              <div className="overflow-hidden rounded-2xl border border-gres-yellow/20 bg-card shadow-sm">
                <div className="flex items-center gap-2 border-b border-gres-yellow/20 bg-gres-yellow/10 px-5 py-3">
                  <span>🎬</span>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Videoles
                  </h3>
                </div>
                <div className="p-4">
                  {videoId ? (
                    // youtube-nocookie: YouTube zet pas cookies als de leerling de video start
                    <iframe
                      className="aspect-video w-full rounded-xl"
                      src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`}
                      title={`Videoles: ${paragraph.title}`}
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="aspect-video rounded-xl bg-gradient-to-br from-gres-blue/10 to-gres-blue/5 flex items-center justify-center">
                      <div className="text-center">
                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gres-blue/10">
                          <span className="text-3xl">▶️</span>
                        </div>
                        <p className="text-sm font-medium text-muted-foreground">
                          Video wordt later toegevoegd
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Infographic */}
              <div className="overflow-hidden rounded-2xl border border-gres-yellow/20 bg-card shadow-sm">
                <div className="flex items-center gap-2 border-b border-gres-yellow/20 bg-gres-yellow/10 px-5 py-3">
                  <span>🖼️</span>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Samenvatting
                  </h3>
                </div>
                <div className="p-4 flex items-center justify-center">
                  {paragraph.infographicUrl ? (
                    <ImageLightbox
                      src={paragraph.infographicUrl}
                      alt={`Samenvatting ${paragraph.title}`}
                    />
                  ) : (
                    <div className="text-center py-10">
                      <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gres-yellow/20">
                        <span className="text-3xl">🖼️</span>
                      </div>
                      <p className="text-sm font-medium text-muted-foreground">
                        Samenvatting wordt later toegevoegd
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Rechterkolom: AI chat + slides */}
            <div className="flex flex-col h-full">
            <div className="flex flex-col gap-4 h-full">

              {/* AI Buddy */}
              <div className="overflow-hidden rounded-2xl border border-gres-yellow/20 bg-card shadow-sm flex flex-col flex-1 min-h-[500px]">
                <div className="flex items-center gap-2 border-b border-gres-yellow/20 bg-gres-yellow/10 px-4 py-3">
                  <span>🦬</span>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Buffy
                  </h3>
                </div>
                <AIBuddyChat paragraphId={paragraphId} />
              </div>

              {/* Slides */}
              <div className="overflow-hidden rounded-2xl border border-gres-yellow/20 bg-card shadow-sm">
                <div className="flex items-center gap-2 border-b border-gres-yellow/20 bg-gres-yellow/10 px-4 py-3">
                  <span>📊</span>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Slides
                  </h3>
                </div>
                <div className="flex items-center gap-4 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gres-yellow/20 to-green-400/10 text-xl shadow-md">
                    🦬
                  </div>
                  <p className="flex-1 text-xs text-muted-foreground leading-relaxed">
                    Als de docent deze PowerPoint tijdens de les heeft uitgelegd, kun je hem hier downloaden en op je gemak bekijken.
                  </p>
                  {paragraph.slideUrl ? (
                    <a
                      href={paragraph.slideUrl}
                      download
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-gres-blue px-3 py-2 text-xs font-semibold text-white shadow-md transition-all hover:bg-gres-blue-light hover:shadow-lg active:scale-95"
                    >
                      📥 Download
                    </a>
                  ) : (
                    <span className="shrink-0 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
                      Binnenkort
                    </span>
                  )}
                </div>
              </div>
            </div>
            </div>
          </div>

          <Separator className="bg-gres-blue/10" />

          <QuestionSection questions={questions} paragraphId={paragraphId} />
        </div>
    </div>
  );
}
