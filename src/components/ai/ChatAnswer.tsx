"use client";

import { memo, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { rehypeSentences } from "@/lib/motion/sentences";

/** De AI kan elke link verzinnen. Alleen deze ene, waar Buffy zelf naar verwijst, is klikbaar. */
const ALLOWED_LINK = /^https:\/\/(www\.)?kindertelefoon\.nl(\/|$)/;

const COMPONENTS: Components = {
  // pre-line: anders plakt markdown de regels van een rap aan elkaar
  p: ({ children }) => <p className="mb-2 whitespace-pre-line last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 ml-4 list-disc last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 ml-4 list-decimal last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="mb-0.5">{children}</li>,
  strong: ({ children }) => <strong className="font-bold">{children}</strong>,
  h1: ({ children }) => <p className="mb-1 font-bold text-base">{children}</p>,
  h2: ({ children }) => <p className="mb-1 font-bold text-base">{children}</p>,
  h3: ({ children }) => <p className="mb-1 font-bold">{children}</p>,
  code: ({ children }) => <code className="rounded bg-black/10 px-1 py-0.5 text-xs">{children}</code>,
  a: ({ children, href }) =>
    href && ALLOWED_LINK.test(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">
        {children}
      </a>
    ) : (
      <>{children}</>
    ),
  img: () => null,
};

const SENTENCES = [rehypeSentences];

/**
 * Een antwoord van Buffy. Komt het nu binnen (`live`), dan verschijnt het zin voor zin. Dat
 * blijft zo als het af is, anders zou de laatste zin een sprong maken. Een bewaard gesprek staat
 * er gewoon.
 */
export const ChatAnswer = memo(function ChatAnswer({ content, live }: { content: string; live: boolean }) {
  const [bySentence] = useState(live);
  return (
    <ReactMarkdown components={COMPONENTS} rehypePlugins={bySentence ? SENTENCES : undefined}>
      {content}
    </ReactMarkdown>
  );
});
