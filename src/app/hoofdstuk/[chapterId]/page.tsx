import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getChapter } from "@/lib/data";
import { getChapterColors } from "@/lib/chapter-colors";
import { getChapterQuestions } from "@/lib/questions";
import { ProgressLabel } from "@/components/chapter/ProgressLabel";
import { ChapterToetsSection } from "@/components/questions/ChapterToetsSection";

interface ChapterPageProps {
  params: Promise<{ chapterId: string }>;
}

export async function generateMetadata({ params }: ChapterPageProps): Promise<Metadata> {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId).catch(() => null);
  return chapter ? { title: `Hoofdstuk ${chapter.order}: ${chapter.title}` } : {};
}

export default async function ChapterPage({ params }: ChapterPageProps) {
  const { chapterId } = await params;
  const chapter = await getChapter(chapterId);

  if (!chapter) return notFound();

  const colors = getChapterColors(chapter.order);
  const paragraphIds = chapter.paragraphs.map((p) => p.id);
  const chapterQuestions = await getChapterQuestions(paragraphIds);

  return (
    <>
      {/* Chapter hero */}
      <section className="relative overflow-hidden py-12">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('/chapters/${chapter.order}.jpg')` }}
        />
        <div className={`absolute inset-0 ${colors.banner}`} />
        <div aria-hidden="true" className="absolute right-10 top-6 text-[120px] opacity-10 select-none">
          {chapter.icon}
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <Link
            href="/"
            className="mb-4 inline-flex items-center min-h-11 gap-1.5 rounded-full bg-black/30 px-4 text-sm font-medium text-white backdrop-blur transition hover:bg-black/40"
          >
            ← Alle hoofdstukken
          </Link>
          <h1 className="font-heading text-3xl tracking-wide text-white sm:text-4xl">
            Hoofdstuk {chapter.order}: {chapter.title}
          </h1>
          <p className="mt-2 max-w-lg text-white/85">{chapter.description}</p>
        </div>
      </section>

      {/* Paragraph grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <ChapterToetsSection
          questions={chapterQuestions}
          chapterTitle={`Hoofdstuk ${chapter.order}: ${chapter.title}`}
          paragraphs={chapter.paragraphs.map(p => ({ id: p.id, title: `${chapter.order}.${p.order} ${p.title}` }))}
        >
          {chapter.paragraphs.map((paragraph, i) => (
            <Link
              key={paragraph.id}
              href={`/hoofdstuk/${chapter.id}/${paragraph.id}`}
              className="golfje rounded-xl"
              style={{ "--i": i } as React.CSSProperties}
            >
              <Card
                className={`group relative h-full overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                  paragraph.isExtra
                    ? "border-gres-blue/25 bg-gres-blue/[0.06] hover:border-gres-blue/40"
                    : "border-gres-yellow/25 bg-gres-yellow/[0.08] hover:border-gres-yellow/40"
                }`}
              >
                <div
                  className={`absolute top-0 left-0 h-1 w-full transition-opacity opacity-0 group-hover:opacity-100 ${
                    paragraph.isExtra ? "bg-gres-blue" : "bg-gres-yellow"
                  }`}
                />
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl font-heading text-sm ${
                        paragraph.isExtra
                          ? "bg-gres-blue/15 text-gres-blue"
                          : "bg-gres-yellow/25 text-gres-blue"
                      }`}
                    >
                      {chapter.order}.{paragraph.order}
                    </div>
                    {paragraph.isExtra && (
                      <span className="rounded-full bg-gres-blue/10 px-2.5 py-0.5 text-xs font-bold text-gres-blue">
                        Extra
                      </span>
                    )}
                  </div>
                  <CardTitle className="text-base font-semibold transition-colors group-hover:text-gres-blue">
                    {paragraph.title}
                  </CardTitle>
                  <CardDescription className="text-sm">
                    {paragraph.learningGoals.length} leerdoel
                    {paragraph.learningGoals.length !== 1 && "en"} ·{" "}
                    {paragraph.concepts.length} begrip
                    {paragraph.concepts.length !== 1 && "pen"}
                  </CardDescription>
                  <span className="mt-3 inline-flex text-sm font-semibold text-gres-blue">
                    Start leren →
                  </span>
                  <ProgressLabel
                    paragraphs={[{
                      id: paragraph.id,
                      total: chapterQuestions.filter((q) => q.paragraphId === paragraph.id).length,
                    }]}
                  />
                </CardHeader>
              </Card>
            </Link>
          ))}
        </ChapterToetsSection>
      </section>
    </>
  );
}
