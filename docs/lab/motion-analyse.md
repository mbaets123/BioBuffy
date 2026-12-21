# Motion-analyse Biologie met Buffy

Gebaseerd op de code (Next 16.4.6, 21 december 2026) en de draaiende app. Hoort bij `bewegingslab.html`.

## Kort

De app beweegt op de verkeerde plekken. Wat wacht, stuitert en knippert eindeloos. Op de momenten waar een leerling iets doet (antwoord nagekeken, niveau af, cijfer) gebeurt er niets, of alles in één klap. En nergens wordt rekening gehouden met de instelling "minder beweging": nul treffers op `prefers-reduced-motion`, `motion-safe` en `motion-reduce` in `src/`. Die instelling hoort er als eerste in, want die is ook nodig als je geen enkele variant uit het lab kiest.

## Wat er nu beweegt

| Waar | Wat | Duur | Oordeel |
|---|---|---|---|
| `globals.css:146` `fade-in`, op 11 plekken (ToetsMode, AIQuestionGenerator, QuestionSection) | Paneel komt 8px omhoog en verschijnt | 300 ms, ease-out | **Aanpassen.** Zelfde beweging voor alles, dus hij zegt niets. 200 ms is genoeg |
| `ToetsMode.tsx:682` timer onder 30 s | Hele klok knippert (`animate-pulse`) | 2 s, eindeloos | **Weg.** De tijd is steeds half onzichtbaar en het jaagt op |
| `ToetsMode.tsx:683` timer onder 2 min | Kleurt oranje | 150 ms | **Houden**, plus één keer een zinnetje |
| `AIBuddyChat.tsx:283-285` | Drie stuiterende puntjes | 1 s, eindeloos | **Aanpassen.** Ook alleen beeld: een schermlezer hoort niets |
| `AIBuddyChat.tsx:217` lege chat | Buffy-emoji wordt lichter en donkerder | 2 s, eindeloos | **Weg.** Beweegt naast tekst die je moet lezen, zonder reden |
| `AIQuestionGenerator.tsx:339, 347-349` | Buffy stuitert én drie puntjes stuiteren | 1 s, eindeloos | **Aanpassen.** Eén teken van "bezig" is genoeg |
| `ToetsMode.tsx:824` Buffy kijkt na | Emoji pulseert | 2 s, eindeloos | **Aanpassen.** Zelfde "Buffy denkt na" als in de chat |
| `QuestionSection.tsx:248-254` voortgang | `width` en `left` schuiven | 500 ms, ease-out | **Aanpassen.** Rood verspringt bij een goed antwoord, en `width`/`left` laten de browser de indeling opnieuw berekenen |
| `ToetsMode.tsx:691, 836, 922` balken | `width` | 300-500 ms | **Aanpassen** naar `transform: scaleX()`. Regel 922 beweegt nu nooit: de balk staat er meteen op eindstand |
| `ToetsMode.tsx:709` bolletjes | Huidige bolletje groter | 200 ms | **Houden** |
| `ChapterCard.tsx:16-27`, `page.tsx:74` (hoofdstuk), `ChapterToetsSection.tsx:33` | Kaart omhoog, foto groter, schaduw, icoon groter, kleurwissel | 300 ms | **Aanpassen.** Vijf effecten tegelijk op één kaart; omhoog plus schaduw is genoeg. Op een telefoon ziet niemand dit |
| `loading.tsx` (hoofdstuk en paragraaf) | Grijs skelet pulseert | 2 s, eindeloos | **Houden**, alleen met opacity en stil bij minder beweging |
| `QuestionCard.tsx:158`, `QuestionSection.tsx:85, 226`, `ConceptChip.tsx:95` | Tooltip schaalt in | 150 ms | **Houden** |
| `button.tsx:7`, `error.tsx`, `not-found.tsx`, `AIQuestionGenerator.tsx:276` | Knop drukt in | 150 ms | **Houden.** Dit is goede feedback |
| `ParagraphSidebar.tsx:36`, `ToetsMode.tsx:942` | Pijltje of kruisje draait | 150-200 ms | **Houden** |
| `AIBuddyChat.tsx:61` | Vloeiend naar beneden scrollen | browser | **Houden**, maar `auto` bij minder beweging (JS luistert daar niet vanzelf naar) |
| `dialog.tsx`, `sheet.tsx` | In en uit | 100-200 ms | Staan in de code maar worden nergens gebruikt |

Los daarvan staat er 48 keer `transition-all`. Dat animeert ook dingen die je niet bedoelt. Noem liever de eigenschap: `transition-colors`, `transition-transform`.

## Waar beweging ontbreekt en wel iets zou zeggen

1. **Antwoord nagekeken** (`QuestionCard.tsx:182, 231`). De antwoorden verdwijnen en er staat ineens een ander blok. Bij een fout antwoord kun je je eigen keuze dus niet meer naast het goede leggen. Dit is het belangrijkste punt, en het is meer dan animatie: de opties moeten blijven staan.
2. **Niveau of paragraaf af.** Er is geen enkel moment waarop de app zegt dat iets klaar is, of wat de volgende stap is.
3. **Volgende vraag in de toets** (`ToetsMode.tsx:275, 301, 319`). De tekst wisselt zonder overgang en Terug voelt hetzelfde als Volgende.
4. **Oefentoets openen** (`ChapterToetsSection.tsx:62`). Het paneel opent onder de kaarten. Getest op 390 bij 844 px met de kaart midden in beeld: de kop van het paneel staat op 795 px, dus je ziet bijna niets gebeuren. Naar het paneel scrollen is hier nuttiger dan een animatie.
5. **Cijfer.** Het komt binnen als een gewoon paneel. Een 4,4 krijgt knalrood en een kruis.
6. **Buffy zelf.** De mascotte is een emoji van een bizon, die er op elk apparaat anders uitziet. Hij kan niet reageren.

## Vijf principes

1. **Beweging zegt iets.** Goed of fout, waar moet ik kijken, waar kom ik vandaan. Kun je niet uitleggen wat een beweging zegt, dan gaat hij eruit.
2. **Nooit wachten op een animatie.** De eindtoestand staat meteen in de pagina en knoppen werken direct. Richtlijn: tot 300 ms voor gewone dingen, tot een seconde voor feedback, alleen langer bij iets zeldzaams.
3. **Hoe vaker, hoe kleiner.** Een goed antwoord komt honderden keren langs, een paragraaf afronden niet. Daar hoort het grote gebaar.
4. **Rustig in de toets, vriendelijk bij fout.** Tijdens de toets loopt er niets door. Bij een fout antwoord schudt er niets en wordt niet de hele kaart rood.
5. **Goedkoop en uit te zetten.** Alleen `transform` en `opacity`, geen blur of schaduw animeren, geen extra pakket. Bij "minder beweging" blijft alleen een korte overvloei over, en de informatie zit ook in tekst.

## Zo gaat een variant naar de app

Elke variant in het lab is één losse functie, bijvoorbeeld `playCorrectNod(s, m)`. De naam staat tussen haken in de gekopieerde keuzes. Drie stukken gaan mee: de klasse `Motion` (zo'n 90 regels, regelt minder beweging, afbreken en opruimen op één plek), `buffySVG` met zijn CSS, en de gekozen functies. In React zet je de eindtoestand via state en start je de functie in een `useEffect` met een ref; `reset()` hoort in de cleanup.

Volgorde die ik zou aanhouden: eerst "minder beweging" en het knipperen van de timer, dan het blijven staan van de antwoorden, daarna Buffy als SVG, en pas dan de rest.

## Wat nog open staat

- **Fout: "Bijna!"** is vriendelijk, maar klopt niet bij elk fout antwoord. "Nog niet" kan ook. Dat is een taalkeuze voor Mike.
- **"Kaart wordt kop"** kan volgens de meegeleverde Next-documentatie met `<ViewTransition>` zonder configuratie. Dat is niet in deze app geprobeerd.
- **Snelheid op een echte Chromebook** is niet gemeten. De keuze voor alleen `transform` en `opacity` maakt problemen onwaarschijnlijk. Uitzonderingen zijn de lijntjes die zichzelf tekenen (vinkje, pijl, liaan, kring); die zijn klein. De liaan is het zwaarst.
