"use client";

import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { clearStored, useStoredState } from "@/lib/use-stored-state";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AIBuddyChatProps {
  paragraphId: string;
}

/** `fresh` begint een nieuw gesprek, omdat Buffy anders op het vorige onderwerp doorgaat. */
const IDEAS: { emoji: string; label: string; fresh: boolean; prompt: string }[] = [
  { emoji: "📋", label: "Samenvatting", fresh: false, prompt: "Geef me een korte samenvatting van deze paragraaf in bullet points" },
  { emoji: "🧠", label: "Oefen begrippen", fresh: true, prompt: "Oefen met mij de kernbegrippen van deze paragraaf! Noem steeds één begrip en laat mij de definitie geven." },
  { emoji: "🎲", label: "Quiz: 3 vragen", fresh: true, prompt: "Start een quiz van precies 3 willekeurige vragen over deze paragraaf. Stel ze één voor één en houd de score bij." },
  { emoji: "🌍", label: "Voorbeeld uit jouw wereld", fresh: true, prompt: "Ik wil de lesstof uitgelegd krijgen met een voorbeeld uit mijn eigen wereld. Vraag me eerst kort: welk onderwerp vind ik leuk? (bijv. sport, games, muziek, koken, dieren...) en gebruik dat dan als voorbeeld." },
  { emoji: "👴", label: "Leg uit aan opa", fresh: false, prompt: "Leg de lesstof van deze paragraaf uit alsof je het aan mijn opa uitlegt die echt niks van biologie weet. Simpel, grappig en met alledaagse voorbeelden." },
  { emoji: "❓", label: "Waarom leer ik dit?", fresh: false, prompt: "Waarom is deze lesstof belangrijk? Waar heb ik dit voor nodig?" },
  { emoji: "🤔", label: "Wat als...?", fresh: true, prompt: "Stel me een korte 'wat als' vraag over de lesstof van deze paragraaf. Biologisch relevant, licht grappig maar niet te absurd. Max 2 zinnen." },
  { emoji: "🎤", label: "Rap", fresh: false, prompt: "Rap over de lesstof van deze paragraaf! Gebruik de kernbegrippen en leerdoelen." },
  { emoji: "🔥", label: "Roast mij", fresh: true, prompt: "Roast mijn kennis over deze paragraaf! Stel me eerst één vraag over de lesstof, wacht op mijn antwoord, en roast me dan op basis van wat ik zeg — maar corrigeer me daarna wel met het goede antwoord." },
];

const CHAT_PREFIX = "biobuffel-chat-";
const MAX_INPUT = 500;

/** De AI kan elke link verzinnen. Alleen deze ene, waar Buffy zelf naar verwijst, is klikbaar. */
const ALLOWED_LINK = /^https:\/\/(www\.)?kindertelefoon\.nl(\/|$)/;

const NO_MESSAGES: Message[] = [];
/** Zoveel berichten bewaren we per paragraaf; de server gebruikt de laatste 20. */
const MAX_STORED_MESSAGES = 40;
const MAX_SENT_MESSAGES = 20;

export function AIBuddyChat({ paragraphId }: AIBuddyChatProps) {
  const storageKey = `${CHAT_PREFIX}${paragraphId}`;

  // Alleen afgeronde berichten staan in de opslag. Het antwoord dat nog binnenkomt
  // zit in `streaming`, een foutmelding in `notice` — die twee gaan nooit mee naar de AI.
  const [messages, setMessages] = useStoredState<Message[]>(storageKey, NO_MESSAGES, "session");
  const [streaming, setStreaming] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isLoading = streaming !== null;

  const [input, setInput] = useState("");
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [moreIdeas, setMoreIdeas] = useState(false);
  const [pendingFresh, setPendingFresh] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  /** Verzoek waarvan het (halve) antwoord weggegooid moet worden, bv. na "Wis gesprek". */
  const discardRef = useRef<AbortController | null>(null);

  // Verlaat de leerling de pagina, dan hoeft de AI niet door te schrijven
  useEffect(() => () => abortRef.current?.abort(), []);

  // Gesprekken stonden vroeger in localStorage en bleven daar staan. Ruim die op.
  useEffect(() => clearStored([CHAT_PREFIX], ["local"]), []);

  useEffect(() => {
    // Alleen naar beneden scrollen als de gebruiker al onderaan was (of nieuw bericht begint)
    if (scrollRef.current && !showScrollBtn && (messages.length > 0 || notice)) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming, notice, showScrollBtn]);

  // Tijdens een gesprek minder ideeën in beeld, zodat er ruimte is om te lezen
  const visibleIdeas = moreIdeas ? IDEAS : IDEAS.slice(0, messages.length === 0 ? 5 : 3);

  function handleScroll() {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    setShowScrollBtn(scrollHeight - scrollTop - clientHeight > 60);
  }

  function scrollToBottom() {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }

  function handleBubbleClick(prompt: string, freshStart = false) {
    if (isLoading) return;
    if (freshStart && messages.length > 0) {
      setPendingFresh(prompt);
      return;
    }
    handleSend(prompt, freshStart);
  }

  function confirmFresh() {
    if (!pendingFresh) return;
    const prompt = pendingFresh;
    setPendingFresh(null);
    handleSend(prompt, true);
  }

  async function handleSend(directText?: string, freshStart?: boolean) {
    const text = (directText || input).trim();
    if (!text || isLoading) return;

    const userMessage: Message = { role: "user", content: text };
    const newMessages = (freshStart ? [userMessage] : [...messages, userMessage]).slice(-MAX_STORED_MESSAGES);
    setMessages(newMessages);
    setMoreIdeas(false);
    setInput("");
    setNotice(null);
    setStreaming("");

    const controller = new AbortController();
    abortRef.current = controller;
    let answer = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.slice(-MAX_SENT_MESSAGES),
          paragraphId,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => null);
        setNotice(err?.error || "Er ging iets mis. Probeer het opnieuw.");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const consume = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data: ")) return;
        const data = trimmed.slice(6);
        if (data === "[DONE]") return;
        try {
          const delta = JSON.parse(data).choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta) {
            answer += delta;
            setStreaming(answer);
          }
        } catch {
          // geen geldige JSON-regel (bv. een keep-alive commentaar): overslaan
        }
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        // De laatste regel kan nog onvolledig zijn: bewaren voor de volgende chunk
        buffer = lines.pop() || "";
        lines.forEach(consume);
      }
      consume(buffer + decoder.decode());

      if (!answer.trim()) {
        setNotice("Ik kreeg geen antwoord binnen. Probeer het nog een keer 🦬");
      }
    } catch {
      // Zelf gestopt (Stop-knop, wissen, pagina verlaten) is geen fout
      if (!controller.signal.aborted) {
        setNotice("Er ging iets mis met de verbinding. Probeer het opnieuw.");
      }
    } finally {
      // Ook een afgebroken antwoord bewaren: wat er al stond is het lezen waard
      if (answer.trim() && discardRef.current !== controller) {
        const finalAnswer = answer;
        setMessages((prev) =>
          [...prev, { role: "assistant" as const, content: finalAnswer }].slice(-MAX_STORED_MESSAGES)
        );
      }
      if (abortRef.current === controller) {
        abortRef.current = null;
        setStreaming(null);
        // Niet op een telefoon: daar springt het toetsenbord dan over het antwoord heen
        if (window.matchMedia("(hover: hover)").matches) inputRef.current?.focus({ preventScroll: true });
      }
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleClearChat() {
    discardRef.current = abortRef.current;
    abortRef.current?.abort();
    setMessages(null);
    setNotice(null);
    setConfirmClear(false);
  }

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: "100%" }}>
      {/* Wis gesprek knop — met bevestiging zodat één misklik niet alles wist */}
      {messages.length > 0 && (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-2 border-b border-gres-blue/10 px-3 py-1">
          {confirmClear ? (
            <>
              <span className="text-sm">
                Zeker weten?
              </span>
              <button
                onClick={handleClearChat}
                className="min-h-11 rounded-lg bg-gres-red px-3 text-sm font-semibold text-white"
              >
                Ja, wis alles
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="min-h-11 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Nee, bewaar
              </button>
            </>
          ) : (
            <>
            <span className="mr-auto text-xs text-muted-foreground">
              Weg zodra je dit tabblad sluit
            </span>
            <button
              onClick={() => setConfirmClear(true)}
              className="min-h-11 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              🗑️ Wis gesprek
            </button>
            </>
          )}
        </div>
      )}
      {/* Messages */}
      <div className="relative min-h-0 flex-1">
      <div ref={scrollRef} onScroll={handleScroll} role="log" aria-busy={isLoading} tabIndex={0} aria-label="Gesprek met Buffy" className="h-full overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && !isLoading && !notice && (
          <div className="flex flex-col items-center justify-center min-h-full text-center">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-gres-yellow/20 to-green-400/10 shadow-md">
              <span className="text-3xl">🦬</span>
            </div>
            <p className="text-sm font-bold text-foreground/80">
              Yo! Ik ben Buffy 🔥
            </p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Snap je iets niet? Typ je vraag, of kies hieronder een idee.
            </p>
            <p className="mt-2 max-w-xs text-xs leading-snug text-muted-foreground">
              Ik ben een AI en maak soms fouten. Zet geen persoonlijke dingen in de chat, zoals je achternaam of adres.{" "}
              <Link href="/privacy" className="underline underline-offset-2">Wat gebeurt er met wat ik typ?</Link>
            </p>
          </div>
        )}

        {[
          ...messages,
          ...(streaming !== null ? [{ role: "assistant" as const, content: streaming }] : []),
        ].map((msg, i) => (
          <div
            key={i}
            className={cn(
              "flex gap-2",
              msg.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            {msg.role === "assistant" && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gres-yellow/30 to-green-400/20 text-sm mt-0.5">
                🦬
              </div>
            )}
            <div
              className={cn(
                "max-w-[85%] break-words rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed",
                msg.role === "user"
                  ? "bg-gres-blue text-white rounded-br-md"
                  : "bg-muted rounded-bl-md"
              )}
            >
              {msg.content ? (
                msg.role === "assistant" ? (
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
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
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                ) : (
                  msg.content
                )
              ) : (
                <span className="inline-flex gap-1 text-muted-foreground" role="img" aria-label="Buffy denkt na">
                  <span className="animate-bounce">·</span>
                  <span className="animate-bounce [animation-delay:0.1s]">·</span>
                  <span className="animate-bounce [animation-delay:0.2s]">·</span>
                </span>
              )}
            </div>
          </div>
        ))}

        {notice && (
          <div className="flex gap-2 justify-start" role="alert">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gres-yellow/30 to-green-400/20 text-sm mt-0.5">
              🦬
            </div>
            <div className="max-w-[80%] rounded-2xl rounded-bl-md border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/60 px-3.5 py-2.5 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
              {notice}
            </div>
          </div>
        )}
      </div>
      {/* Scroll-naar-beneden knop */}
      {showScrollBtn && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-2 left-1/2 min-h-11 -translate-x-1/2 rounded-full bg-gres-blue px-4 text-sm font-medium text-white shadow-md transition hover:bg-gres-blue"
        >
          ↓ Nieuwste
        </button>
      )}
      </div>


      {/* Fresh-start waarschuwing */}
      {pendingFresh && (
        <div className="border-t border-gres-blue/10 px-3 py-2 flex shrink-0 flex-wrap items-center gap-2 bg-amber-50 dark:bg-amber-950/30">
          <span className="min-w-40 flex-1 text-sm text-amber-900 dark:text-amber-200">
            Dan begint er een nieuw gesprek en verdwijnt dit gesprek. Doen?
          </span>
          <button
            onClick={confirmFresh}
            className="min-h-11 rounded-lg bg-gres-blue px-3 text-sm font-semibold text-white"
          >
            Ja, doe maar
          </button>
          <button
            onClick={() => setPendingFresh(null)}
            className="min-h-11 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Nee
          </button>
        </div>
      )}

      {/* Ideeën om mee te beginnen */}
      <div className="flex shrink-0 flex-wrap gap-1.5 border-t border-gres-blue/10 px-3 py-2">
        {visibleIdeas.map((idea) => (
          <button
            key={idea.label}
            onClick={() => handleBubbleClick(idea.prompt, idea.fresh)}
            disabled={isLoading}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gres-blue/15 bg-card px-3 text-sm font-medium transition hover:border-gres-blue/40 hover:shadow-md disabled:opacity-50"
          >
            <span aria-hidden="true">{idea.emoji}</span>
            {idea.label}
          </button>
        ))}
        <button
          onClick={() => setMoreIdeas(!moreIdeas)}
          aria-expanded={moreIdeas}
          className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-gres-blue underline underline-offset-4"
        >
          {moreIdeas ? "Minder" : "Meer ideeën"}
        </button>
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-gres-blue/10 p-3">
        {input.length > 400 && (
          <p className={cn(
            "mb-1 text-right text-xs font-medium",
            input.length >= MAX_INPUT ? "text-gres-red" : "text-muted-foreground"
          )}>
            {input.length}/{MAX_INPUT}{input.length >= MAX_INPUT && ", langer kan niet"}
          </p>
        )}
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Stel je vraag"
            enterKeyHint="send"
            aria-label="Stel een vraag aan Buffy"
            rows={1}
            className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-gres-blue/30 bg-background px-3 py-2.5 text-base leading-snug placeholder:text-muted-foreground focus:outline-none focus:ring-3 focus:ring-gres-blue/50"
          />
          {isLoading ? (
            <Button
              onClick={handleStop}
              aria-label="Stop het antwoord"
              className="shrink-0 min-h-[44px] bg-gres-red text-white rounded-xl px-4"
            >
              ⏹ Stop
            </Button>
          ) : (
            <Button
              onClick={() => handleSend()}
              disabled={!input.trim()}
              aria-label="Verstuur je vraag"
              className="shrink-0 min-h-[44px] bg-gres-blue hover:bg-gres-blue-light text-white rounded-xl px-4"
            >
              ➤
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
