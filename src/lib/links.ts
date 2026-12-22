/**
 * Buffy geeft geen links. De lesstof komt uit een database en een gesprek uit de browser:
 * wie daar iets in weet te zetten, zou Buffy anders een phishinglink kunnen laten doorgeven.
 * Daarom halen we adressen in code weg en vertrouwen we niet op de prompt.
 */
const ALLOWED_RE = /^(https?:\/\/)?(www\.)?kindertelefoon\.nl\/?$/i;

/** Zonder "de", "en", "is": anders wordt "plant.De" (spatie vergeten) als adres gezien. */
const TLDS =
  "com|nl|net|org|info|biz|eu|io|app|dev|xyz|top|site|online|shop|store|link|click|live|ru|cn|tk|ly|gg|co|uk|page|club|ai|be|me|cc|tv|pro|vip|win";

const LINK_RE = new RegExp(
  [
    String.raw`[a-z][a-z0-9+.-]*:\/\/[^\s)\]>]+`,
    String.raw`(?:javascript|mailto|data|tel):[^\s)\]>]+`,
    String.raw`www\.[^\s)\]>]+`,
    String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`,
    String.raw`(?:[a-z0-9-]+\.)+(?:${TLDS})(?![\p{L}\d-])(?:[/?#:][^\s)\]>]*)?`,
    String.raw`(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s)\]>]+`,
  ].join("|"),
  "giu"
);

export const LINK_REMOVED = "(link weggehaald)";

const SUBSCRIPT = "₀₁₂₃₄₅₆₇₈₉";

/** "$CO_2$" en "$H_{2}O$" → CO₂ en H₂O. De AI schrijft soms LaTeX, en dat ziet een leerling letterlijk. */
export function plainFormulas(text: string): string {
  return text.replace(/\$([^$\s]{1,40})\$/g, (_, formula: string) =>
    formula
      .replace(/\\(?:text|mathrm)\{([^}]*)\}/g, "$1")
      .replace(/_\{?(\d+)\}?/g, (__, digits: string) => [...digits].map((d) => SUBSCRIPT[Number(d)]).join("")));
}

export function stripLinks(text: string): string {
  return plainFormulas(text)
    .replace(LINK_RE, (match) => {
      const address = match.replace(/[.,!?;:*_'"]+$/, "");
      const rest = match.slice(address.length);
      return (ALLOWED_RE.test(address) ? "kindertelefoon.nl" : LINK_REMOVED) + rest;
    })
    // [tekst](adres) → tekst: na de vervanging is er niets meer om naartoe te gaan
    .replace(/\[([^\]]*)\]\((?:\(link weggehaald\)|kindertelefoon\.nl)[^)]*\)/g, (whole, label: string) =>
      whole.includes("kindertelefoon.nl") ? "kindertelefoon.nl" : label);
}

/**
 * Zelfde filter voor tekst die in stukjes binnenkomt. Een adres kan over twee stukjes
 * verdeeld zijn, dus het laatste onafgemaakte woord blijft staan tot er een spatie volgt.
 */
export function createLinkFilter(fix?: (text: string) => string) {
  let pending = "";
  return {
    push(chunk: string): string {
      pending = fix ? fix(pending + chunk) : pending + chunk;
      // Een open markdown-link "[klik hier](..." bevat zelf spaties: wachten tot hij dicht is
      const open = pending.search(/\[[^\]\n]{0,80}(?:\](?:\(\S{0,300})?)?$/);
      let cut = open >= 0 ? open : pending.search(/\S*$/);
      // "2 van de 3 goed" moet heel binnen zijn voordat fix hem kan controleren
      if (fix) cut = Math.min(cut, pending.match(/\d+(?:\s[\s\p{L}\d]{0,28})?$/u)?.index ?? cut);
      const ready = pending.slice(0, cut);
      pending = pending.slice(cut);
      return stripLinks(ready);
    },
    flush(): string {
      const rest = stripLinks(pending);
      pending = "";
      return rest;
    },
  };
}
