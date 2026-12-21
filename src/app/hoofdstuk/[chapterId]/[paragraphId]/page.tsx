import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ParagraphSidebar } from "@/components/paragraph/ParagraphSidebar";
import { RememberParagraph } from "@/components/paragraph/RememberParagraph";
import { Separator } from "@/components/ui/separator";
import { QuestionSection } from "@/components/questions/QuestionSection";
import { AIBuddyChat } from "@/components/ai/AIBuddyChat";
import { HighlightText } from "@/components/ui/highlight-text";
import { ConceptChips } from "@/components/ui/ConceptChip";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { getParagraph } from "@/lib/data";
import { getQuestions } from "@/lib/questions";
import { getYouTubeId } from "@/lib/youtube";

// Alleen eigen bestanden: wie de database weet te vervalsen, kan leerlingen zo geen
// download of afbeelding van een andere site voorschotelen.
const SLIDE_URL = /^\/slides\/[\w-]+\.pptx$/;
const INFOGRAPHIC_PATH = "/infographics/";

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
  const slideUrl = SLIDE_URL.test(paragraph.slideUrl ?? "") ? paragraph.slideUrl : null;
  const infographicUrl = paragraph.infographicUrl.startsWith(INFOGRAPHIC_PATH) ? paragraph.infographicUrl : null;

  const currentIndex = chapter.paragraphs.findIndex((p) => p.id === paragraph.id);
  const prev = chapter.paragraphs[currentIndex - 1];
  const next = chapter.paragraphs[currentIndex + 1];
  const navLink = "group inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border bg-card px-3 text-sm font-semibold text-gres-blue transition-all hover:shadow-sm";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <RememberParagraph paragraphId={paragraph.id} />
        <div className="space-y-8">
          {/* Navigatie + Page title */}
          <div>
            {/* relative: het paragrafenmenu klapt onder deze rij uit */}
            <div className="relative mb-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="min-w-0">
                {prev && (
                  <Link
                    href={`/hoofdstuk/${chapter.id}/${prev.id}`}
                    aria-label={`Vorige paragraaf: ${chapter.order}.${prev.order} ${prev.title}`}
                    className={`${navLink} max-w-full border-gres-blue/15 hover:border-gres-blue/30`}
                  >
                    <span aria-hidden="true">←</span>
                    <span className="truncate">
                      {chapter.order}.{prev.order}
                      <span className="hidden md:inline"> {prev.title}</span>
                    </span>
                  </Link>
                )}
              </div>
              <ParagraphSidebar chapter={chapter} />
              <div className="flex min-w-0 justify-end">
                {next && (
                  <Link
                    href={`/hoofdstuk/${chapter.id}/${next.id}`}
                    aria-label={`Volgende paragraaf: ${chapter.order}.${next.order} ${next.title}`}
                    className={`${navLink} max-w-full border-gres-yellow/40 hover:border-gres-yellow`}
                  >
                    <span className="truncate">
                      {chapter.order}.{next.order}
                      <span className="hidden md:inline"> {next.title}</span>
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            </div>
            <h1 className="flex items-center gap-3 font-heading text-2xl tracking-wide text-gres-blue sm:text-3xl">
              <span className="shrink-0 rounded-xl bg-gres-yellow/30 px-3 py-1.5 text-xl">
                {chapter.order}.{paragraph.order}
              </span>
              {paragraph.title}
            </h1>
            {/* De pagina is op een telefoon vijf schermen lang: spring direct naar wat je zoekt */}
            <nav aria-label="Op deze pagina" className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {[
                { href: "#video", label: "🎬 Video" },
                { href: "#samenvatting", label: "🖼️ Samenvatting" },
                { href: "#buffy", label: "🦬 Vraag Buffy" },
                { href: "#oefenen", label: "✏️ Oefenen" },
              ].map(({ href, label }) => (
                <a
                  key={href}
                  href={href}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-gres-blue/10 px-4 text-sm font-semibold text-gres-blue transition-colors hover:bg-gres-blue/20"
                >
                  {label}
                </a>
              ))}
            </nav>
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
                <ConceptChips concepts={paragraph.concepts} />
              </div>
            </div>
          </section>

          {/* Twee-koloms hoofdlayout */}
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">

            {/* Linkerkolom: video + infographic */}
            <div className="space-y-6">

              {/* Video */}
              <div id="video" className="overflow-hidden rounded-2xl border border-gres-yellow/20 bg-card shadow-sm">
                <div className="flex items-center gap-2 border-b border-gres-yellow/20 bg-gres-yellow/10 px-5 py-3">
                  <span aria-hidden="true">🎬</span>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Videoles
                  </h2>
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
              <div id="samenvatting" className="overflow-hidden rounded-2xl border border-gres-yellow/20 bg-card shadow-sm">
                <div className="flex items-center gap-2 border-b border-gres-yellow/20 bg-gres-yellow/10 px-5 py-3">
                  <span aria-hidden="true">🖼️</span>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Samenvatting
                  </h2>
                </div>
                <div className="p-4 flex items-center justify-center">
                  {infographicUrl ? (
                    <ImageLightbox
                      src={infographicUrl}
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

              {/* Slides */}
              <div className="overflow-hidden rounded-2xl border border-gres-yellow/20 bg-card shadow-sm">
                <div className="flex items-center gap-2 border-b border-gres-yellow/20 bg-gres-yellow/10 px-4 py-3">
                  <span aria-hidden="true">📊</span>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Slides
                  </h2>
                </div>
                <div className="flex items-center gap-4 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gres-yellow/20 to-green-400/10 text-xl shadow-md">
                    🦬
                  </div>
                  <p className="flex-1 text-sm text-muted-foreground leading-relaxed">
                    De PowerPoint uit de les, om rustig terug te kijken.
                  </p>
                  {slideUrl ? (
                    <a
                      href={slideUrl}
                      download
                      className="shrink-0 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gres-blue px-4 text-sm font-semibold text-white shadow-md transition-all hover:bg-gres-blue-light hover:shadow-lg active:scale-95"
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

            {/* Rechterkolom: Buffy. Nooit hoger dan het scherm, zodat gesprek en invoerveld samen in
                beeld zijn, en op een breed scherm schuift hij mee met de video en de samenvatting. */}
            <div>
              <div id="buffy" className="sticky top-20 flex h-[min(640px,calc(100svh-6rem))] min-h-[460px] flex-col overflow-hidden rounded-2xl border border-gres-yellow/20 bg-card shadow-sm">
                <div className="flex items-center gap-2 border-b border-gres-yellow/20 bg-gres-yellow/10 px-4 py-3">
                  <span aria-hidden="true">🦬</span>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gres-blue">
                    Buffy
                  </h2>
                </div>
                <div className="min-h-0 flex-1">
                  <AIBuddyChat paragraphId={paragraphId} />
                </div>
              </div>
            </div>
          </div>

          <Separator className="bg-gres-blue/10" />

          <QuestionSection questions={questions} paragraphId={paragraphId} />

          {/* Klaar met de vragen: niet terug naar boven hoeven scrollen */}
          <Link
            href={next ? `/hoofdstuk/${chapter.id}/${next.id}` : `/hoofdstuk/${chapter.id}`}
            className="flex min-h-14 items-center justify-between gap-4 rounded-2xl border border-gres-yellow/40 bg-gres-yellow/10 px-5 py-3 font-semibold text-gres-blue transition-all hover:border-gres-yellow hover:shadow-sm"
          >
            <span>
              <span className="block text-xs font-medium text-muted-foreground">
                {next ? "Volgende paragraaf" : "Dit was de laatste paragraaf"}
              </span>
              {next ? `${chapter.order}.${next.order} ${next.title}` : `Naar hoofdstuk ${chapter.order} en de oefentoets`}
            </span>
            <span aria-hidden="true" className="text-xl">→</span>
          </Link>
        </div>
    </div>
  );
}
