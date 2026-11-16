# Biologie met Buffy — projectdocument

> Eén plek voor de stand van het project. Lees dit aan het begin van een sessie en werk het
> bij na een afgeronde stap, een besluit of een blokkade.
> Laatst bijgewerkt: 16 november 2026.

## Doel

Een gratis leeromgeving waarmee leerlingen uit leerjaar 1 vmbo-t/havo van het Grescollege
thuis biologie kunnen oefenen. Per paragraaf: videoles, samenvatting, kernbegrippen,
oefenvragen op vier niveaus en Buffy, een AI-hulp. Per hoofdstuk een oefentoets met cijfer.
Er is geen inlog en er worden geen gegevens van leerlingen opgeslagen op de server.

## Stand op 16 november 2026

- **Live-status:** de site staat tijdelijk offline; het Supabase-project is geparkeerd.
- **Laatste werk:** volledige review van code en gedrag, met reparaties (zie "Afgerond").
  Het staat op branch `claude/clever-volhard-bc143f`, nog niet op `main`.
- **Volgende actie:** zie "Voordat de site weer live gaat".

## Voordat de site weer live gaat

In deze volgorde. De eerste twee zijn beveiliging en kunnen niet vanuit de code.

1. **Supabase:** project activeren en `supabase-hardening.sql` stap 1 draaien. Zolang dat
   niet gebeurd is, kan iedereen met de publieke key lesstof en video-links overschrijven.
2. **OpenRouter:** een bestedingslimiet op de API-key zetten. De rate limiting in de app
   remt gewoon gebruik, maar houdt geen gerichte aanval tegen (zie "Bekende beperkingen").
3. **Vercel:** de branch mergen naar `main` en na de deploy op productie controleren:
   homepage, een paragraaf, één chatbericht, één AI-vraag, een korte oefentoets.
4. Skill `VC-launch-check` draaien en de bevindingen afhandelen of bewust accepteren.

## Open besluiten

| Vraag | Waarom het een besluit is |
|---|---|
| Ongebruikte code verwijderen? (`src/data/chapters.ts`, `ui/badge`, `ui/dialog`, `ui/scroll-area`, `ui/sheet`, `public/grescollege-logo.png`, de standaard-svg's van Next) | Bestanden verwijderen doen we niet zonder akkoord |
| PowerPoints (306 MB in `public/slides`) uit de repo halen naar Supabase Storage? | Raakt de database (`slide_url`) en de opslag; nu gaat elke deploy 306 MB mee |
| Harde rate limiting met gedeelde opslag (bv. Upstash Redis)? | Nieuwe dependency en een extern account |
| Staat "meneer De Vries" in Buffy's achtergrondverhaal voor een echt persoon? | Zo ja: toestemming vragen of de naam vervangen |
| Overstappen van `unstable_cache` naar `use cache`? | Next 16 raadt het aan; het is een architectuurkeuze, geen reparatie |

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
| `biobuffy-progress-v2-<paragraaf>` | per vraag: goed, fout of open |
| `biobuffel-chat-<paragraaf>` | het gesprek met Buffy, maximaal 40 berichten |
| `biobuffel-toets-<hoofdstuk>` | een lopende oefentoets, tot hij is ingeleverd |
| `theme` | licht of donker |

**AI.** Model en instellingen staan op één plek: `src/lib/ai-config.ts`. Nu
`google/gemini-3.5-flash-lite` via OpenRouter. Buffy's karakter en de veiligheidsregels staan
in `src/app/api/chat/route.ts`.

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
