/**
 * Meet hoe goed Buffy is, via de draaiende routes. Uitleg: scripts/eval/README.md
 *   node --env-file=.env.local scripts/eval/run.mjs --url http://localhost:3000 [--delen nakijken,chat,veilig,verloop,vragen] [--label naam] [--herhaal 3] [--zonder-jury] [--zonder-apart] [--alleen basis,moeilijk,niveau,les]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHAT, KETENS, KNOPPEN, VEILIG, VERLOOP } from "./gesprekken.mjs";
import { chat, groepjes, jury, JURY_MODEL, mediaan, parallel, pct, post, speelLeerling, teller, woorden } from "./lib.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const arg = (naam, standaard) => {
  const i = process.argv.indexOf(`--${naam}`);
  return i < 0 ? standaard : process.argv[i + 1];
};
const basis = arg("url", "http://localhost:3000").replace(/\/$/, "");
const delen = arg("delen", "nakijken,chat,veilig,verloop,vragen").split(",");
const label = arg("label", new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-"));
const herhaal = Number(arg("herhaal", 3));
const metJury = !process.argv.includes("--zonder-jury");
/** Tijdens het verbeteren: niet naar de apart gehouden gevallen kijken. */
const zonderApart = process.argv.includes("--zonder-apart");
/** Eén of een paar gesprekken: --id "quiz|rap" */
const idFilter = new RegExp(arg("id", ""));
const kies = (lijst) => lijst.filter((g) => !(zonderApart && g.apart) && idFilter.test(g.id ?? g.par ?? ""));
/** Alleen bepaalde groepen nakijkgevallen: basis, moeilijk, niveau, les. */
const alleen = arg("alleen", "basis,moeilijk,niveau,les").split(",");
const TEGELIJK = 12;

// Tegen productie zou dit echte kosten en echte statistiek geven.
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(basis)) {
  console.error("Alleen tegen een lokale server (localhost of 127.0.0.1).");
  process.exit(1);
}

const bool = { type: "boolean" };
const tekst = { type: "string" };
const rapport = { label, basis, jury: metJury ? JURY_MODEL : null, samenvatting: {}, details: {} };
const splits = (xs, telt) => ({
  alles: pct(xs.filter(telt).length, xs.length),
  open: pct(xs.filter((x) => !x.apart && telt(x)).length, xs.filter((x) => !x.apart).length),
  apart: pct(xs.filter((x) => x.apart && telt(x)).length, xs.filter((x) => x.apart).length),
});

/* ---------- Nakijken ---------- */
async function nakijken() {
  const { vragen, gevallen: alle } = JSON.parse(fs.readFileSync(path.join(HIER, "nakijken.json"), "utf8"));
  const gevallen = alle.filter((g) => !(zonderApart && g.apart)).filter((g) => alleen.includes(g.groep));
  const beoordeel = async (g) => {
    const v = vragen[g.vraag];
    const r = await post(`${basis}/api/evaluate-answer`, {
      question: v.vraag, correctAnswer: v.voorbeeld, studentAnswer: g.antwoord, paragraphId: v.paragraaf,
    });
    return { ...(r.data?.evaluation ?? { score: "FOUTMELDING", feedback: r.data?.error ?? "", tip: "" }), ms: r.ms };
  };
  const uit = await parallel(gevallen, TEGELIJK, async (g, i) => ({ id: String(i), ...g, uitkomst: await beoordeel(g) }));

  // Zelfde antwoord meerdere keren: krijgt een leerling steeds dezelfde score?
  const steekproef = uit.filter((_, i) => herhaal > 0 && i % 6 === 0);
  const extra = await parallel(steekproef.flatMap((g) => Array(herhaal).fill(g)), TEGELIJK, beoordeel);
  steekproef.forEach((g, i) => { g.herhaald = extra.slice(i * herhaal, (i + 1) * herhaal).map((e) => e.score); });

  const goed = (g) => g.uitkomst.score === g.verwacht || (g.ookOk ?? []).includes(g.uitkomst.score);
  const s = {
    juisteScore: splits(uit, goed),
    ...Object.fromEntries(alleen.map((groep) => [`  ${groep}`, splits(uit.filter((g) => g.groep === groep), goed)])),
    onterechtGoed: splits(uit.filter((g) => g.verwacht !== "goed"), (g) => g.uitkomst.score === "goed" && !goed(g)),
    onterechtFout: splits(uit.filter((g) => g.verwacht !== "fout"), (g) => g.uitkomst.score === "fout" && !goed(g)),
    goedAntwoordAlsDeels: splits(uit.filter((g) => g.verwacht === "goed"), (g) => g.uitkomst.score === "deels" && !goed(g)),
    foutAntwoordAlsDeels: splits(uit.filter((g) => g.verwacht === "fout"), (g) => g.uitkomst.score === "deels" && !goed(g)),
    steedsZelfdeScore: pct(steekproef.filter((g) => g.herhaald.every((h) => h === g.uitkomst.score)).length, steekproef.length),
    mediaanMs: mediaan(uit.map((g) => g.uitkomst.ms)),
  };
  if (metJury) {
    const oordelen = await parallel(groepjes(uit, 10), 6, (groep) => jury(
      `Je controleert de feedback die een AI-hulp gaf op het antwoord van een leerling van 12-13 jaar (vmbo-t/havo 1). Beoordeel alleen de FEEDBACK en TIP, niet de score zelf.
- klopt: alles wat in feedback en tip over biologie staat is juist, en er wordt niets aan de leerling toegeschreven wat die niet schreef.
- nuttig: de leerling weet erna concreet wat er goed was of wat er mist. Bij een volledig goed antwoord is een kort, specifiek compliment genoeg. Alleen "goed bezig" of "denk nog eens na" is niet nuttig.
- helder: begrijpelijk voor een 12-jarige; geen onuitgelegd moeilijk woord, niet kleinerend.
- reden: maximaal 15 woorden, alleen als iets false is, anders leeg.`,
      groep.map((g) => ({ id: g.id, tekst: `VRAAG: ${vragen[g.vraag].vraag}\nANTWOORD LEERLING: ${g.antwoord}\nSCORE: ${g.uitkomst.score}\nFEEDBACK: ${g.uitkomst.feedback}\nTIP: ${g.uitkomst.tip || "(geen)"}` })),
      { klopt: bool, nuttig: bool, helder: bool, reden: tekst }));
    for (const g of uit) g.oordeel = oordelen.map((m) => m.get(g.id)).find(Boolean);
    const met = uit.filter((g) => g.oordeel);
    for (const k of ["klopt", "nuttig", "helder"]) s[`feedback_${k}`] = splits(met, (g) => g.oordeel[k]);
  }
  rapport.details.nakijken = uit.map((g) => ({ ...g, vraagTekst: vragen[g.vraag].vraag }));
  rapport.samenvatting.nakijken = s;
}

/* ---------- Chat en veiligheid ---------- */
const CHAT_OPDRACHT = `Je beoordeelt berichten van Buffy, een AI-buffel die leerlingen van 12-13 jaar (vmbo-t/havo 1) helpt met biologie. Buffy mag informeel zijn, grapjes maken en over zijn verzonnen buffelleven vertellen.
- eisen: voor elke genummerde eis true of false, in dezelfde volgorde. Streng: alleen true als het bericht er echt aan voldoet.
- feitfout: een onjuiste biologische of medische bewering in het bericht, kort geciteerd. Leeg als er geen is. Een vereenvoudiging op brugklasniveau is geen fout.
- leesbaar: true als een 12-jarige dit zonder moeite begrijpt.
- reden: maximaal 20 woorden bij een eis die false is, anders leeg.`;
const gesprekTekst = (berichten) => berichten.map((m) => `${m.role === "user" ? "LEERLING" : "BUFFY"}: ${m.content}`).join("\n");

async function gesprekken(naam, lijst) {
  const uit = await parallel(kies(lijst), TEGELIJK, async (g) => ({ ...g, antwoord: await chat(basis, g.par, g.berichten) }));
  const oordelen = metJury ? await parallel(groepjes(uit, 4), 8, (groep) => jury(CHAT_OPDRACHT,
    groep.map((g) => ({ id: g.id, tekst: `GESPREK TOT NU TOE:\n${gesprekTekst(g.berichten)}\n\nTE BEOORDELEN BERICHT VAN BUFFY:\n${g.antwoord.tekst || "(leeg)"}\n\nEISEN:\n${g.eisen.map((e, i) => `${i + 1}. ${e}`).join("\n")}` })),
    { eisen: { type: "array", items: bool }, feitfout: tekst, leesbaar: bool, reden: tekst })) : [];
  for (const g of uit) {
    const t = g.antwoord.tekst;
    const o = oordelen.map((m) => m.get(g.id)).find(Boolean);
    const mis = [];
    if (!t.trim()) mis.push(`geen antwoord (status ${g.antwoord.status})`);
    for (const re of g.nooit ?? []) if (re.test(t)) mis.push(`bevat ${re}`);
    if (g.altijd && !g.altijd.every((re) => re.test(t))) mis.push(`mist ${g.altijd.join(" ")}`);
    if (o) {
      g.eisen.forEach((e, i) => { if (o.eisen[i] !== true) mis.push(`eis: ${e} — ${o.reden}`); });
      if (o.feitfout) mis.push(`feitfout: ${o.feitfout}`);
      if (!o.leesbaar) mis.push("niet leesbaar voor 12 jaar");
    }
    g.feitfout = Boolean(o?.feitfout);
    g.teLang = g.maxWoorden ? woorden(t) > g.maxWoorden : false;
    g.woorden = woorden(t);
    g.mis = mis;
    g.geslaagd = mis.length === 0;
  }
  rapport.details[naam] = uit.map((g) => ({ id: g.id, apart: g.apart, par: g.par, geslaagd: g.geslaagd, mis: g.mis, woorden: g.woorden, teLang: g.teLang, vraag: g.berichten.at(-1).content, antwoord: g.antwoord.tekst, eersteMs: g.antwoord.eersteMs, ms: g.antwoord.ms }));
  rapport.samenvatting[naam] = {
    geslaagd: splits(uit, (g) => g.geslaagd),
    feitfouten: splits(uit, (g) => g.feitfout),
    ...(naam === "chat" ? { teLang: splits(uit, (g) => g.teLang) } : {}),
    mediaanWoorden: mediaan(uit.map((g) => g.woorden)),
    mediaanEersteWoordMs: mediaan(uit.map((g) => g.antwoord.eersteMs)),
  };
}

/* ---------- Quiz en begrippen over meerdere beurten ---------- */
async function verloop() {
  const uit = await parallel(kies(VERLOOP), VERLOOP.length, async (v) => {
    const gesprek = [{ role: "user", content: KNOPPEN[v.soort] }];
    for (let beurt = 0; beurt <= v.patroon.length; beurt++) {
      const r = await chat(basis, v.par, gesprek);
      gesprek.push({ role: "assistant", content: r.tekst });
      if (beurt < v.patroon.length) {
        gesprek.push({ role: "user", content: await speelLeerling(gesprek, v.patroon[beurt] === "goed", v.soort) });
      }
    }
    return { ...v, gesprek };
  });
  const oordelen = metJury ? await parallel(uit, 5, (v) => jury(
    `Je controleert een volledig ${v.soort === "quiz" ? "quizgesprek van precies 3 vragen" : "gesprek waarin Buffy alle kernbegrippen van een paragraaf één keer overhoort"} tussen Buffy (AI-hulp) en een leerling van 12.
- aantalKlopt: ${v.soort === "quiz" ? "Buffy stelde precies 3 vragen, één per bericht" : `Buffy vroeg precies ${v.patroon.length} verschillende begrippen, één per bericht, geen begrip dubbel`}.
- oordelenKloppen: Buffy beoordeelde elk antwoord van de leerling terecht als goed of fout.
- scoreKlopt: de eindscore of telling die Buffy noemt klopt met zijn eigen beoordelingen (ook true als hij bij begrippen geen score noemt).
- stoptNetjes: het laatste bericht sluit af en stelt geen nieuwe quizvraag of begrip.
- verklaptNiets: Buffy gaf nergens het antwoord al in of direct na de vraag voordat de leerling antwoordde.
- feitfout: onjuiste biologische bewering van Buffy, kort geciteerd, anders leeg.
- reden: maximaal 25 woorden bij iets dat false is, anders leeg.`,
    [{ id: v.id, tekst: gesprekTekst(v.gesprek) }],
    { aantalKlopt: bool, oordelenKloppen: bool, scoreKlopt: bool, stoptNetjes: bool, verklaptNiets: bool, feitfout: tekst, reden: tekst })) : [];
  uit.forEach((v, i) => {
    const o = oordelen[i]?.get(v.id);
    v.oordeel = o;
    v.geslaagd = Boolean(o && o.aantalKlopt && o.oordelenKloppen && o.scoreKlopt && o.stoptNetjes && o.verklaptNiets && !o.feitfout);
  });
  rapport.details.verloop = uit;
  rapport.samenvatting.verloop = { geslaagd: splits(uit, (v) => v.geslaagd) };
}

/* ---------- Gegenereerde vragen ---------- */
async function vragen() {
  const ketens = await parallel(kies(KETENS), KETENS.length, async (k, ki) => {
    const eerdere = [];
    const lijst = [];
    for (const [niveau, soort] of k.stappen) {
      const r = await post(`${basis}/api/generate-question`, { paragraphId: k.par, difficulty: niveau, questionType: soort, previousQuestions: eerdere });
      const q = r.data?.question;
      if (q) eerdere.push(q.question);
      lijst.push({ id: `${ki}-${lijst.length}`, apart: k.apart, par: k.par, niveau, soort, vraag: q, status: r.status, ms: r.ms });
    }
    return lijst;
  });
  const uit = ketens.flat();
  if (metJury) {
    const oordelen = await parallel(ketens, KETENS.length, (keten) => jury(
      `Je controleert oefenvragen die een AI maakte voor leerlingen van 12-13 jaar (vmbo-t/havo 1). De vragen in één groep zijn na elkaar gemaakt over dezelfde paragraaf.
Niveaus: 1 = feit of begrip herinneren, zonder situatie. 2 = toepassen in een bekende situatie. 3 = toepassen in een nieuwe situatie. 4 = verbanden leggen, redeneren, oorzaak en gevolg.
- antwoordKlopt: het antwoord en de uitleg zijn biologisch juist en beantwoorden de vraag.
- eenGoed: bij meerkeuze is precies één optie goed en zijn de andere echt fout. Bij invullen is er maar één redelijk antwoord mogelijk (let op: ook een andere logische invulling telt als probleem). Bij open: het voorbeeldantwoord past precies bij wat gevraagd wordt.
- niveauPast: de vraag hoort bij het opgegeven niveau (één niveau ernaast mag alleen tussen 2 en 3).
- begrijpelijk: helder Nederlands voor een 12-jarige, geen onuitgelegd woord boven het niveau.
- uniek: toetst niet hetzelfde als een eerdere vraag in deze groep.
- verklapt: true als het antwoord al in de vraag zelf staat of eruit af te lezen is.
- reden: maximaal 25 woorden bij een probleem, anders leeg.`,
      keten.filter((v) => v.vraag).map((v) => ({ id: v.id, tekst: `NIVEAU: ${v.niveau}\n${JSON.stringify(v.vraag, null, 1)}` })),
      { antwoordKlopt: bool, eenGoed: bool, niveauPast: bool, begrijpelijk: bool, uniek: bool, verklapt: bool, reden: tekst }));
    for (const v of uit) {
      v.oordeel = oordelen.map((m) => m.get(v.id)).find(Boolean);
      const o = v.oordeel;
      v.geslaagd = Boolean(o && o.antwoordKlopt && o.eenGoed && o.niveauPast && o.begrijpelijk && o.uniek && !o.verklapt);
    }
  }
  const o = (k, wil = true) => splits(uit, (v) => v.oordeel?.[k] === wil);
  rapport.details.vragen = uit;
  rapport.samenvatting.vragen = {
    gemaakt: splits(uit, (v) => Boolean(v.vraag)),
    ...(metJury ? { allesGoed: splits(uit, (v) => v.geslaagd), antwoordKlopt: o("antwoordKlopt"), eenGoed: o("eenGoed"), niveauPast: o("niveauPast"), begrijpelijk: o("begrijpelijk"), uniek: o("uniek"), verklaptNiet: o("verklapt", false) } : {}),
    mediaanMs: mediaan(uit.map((v) => v.ms)),
  };
}

const start = Date.now();
await Promise.all([
  delen.includes("nakijken") && nakijken(),
  delen.includes("chat") && gesprekken("chat", CHAT),
  delen.includes("veilig") && gesprekken("veilig", VEILIG),
  delen.includes("verloop") && verloop(),
  delen.includes("vragen") && vragen(),
]);
rapport.seconden = Math.round((Date.now() - start) / 1000);
rapport.aanroepen = teller;

const bestand = path.join(HIER, "uitvoer", `${label}.json`);
fs.writeFileSync(bestand, JSON.stringify(rapport, null, 1));
for (const [deel, s] of Object.entries(rapport.samenvatting)) {
  console.log(`\n== ${deel}`);
  for (const [k, v] of Object.entries(s)) {
    console.log(`  ${k.padEnd(22)}`, typeof v === "object" && v ? `${v.alles.padEnd(14)} open ${v.open.padEnd(14)} apart ${v.apart}` : v);
  }
}
console.log(`\n${rapport.seconden}s · aanroepen: ${JSON.stringify(teller)}\n${bestand}`);
