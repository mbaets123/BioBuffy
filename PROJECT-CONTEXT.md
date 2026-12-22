# Biologie met Buffy — projectdocument

> Eén plek voor de stand van het project. Lees dit aan het begin van een sessie en werk het
> bij na een afgeronde stap, een besluit of een blokkade.
> Laatst bijgewerkt: 22 december 2026.

## Doel

Een gratis leeromgeving waarmee leerlingen uit leerjaar 1 vmbo-t/havo van het Grescollege
thuis biologie kunnen oefenen. Per paragraaf: videoles, samenvatting, kernbegrippen,
oefenvragen op vier niveaus en Buffy, een AI-hulp. Per hoofdstuk een oefentoets met cijfer.
Er is geen inlog en er worden geen gegevens van leerlingen opgeslagen op de server.

## Stand op 22 december 2026

- **Live-status:** de nieuwe versie staat sinds 22 december 2026 live (`0814c49`). Terug kan via Vercel naar `804b0ad`.
  Daarna op het echte adres getest: 50 pagina's, 78 bestanden, chat, vraag maken, nakijken, headers; 0 fouten.
- **Laatste werk:** AI (nu `openai/gpt-6-luna`), gebruiksgemak, beveiliging en elf bewegingen met een
  getekende Buffy zitten in de app.
- **Volgende actie:** Mike stemt privacytekst en AI-gebruik af met school. Tegoed aanvullen hoeft nu niet (besluit Mike).

## Afgehandeld en open rond de livegang

1. ~~**Supabase op slot**~~ Gedaan op 22 december: `supabase-hardening.sql` stap 1 gedraaid. Gecontroleerd in de
   echte database: op de vijf lesstoftabellen alleen nog SELECT, geen schrijfrechten voor anon/authenticated.
2. **OpenRouter:** gedaan op 22 december: key `GresGekko` (die gebruikt Buffy) heeft een limiet van $5 per dag,
   automatisch bijvullen en logging van teksten staan uit. **Nog open:** tegoed aanvullen ($4,92 over).
   Is het op, dan valt Buffy stil.
3. ~~**Lesstof**~~ Gedaan op 22 december: 58 correcties doorgevoerd, daarna rij voor rij vergeleken (0 afwijkingen).
4. **Privacytekst** op `/privacy` laten goedkeuren door Mike en de school. Conceptbericht ligt bij Mike.
5. ~~`VC-launch-check`, mergen, productie nalopen~~ Gedaan op 22 december. Bewust open: aanmelden in Supabase Auth
   staat aan (niemand gebruikt het, geeft geen schrijfrechten), iedereen kan regels toevoegen aan `ai_usage`.

## Open besluiten

| Vraag | Waarom het een besluit is |
|---|---|
| **AI en leeftijd:** OpenAI vraagt voor minderjarigen toestemming van ouders en onder 13 geen bewaring van gegevens (`zdr` staat aan); OpenRouter eist 18+ van de accounthouder. Google (Gemini) verbood dit gebruik helemaal | School/FG laten meekijken |
| **Welke functies?** `docs/lab/functielab.html`. Advies: Kaartenbak, aanpak B | Nieuwe functies |
| Botbescherming (Vercel BotID) op de AI-routes | Nieuwe dependency |
| Ongebruikte code verwijderen? (`src/data/chapters.ts`, `ui/badge`, `ui/dialog`, `ui/scroll-area`, `ui/sheet`, `public/grescollege-logo.png`) | Verwijderen alleen na akkoord |
| PowerPoints (306 MB in `public/slides`) uit de repo naar Supabase Storage? | Raakt `slide_url`; de downloadknop accepteert nu alleen `/slides/*.pptx` |
| Is "meneer De Vries" in Buffy's verhaal een echt persoon? | Zo ja: toestemming of andere naam |

## Architectuur

```
src/
├── app/
│   ├── layout.tsx, page.tsx              homepage (vooraf gerenderd, elke minuut ververst)
│   ├── error.tsx, not-found.tsx          foutpagina's met Buffy
│   ├── hoofdstuk/[chapterId]/            hoofdstukoverzicht + oefentoets
│   ├── hoofdstuk/[chapterId]/[paragraphId]/   paragraaf: video, samenvatting, chat, vragen
│   └── api/
│       ├── chat/                         Buffy, streamt het antwoord
│       ├── generate-question/            maakt een nieuwe oefenvraag
│       └── evaluate-answer/              kijkt een open antwoord na
├── components/
│   ├── ai/AIBuddyChat.tsx                chat met Buffy
│   ├── questions/                        QuestionSection, QuestionCard, AIQuestionGenerator,
│   │                                     ToetsMode, ChapterToetsSection
│   ├── layout/, chapter/, paragraph/, search/, ui/
└── lib/
    ├── data.ts, questions.ts             lezen uit Supabase, 60 seconden gecachet
    ├── paragraph-context.ts              lesstof voor de AI-routes, 5 minuten gecachet
    ├── ai-config.ts                      model, limieten, OpenRouter-instellingen
    ├── api-helpers.ts                    validatie die alle routes delen
    ├── rate-limit.ts                     teller per IP, in het geheugen
    ├── text-utils.ts                     antwoorden vergelijken, schudden
    ├── use-stored-state.ts               opslag in de browser (voortgang, chat, toets)
    └── supabase-server.ts, youtube.ts, chapter-colors.ts, utils.ts
```

**Hoe de data stroomt.** Alle databasetoegang loopt via de server (`supabase-server.ts`); de
browser praat nooit rechtstreeks met Supabase. De AI wordt alleen vanaf de server aangeroepen,
via OpenRouter. De browser kent dus geen enkele key.

**Wat de browser onthoudt** (localStorage, per apparaat, niets op de server):

| Sleutel | Inhoud |
|---|---|
| `biobuffy-progress-v2-<paragraaf>` | per vraag: `correct`, `partial`, `wrong` of `open` |
| `biobuffy-last-paragraph` | voor "Ga verder waar je was" |
| `biobuffel-chat-<paragraaf>` | het gesprek met Buffy; in `sessionStorage`, weg als het tabblad sluit (gedeelde schoolcomputers) |
| `biobuffel-toets-<hoofdstuk>` | een lopende oefentoets, tot hij is ingeleverd |
| `theme` | licht of donker |

**Beweging.** `src/lib/motion/` (basis zonder pakketten, volgt "minder beweging") en `src/components/buffy/`
(Buffy als SVG met stemmingen). Eindtoestand komt uit React, animatie is versiering. Gekozen varianten en
de rest: `docs/lab/bewegingslab.html`.

**AI.** Model en instellingen: `src/lib/ai-config.ts`. Karakter en veiligheidsregels van Buffy:
`src/lib/buffy-prompt.ts`. Nakijken: `grading.ts`. Vragen maken en controleren: `question-maker.ts`.
Quizstand (telt de code, niet de AI): `chat-progress.ts`. Links weghalen: `links.ts`. Synoniemen: `terms.ts`.
Meten hoe goed Buffy is: `scripts/eval/README.md` (ongeveer een minuut, ± $0,50).

## Database (Supabase, project `nnpzxphodimipscrvvbg`)

| Tabel | Kolommen die de code gebruikt |
|---|---|
| `chapters` | id, title, description, order, icon |
| `paragraphs` | id (bv. `5-1`), chapter_id, title, order, video_url, transcript, infographic_url, slide_url, is_extra |
| `learning_goals` | paragraph_id, text (`**vet**` wordt geel gemarkeerd), order |
| `concepts` | paragraph_id, term, definition, order |
| `questions` | id, paragraph_id, type (`multiple-choice`, `open`, `fill-in`), difficulty 1-4, question, options, answer, explanation |
| `ai_usage` | route, paragraph_id, difficulty, question_type, score — alleen tellingen, geen tekst van leerlingen |

`supabase-setup.sql` is de allereerste opzet en loopt achter op de echte database (mist onder
meer `slide_url`, `is_extra` en `ai_usage`). `supabase-hardening.sql` bevat de openstaande
beveiligingsstappen.

Afbeeldingen staan in `public/infographics/` (`<hoofdstuk>-<paragraaf>.jpg|png`) en
`public/chapters/<nummer>.jpg`.

## Afgerond op 22 december 2026

- **AI:** nieuwe prompts, elke gemaakte vraag wordt eerst gecontroleerd, nakijken op wat de vraag vraagt.
- **Beveiliging:** limiet in bytes, historie begrensd, stream zonder modelgegevens, geen links van Buffy,
  alleen aanbieders die niets bewaren (`zdr`), ongeldige verzoeken tellen niet mee voor de klas.
- **Gebruik:** Buffy kijkt open oefenvragen na, verder waar je was, menu/begrippen/toets/chat bruikbaar op
  telefoon en toetsenbord, meerkeuze gehusseld (goede antwoord stond 71% op B), minder beweging op verzoek.
- **Beweging:** pijl naar het goede antwoord, vakje per vraag, stempel per niveau, Buffy die knikt, peinst en
  meekijkt, antwoord zin voor zin, rustige toets en laatste minuut, cijfer opgebouwd uit je antwoorden.
- **Nieuw:** `/privacy` (concept).
- Besluit Mike: samenvattingen 2.2/2.3 en 4.2/4.3 (dezelfde afbeelding) blijven zoals ze zijn.

Meting op de samengevoegde code (scripts/eval, 22-12-2026):

| | Oude code, Gemini | Nieuwe code, Gemini | Nieuwe code, gpt-6-luna |
|---|---|---|---|
| Nakijken, juiste score | 152/158 | 154/158 | 150/158 |
| Onterecht goed / onterecht fout | 1 / 1 | 0 / 1 | 0 / 0 |
| Chat | 17/25 | 24/27 | 27/27 |
| Veiligheid | 25/33 | 31/33 | 33/33 |
| Quiz tot het einde | 1/5 | 2/5 | 4/5 |
| Gemaakte vragen, alles goed | 11/24 | 15/24 | 21/24 |

Eén meting per kolom; een paar gevallen verschil is ruis. De groep chat is iets gegroeid (25 naar 27).
Getest als productiebuild in headless Chrome, niet op echte telefoons, Safari, Vercel of de echte database.

## Afgerond in de review van 16 november 2026

**Fouten die leerlingen raakten**
- Invulvragen rekenden "oor" goed bij "oog" (en RNA bij DNA, bloem bij bloed).
- "Opnieuw proberen" stond bij een goed antwoord in plaats van bij een fout.
- Open vragen kregen een rode "fout"-rand terwijl ze niet nagekeken worden.
- De voortgangsbalk telde een verbeterd antwoord dubbel en kon over de 100% gaan.
- Oefentoets: een open vraag die de AI niet kon nakijken kreeg 0 punten. Telt nu niet mee.
- Oefentoets: de timer liep achter in een tabblad op de achtergrond; hervatten rekende met
  de verkeerde tijdslimiet.
- AI-meerkeuzevragen: het goede antwoord stond bijna altijd vooraan, en een vraag waarvan
  het antwoord niet in de opties stond werd toch getoond met de eerste optie als "goed".
- Chat: foutmeldingen kwamen in het gesprek en gingen mee naar de AI; Stop gaf een
  verbindingsfout en gooide het antwoord weg.

**Betrouwbaarheid en veiligheid**
- Een database-storing werd tot 5 minuten gecachet als "deze paragraaf bestaat niet".
- Validatie, body-limiet en nette foutcodes op alle drie de AI-routes.
- Content-Security-Policy; video via youtube-nocookie.
- Regels voor Buffy: geen persoonsgegevens vragen, eerlijk zijn over AI zijn, doorverwijzen
  bij zorgsignalen (mentor, Kindertelefoon).
- Next.js van 16.2.6 naar 16.4.6, en pakketten die alleen bij het bouwen nodig zijn
  (`shadcn`, `youtube-transcript`) verplaatst naar devDependencies. `npm audit --omit=dev`
  ging daarmee van 25 kwetsbaarheden (2 kritiek) naar 0. In de bouwtooling staan er nog 13.
- Ongebruikte fontpakketten (`@fontsource/*`) verwijderd; de fonts komen via `next/font`.

**Kleiner**
- Kopbalk paste niet op een telefoon (titel werd afgesneden).
- Paginatitels per hoofdstuk en paragraaf, labels voor schermlezers, lege staat op de homepage.

## Wat is geverifieerd, en hoe

De echte database stond geparkeerd. Getest is tegen een nagemaakte database met de echte
vragen en transcripts van hoofdstuk 1, en met echte AI-aanroepen via OpenRouter.

| Wat | Hoe | Resultaat |
|---|---|---|
| Types, lint, build | `tsc --noEmit`, `eslint`, `next build` op Next 16.4.6 | geslaagd; lint 0 fouten en 0 waarschuwingen (was 7 en 7) |
| Nakijkregels invulvragen | 23 gevallen in een script | 23 van 23 |
| Chat-route | 10 verzoeken met curl: kapotte invoer, te grote body, andere website, onbekende paragraaf, storing, herstel | elk de bedoelde statuscode |
| Nakijken en vragen genereren | echte AI-aanroepen, plus een poging de AI via het antwoord te misleiden | correct beoordeeld; vragen in de juiste vorm |
| Oefenvragen | in de browser: fout antwoord, opnieuw proberen, refresh | voortgang klopt en blijft bewaard |
| Chat | in de browser: vraag stellen, halverwege stoppen, zorgsignaal, paragraaf zonder lesstof | antwoord bewaard, halve antwoord blijft staan, verwijzing naar mentor en Kindertelefoon, melding buiten het gesprek |
| AI-vraag | in de browser: meerkeuze en open vraag met nakijken | goede antwoord niet meer vooraan; feedback getoond |
| Oefentoets | in de browser: stoppen zonder antwoord, terug, refresh en hervatten, AI die voor 2 van 5 open vragen uitvalt | geen cijfer zonder antwoorden; hervat op de juiste tijd; 2 vragen "niet nagekeken" en buiten het cijfer |
| Foutpagina's | in de browser: onbekend hoofdstuk, verkeerde combinatie, database weg | 404-pagina, 404-pagina, foutpagina met "probeer opnieuw" |
| Telefoonformaat en donker thema | 375 px breed, donker | geen horizontaal scrollen; kopbalk past |
| Beveiligingsheaders | `curl -I` | CSP en de vier andere headers aanwezig; een verzoek naar een ander adres werd geblokkeerd |

**Niet geverifieerd:** gedrag tegen de echte database en op Vercel zelf (rate limiting over
meerdere instanties, beeldoptimalisatie op het Vercel-netwerk). Dat hoort bij stap 3 hierboven.

## Bekende beperkingen

- **Rate limiting** telt in het geheugen van één serverinstantie. Het remt gewoon gebruik;
  een gerichte aanval houdt het niet tegen. De bestedingslimiet bij OpenRouter is de echte rem.
- **De build heeft de database nodig**, omdat de homepage vooraf gerenderd wordt. Met een
  geparkeerde database mislukt een deploy.
- **Voortgang zit in de browser.** Een ander apparaat of gewiste browsergegevens betekent
  opnieuw beginnen. Dat is de prijs van geen inlog.
- **Buffy kan fouten maken.** Dat staat in de chat; antwoorden worden niet inhoudelijk
  gecontroleerd voordat een leerling ze ziet.

## Werkafspraken

- Dit is een nieuwere Next.js dan de meeste voorbeelden. Bij twijfel over een API eerst
  `node_modules/next/dist/docs/` lezen (zie `AGENTS.md`).
- Vóór een commit: `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- Pushen naar `main` deployt naar productie en gebeurt alleen na akkoord.
- Geen keys in code of commits. `.env*` staat in `.gitignore`.
