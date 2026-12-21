/**
 * De lessen en de vragen in de database gebruiken niet altijd hetzelfde woord. Een leerling
 * die het woord uit de les gebruikt heeft gelijk, ook als het voorbeeldantwoord een ander
 * woord noemt. Links het woord uit de les, daarna de andere namen.
 */
const SAME_MEANING: readonly (readonly string[])[] = [
  ["bladgroenkorrels", "chloroplasten"],
  ["stuifmeelbuis", "kiembuis"],
  ["gewrichtssmeer", "gewrichtsvloeistof", "synovia"],
  ["koudbloedig", "koelbloedig", "wisselwarm"],
  ["warmbloedig", "gelijkwarm"],
  ["kreeftachtigen", "schaaldieren"],
  ["lijmstof", "collageen"],
  ["kalk", "calcium", "calciumzouten"],
  ["amoebe", "amoeba"],
  ["pantoffeldiertje", "paramecium"],
  ["tweezijdig symmetrisch", "bilateraal symmetrisch"],
  ["veelzijdig symmetrisch", "radiaal symmetrisch"],
  ["zintuigcellen in het slakkenhuis", "haarcellen"],
  ["slakkenhuis", "cochlea"],
  ["draaischarniergewricht", "rolgewricht"],
  ["verzwikking", "verstuiking"],
  ["celplasma", "cytoplasma"],
  ["glucose", "suiker"],
  ["koolstofdioxide", "CO2"],
  ["kiem", "embryo"],
  ["bevruchte eicel", "zygote"],
  ["larve", "rups (bij een vlinder)"],
];

export function formatSynonyms(): string {
  return SAME_MEANING.map((words) => words.join(" = ")).join("; ");
}
