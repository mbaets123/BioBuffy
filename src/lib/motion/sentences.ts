/**
 * De AI stuurt tekst in kleine stukjes. We laten pas iets zien als er een hele zin of regel is,
 * zodat er niets verspringt terwijl je leest.
 */

/** Einde van een zin (met aanhalingstekens, sterretjes en emoji erachteraan) of van een regel. */
const BOUNDARY = /[.!?…]+["'”’)*_]*(?:[ ]?\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}\p{Emoji_Modifier}]*)*(?=\s)|\n/gu;
/** Hier eindigt geen zin: een afkorting, of het nummer van een lijstje ("1."). */
const NO_END = /(?:(?:^|[\s(])(?:bijv|bv|o\.a|d\.w\.z|m\.a\.w|t\.o\.v|i\.p\.v|ca|nr|blz|evt|enz|max|min)|(?:^|\n)\s*(?:\*\*)?\d+)\.$/i;
/** Zonder punt in zicht laten we na zoveel tekens toch een stuk zien. */
const MAX_WAIT = 180;

/** Plekken waar een zin of regel ophoudt, oplopend. */
function boundaries(text: string): number[] {
  return [...text.matchAll(BOUNDARY)]
    .map((match) => match.index + match[0].length)
    .filter((end) => !NO_END.test(text.slice(0, end)));
}

/** Vetgedrukte tekst mag niet halverwege afgekapt worden: dan zie je losse sterretjes. */
const isWhole = (text: string) => (text.match(/\*\*/g)?.length ?? 0) % 2 === 0;

/** Het deel van een binnenkomend antwoord dat klaar is om te lezen. */
export function readyText(text: string): string {
  const end = boundaries(text).findLast((at) => isWhole(text.slice(0, at))) ?? 0;
  // In vaste stappen, zodat ook een lange zin in stukken komt en niet per woord
  const steps = Math.floor((text.length - end) / MAX_WAIT);
  const space = steps > 0 ? text.lastIndexOf(" ", end + steps * MAX_WAIT) : -1;
  return space > end && isWhole(text.slice(0, space)) ? text.slice(0, space) : text.slice(0, end);
}

export function splitSentences(text: string): string[] {
  const cuts = [0, ...boundaries(text), text.length];
  return cuts.slice(1).map((end, i) => text.slice(cuts[i], end)).filter(Boolean);
}

interface HastNode {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

/**
 * Rehype-plugin: zet elke zin in een eigen <span class="zin">. React laat bestaande zinnen
 * staan en voegt alleen nieuwe toe, dus alleen die komen zacht in beeld.
 */
export function rehypeSentences() {
  const wrap = (node: HastNode) => {
    node.children = node.children?.flatMap((child): HastNode[] => {
      if (child.type !== "text" || !child.value?.trim()) {
        wrap(child);
        return [child];
      }
      return splitSentences(child.value).map((value) => ({
        type: "element",
        tagName: "span",
        properties: { className: ["zin"] },
        children: [{ type: "text", value }],
      }));
    });
  };
  return wrap;
}
