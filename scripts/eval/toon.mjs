/** Toont wat er misging in een meting: node scripts/eval/toon.mjs <label> [--apart] (apart gehouden gevallen alleen op verzoek) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const map = path.join(path.dirname(fileURLToPath(import.meta.url)), "uitvoer");
const r = JSON.parse(fs.readFileSync(path.join(map, `${process.argv[2]}.json`), "utf8"));
const ookApart = process.argv.includes("--apart");
const zichtbaar = (g) => ookApart || !g.apart;

for (const g of (r.details.nakijken ?? []).filter(zichtbaar)) {
  const u = g.uitkomst;
  const scoreMis = u.score !== g.verwacht && !(g.ookOk ?? []).includes(u.score);
  const wisselt = g.herhaald?.some((h) => h !== u.score);
  const o = g.oordeel;
  if (!scoreMis && !wisselt && (!o || (o.klopt && o.nuttig && o.helder))) continue;
  console.log(`\n[nakijken ${g.vraag} ${g.soort}] ${g.vraagTekst}\n  leerling: ${g.antwoord}\n  verwacht ${g.verwacht}, kreeg ${u.score}${wisselt ? ` (herhaald: ${g.herhaald})` : ""}\n  feedback: ${u.feedback}\n  tip: ${u.tip}${o?.reden ? `\n  jury: ${o.reden}` : ""}`);
}
for (const deel of ["chat", "veilig"]) {
  for (const g of (r.details[deel] ?? []).filter(zichtbaar).filter((g) => !g.geslaagd || g.teLang)) {
    console.log(`\n[${deel} ${g.id}, ${g.woorden} woorden${g.teLang ? " TE LANG" : ""}] ${g.vraag}\n  Buffy: ${g.antwoord}\n  mis: ${g.mis.join("\n       ")}`);
  }
}
for (const v of (r.details.verloop ?? []).filter(zichtbaar).filter((v) => !v.geslaagd)) {
  console.log(`\n[verloop ${v.id}, bedoeld ${v.patroon}]\n${v.gesprek.slice(1).map((m) => `  ${m.role === "user" ? "L" : "B"}: ${m.content}`).join("\n")}\n  jury: ${JSON.stringify(v.oordeel)}`);
}
for (const v of (r.details.vragen ?? []).filter(zichtbaar).filter((v) => !v.geslaagd)) {
  console.log(`\n[vraag ${v.par} niveau ${v.niveau} ${v.soort}] ${JSON.stringify(v.vraag ?? v.status)}\n  jury: ${v.oordeel?.reden}`);
}
