import { ChapterCard } from "@/components/chapter/ChapterCard";
import { SearchBar } from "@/components/search/SearchBar";
import { ResumeCard } from "@/components/chapter/ResumeCard";
import { getChapters } from "@/lib/data";
import { getChapterQuestions } from "@/lib/questions";
import type { ParagraphTotal } from "@/lib/progress";

export default async function HomePage() {
  // Eén gecachte query: bevat alles voor SearchBar én ChapterCards (geen transcripts)
  const chapters = await getChapters();

  // Aantal vragen per paragraaf, voor de voortgang. Lukt dat niet, dan valt alleen die weg.
  const questions = await getChapterQuestions(
    chapters.flatMap((c) => c.paragraphs.map((p) => p.id))
  ).catch(() => []);
  const perParagraph = new Map<string, number>();
  for (const q of questions) perParagraph.set(q.paragraphId, (perParagraph.get(q.paragraphId) ?? 0) + 1);
  const totalsFor = (chapter: (typeof chapters)[number]): ParagraphTotal[] =>
    chapter.paragraphs.map((p) => ({ id: p.id, total: perParagraph.get(p.id) ?? 0 }));

  return (
    <>
      {/* Hero section */}
      <section className="relative overflow-hidden py-12 sm:py-16">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/Gresbuffy.jpg')" }}
        />
        <div className="absolute inset-0 bg-gres-blue/75" />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6">
          <h1 className="font-heading text-4xl tracking-wide text-white sm:text-5xl lg:text-6xl">
            Fakka, ik ben Buffy 🦬
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/85">
            Jouw ultieme biologie maatje. Wil je video&apos;s kijken, vragen
            oefenen of gewoon even vragen wat je niet snapt? Ik ben er voor je 💪
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-1.5 text-sm font-medium text-gres-yellow backdrop-blur">
            🎓 Leerjaar 1 &middot; vmbo t - havo
          </div>
        </div>
      </section>

      {/* Search bar — outside hero to prevent overflow clipping */}
      <div className="relative z-20 mx-auto -mt-6 max-w-7xl px-4 sm:px-6">
        <SearchBar chapters={chapters} />
        <ResumeCard
          paragraphs={chapters.flatMap((c) =>
            c.paragraphs.map((p) => ({
              id: p.id,
              total: perParagraph.get(p.id) ?? 0,
              href: `/hoofdstuk/${c.id}/${p.id}`,
              title: `${c.order}.${p.order} ${p.title}`,
            }))
          )}
        />
      </div>

      {/* Chapter grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex items-center gap-3">
          <div className="h-1 w-8 rounded-full bg-gres-yellow" />
          <h2 className="text-lg font-semibold text-foreground">
            Hoofdstukken
          </h2>
        </div>
        {chapters.length === 0 ? (
          <p className="rounded-2xl border border-gres-blue/10 bg-card p-8 text-center text-sm text-muted-foreground">
            🦬 Er staan nog geen hoofdstukken klaar. Kom snel terug!
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {chapters.map((chapter) => (
              <ChapterCard key={chapter.id} chapter={chapter} totals={totalsFor(chapter)} />
            ))}
          </div>
        )}
      </section>
      {/* Over deze omgeving */}
      <section className="border-t border-gres-blue/10 bg-gradient-to-b from-gres-blue/[0.03] to-gres-yellow/[0.05]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="flex flex-col items-center gap-10 md:flex-row md:items-start md:gap-14">
            {/* Buffy afbeelding */}
            <div className="shrink-0">
              <div className="relative h-52 w-52 overflow-hidden rounded-full border-4 border-gres-yellow/30 shadow-xl sm:h-64 sm:w-64">
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: "url('/Gresbuffy.jpg')" }}
                />
              </div>
              <div className="relative z-10 mx-auto -mt-5 w-fit rounded-full bg-gres-blue px-5 py-1.5 text-sm font-bold text-white shadow-md">
                Buffy 🦬
              </div>
            </div>

            {/* Tekst */}
            <div className="flex-1 space-y-5">
              <h2 className="font-heading text-2xl tracking-wide text-gres-blue sm:text-3xl">
                Over deze omgeving
              </h2>

              <p className="text-sm leading-relaxed text-foreground/80">
                Fakka! Voor degenen die zich afvragen hoe ik precies weet wat jij moet
                weten.. dat heb ik geleerd van mijn baas{" "}
                <strong className="text-foreground">Mike</strong>. Hij is docent biologie
                op het Grescollege. Hij heeft me alle tips en tricks geleerd om jullie zo
                goed als mogelijk op weg te helpen. Zijn doel was om biologie net iets
                leuker, persoonlijker en toegankelijker te maken. Daarom heeft hij mij
                gecre&euml;erd.
              </p>

              <div>
                <p className="mb-1 text-sm font-bold text-gres-blue">
                  🎯 Onze visie
                </p>
                <p className="text-sm leading-relaxed text-foreground/80">
                  Ik ben er niet om je docent te vervangen (dat zou hij niet zo leuk vinden
                  namelijk). Ik ben jouw 24/7 beschikbare maatje voor erbij. Oefenvragen,
                  uitleg op jouw persoonlijke niveau en directe feedback, allemaal speciaal
                  voor jou, wanneer je maar wilt (ja, ook om 4 uur &apos;s nachts 😜)
                </p>
              </div>

              <div>
                <p className="mb-1 text-sm font-bold text-gres-blue">
                  🎬 De content
                </p>
                <p className="text-sm leading-relaxed text-foreground/80">
                  Alle uitlegvideo&apos;s komen van het YouTube-kanaal van{" "}
                  <strong className="text-foreground">Joost</strong>. Samen met het
                  open leermateriaal van{" "}
                  <strong className="text-foreground">VO-content</strong>{" "}
                  vormt dit de basis van elke les. Goede uitleg + AI-hulp = ultieme combo! 🔥
                </p>
              </div>

              {/* Links */}
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="https://www.youtube.com/channel/UCV-_BhPt2wrBQYzAowlRMCA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-green-400/40 bg-green-50 dark:bg-green-950/30 dark:border-green-700/50 min-h-11 px-4 py-2 text-sm font-semibold text-green-700 dark:text-green-400 transition-all hover:border-green-500/50 hover:shadow-sm"
                >
                  ▶️ Joost op YouTube
                </a>
                <a
                  href="https://www.vo-content.nl/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-orange-300/50 bg-orange-50 dark:bg-orange-950/30 dark:border-orange-700/50 min-h-11 px-4 py-2 text-sm font-semibold text-orange-700 dark:text-orange-400 transition-all hover:border-orange-400/60 hover:shadow-sm"
                >
                  📚 VO-content
                </a>
                <a
                  href="https://www.linkedin.com/in/mike-baets-7b6464156/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-blue-200 bg-blue-50 dark:border-blue-800/60 dark:bg-blue-950/30 min-h-11 px-4 py-2 text-sm font-semibold text-blue-700 dark:text-blue-300 transition-all hover:border-blue-300 hover:shadow-sm"
                >
                  💼 Mike op LinkedIn
                </a>
                <a
                  href="https://www.grescollege.nl/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-gres-yellow/40 bg-gres-yellow/10 min-h-11 px-4 py-2 text-sm font-semibold text-gres-blue transition-all hover:border-gres-yellow/60 hover:shadow-sm"
                >
                  🏫 Grescollege
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
