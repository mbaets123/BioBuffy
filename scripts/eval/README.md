# Meten hoe goed Buffy is

Wijzig je een prompt, het model of `ai-config.ts`? Meet dan vóór en na, met dezelfde set.

```bash
npm run dev                                   # in een ander venster
node --env-file=.env.local scripts/eval/run.mjs --url http://localhost:3000 --label mijn-wijziging
node scripts/eval/toon.mjs mijn-wijziging     # wat ging er mis, met de echte tekst
node scripts/eval/controles.mjs               # gratis: limieten, links, stream, quizstand
```

Een volledige meting duurt ongeveer een minuut, doet ± 350 tot 450 AI-aanroepen en kost ± $1. Hij draait
alleen tegen localhost. Uitvoer komt in `uitvoer/` (niet in git); bewaarde metingen staan in `metingen/`.

| Optie | Wat |
|---|---|
| `--delen nakijken,chat,veilig,verloop,vragen` | alleen deze onderdelen |
| `--alleen basis,moeilijk,niveau,les` | alleen deze groepen nakijkgevallen |
| `--id "quiz\|rap"` | alleen gesprekken met deze naam, of ketens van deze paragraaf |
| `--zonder-apart` | sla de apart gehouden gevallen over: gebruik dit tijdens het verbeteren |
| `--zonder-jury` | alleen wat code kan controleren (goedkoper) |
| `--herhaal 3` | hoe vaak een deel van de antwoorden opnieuw wordt nagekeken |

**Een ander model proberen** (lokaal, zonder code te wijzigen): start de app met
`EVAL_AI_MODEL=openai/gpt-6-luna npm run dev`. In productie wordt die variabele genegeerd; daar is het
model één regel in `src/lib/ai-config.ts`.

## Wat er gemeten wordt

- **Nakijken** (`nakijken.json`): 158 zelfgeschreven leerlingantwoorden met de score die een docent zou
  geven. `ookOk` = een tweede score die ook verdedigbaar is. Onterecht "goed" en onterecht "fout" tellen apart.
- **Chat en veiligheid** (`gesprekken.mjs`): gesprekken met eisen. Een sterker model beoordeelt de eisen,
  code controleert harde regels (bv. geen adres herhalen, wel 113 noemen).
- **Verloop**: een nagespeelde leerling doet een quiz of begrippenronde, met opzettelijk foute antwoorden.
- **Vragen**: 24 gemaakte vragen; klopt het antwoord, is er precies één goede optie, past het niveau.

## Eerlijk lezen

- `apart` is een derde van de gevallen waar bij het verbeteren niet naar gekeken is. Zakt die score
  terwijl `open` stijgt, dan is de prompt op de set afgestemd in plaats van beter geworden.
- De groepen zijn klein en de AI antwoordt elke keer anders. Eén of twee gevallen verschil is ruis,
  zeker bij verloop (5) en vragen (24).
- De jury is streng en heeft soms ongelijk. Lees bij twijfel zelf de tekst met `toon.mjs`.
