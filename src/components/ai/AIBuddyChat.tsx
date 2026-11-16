"use client";

import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/lib/use-stored-state";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AIBuddyChatProps {
  paragraphId: string;
}

const NO_MESSAGES: Message[] = [];
/** Zoveel berichten bewaren we per paragraaf; de server gebruikt de laatste 20. */
const MAX_STORED_MESSAGES = 40;
const MAX_SENT_MESSAGES = 20;

export function AIBuddyChat({ paragraphId }: AIBuddyChatProps) {
  const storageKey = `biobuffel-chat-${paragraphId}`;

  // Alleen afgeronde berichten staan in de opslag. Het antwoord dat nog binnenkomt
  // zit in `streaming`, een foutmelding in `notice` — die twee gaan nooit mee naar de AI.
  const [messages, setMessages] = useStoredState<Message[]>(storageKey, NO_MESSAGES);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isLoading = streaming !== null;

  const [input, setInput] = useState("");
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);
  const [pendingFresh, setPendingFresh] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  /** Verzoek waarvan het (halve) antwoord weggegooid moet worden, bv. na "Wis gesprek". */
  const discardRef = useRef<AbortController | null>(null);

  // Verlaat de leerling de pagina, dan hoeft de AI niet door te schrijven
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    // Alleen naar beneden scrollen als de gebruiker al onderaan was (of nieuw bericht begint)
    if (scrollRef.current && !showScrollBtn) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming, notice, showScrollBtn]);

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
        inputRef.current?.focus();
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
        <div className="flex items-center justify-end gap-2 px-3 pt-2">
          {confirmClear ? (
            <>
              <span className="text-xs text-amber-700 dark:text-amber-400">
                Weet je het zeker?
              </span>
              <button
                onClick={handleClearChat}
                className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-600"
              >
                Ja, wis alles
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Nee, bewaar
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirmClear(true)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-red-500"
            >
              🗑️ Wis gesprek
            </button>
          )}
        </div>
      )}
      {/* Messages */}
      <div className="relative min-h-0 flex-1">
      <div ref={scrollRef} onScroll={handleScroll} role="log" aria-label="Gesprek met Buffy" className="h-full overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && !isLoading && !notice && (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-gres-yellow/20 to-green-400/10 shadow-md animate-pulse">
              <span className="text-3xl">🦬</span>
            </div>
            <p className="text-sm font-bold text-foreground/80">
              Yo! Ik ben Buffy 🔥
            </p>
            <p className="mt-1 text-xs text-muted-foreground max-w-[220px]">
              Stel me een vraag, of klik op een bubbel hieronder. Ik help je met deze les! 💯
            </p>
            <p className="mt-3 text-[11px] leading-snug text-muted-foreground/80 max-w-[240px]">
              Ik ben een AI en maak soms fouten. Zet geen persoonlijke dingen in de chat, zoals je achternaam of adres.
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
                "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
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
                      a: ({ children, href }) => (
                        <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">
                          {children}
                        </a>
                      ),
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                ) : (
                  msg.content
                )
              ) : (
                <span className="inline-flex gap-1 text-muted-foreground">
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
          className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-gres-blue/80 px-3 py-1 text-xs text-white shadow-md transition hover:bg-gres-blue"
        >
          ↓ Nieuwste
        </button>
      )}
      </div>


      {/* Fresh-start waarschuwing */}
      {pendingFresh && (
        <div className="border-t border-gres-blue/10 px-3 py-2 flex items-center gap-2 bg-amber-50 dark:bg-amber-950/30">
          <span className="text-xs text-amber-700 dark:text-amber-400 flex-1">
            ⚠️ Dit wist het huidige gesprek. Doorgaan?
          </span>
          <button
            onClick={confirmFresh}
            className="text-xs font-semibold text-white bg-amber-500 hover:bg-amber-600 rounded-lg px-2.5 py-1 transition-colors"
          >
            Ja, wis
          </button>
          <button
            onClick={() => setPendingFresh(null)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Annuleer
          </button>
        </div>
      )}

      {/* Prompt bubbels */}
      <div className="border-t border-gres-blue/10 px-2 pt-1.5 pb-1 overflow-visible">
        <div className="flex flex-wrap gap-1 overflow-visible">
          {[
            { emoji: "📋", label: "Samenvatting",  color: "text-gres-blue dark:text-gres-blue",          fresh: false, prompt: "Geef me een korte samenvatting van deze paragraaf in bullet points", tooltip: "Geeft je een overzichtelijke samenvatting van de les" },
            { emoji: "🧠", label: "Begrippen",     color: "text-green-600 dark:text-green-400",          fresh: true,  prompt: "Oefen met mij de kernbegrippen van deze paragraaf! Noem steeds één begrip en laat mij de definitie geven.", tooltip: "Oefent de begrippen met je zodat je ze onthoudt" },
            { emoji: "🎲", label: "Quiz",           color: "text-purple-600 dark:text-purple-400",       fresh: true,  prompt: "Start een quiz van precies 3 willekeurige vragen over deze paragraaf. Stel ze één voor één en houd de score bij.", tooltip: "3 willekeurige quizvragen met score" },
            { emoji: "🌍", label: "Jouw wereld",   color: "text-teal-600 dark:text-teal-400",            fresh: true,  prompt: "Ik wil de lesstof uitgelegd krijgen met een voorbeeld uit mijn eigen wereld. Vraag me eerst kort: welk onderwerp vind ik leuk? (bijv. sport, games, muziek, koken, dieren...) en gebruik dat dan als voorbeeld.", tooltip: "Buffy vraagt wat jij leuk vindt en gebruikt dat als voorbeeld" },
            { emoji: "❓", label: "Waarom?",       color: "text-red-500 dark:text-red-400",              fresh: false, prompt: "Waarom is deze lesstof belangrijk? Waar heb ik dit voor nodig?", tooltip: "Waarom moet je dit leren?" },
            { emoji: "🎤", label: "Rap",            color: "text-pink-600 dark:text-pink-400",           fresh: false, prompt: "Rap over de lesstof van deze paragraaf! Gebruik de kernbegrippen en leerdoelen.", tooltip: "Buffy rapt de lesstof voor je" },
            { emoji: "🔥", label: "Roast mij",     color: "text-red-500 dark:text-red-400",              fresh: true,  prompt: "Roast mijn kennis over deze paragraaf! Stel me eerst één vraag over de lesstof, wacht op mijn antwoord, en roast me dan op basis van wat ik zeg — maar corrigeer me daarna wel met het goede antwoord.", tooltip: "Buffy roast jouw kennis (maar leert je wel wat)" },
            { emoji: "🤔", label: "Wat als...?",   color: "text-cyan-600 dark:text-cyan-400",            fresh: true,  prompt: "Stel me een korte 'wat als' vraag over de lesstof van deze paragraaf. Biologisch relevant, licht grappig maar niet te absurd. Max 2 zinnen.", tooltip: "Een hypothetische vraag over de lesstof" },
            { emoji: "👴", label: "Opa-uitleg",    color: "text-stone-500 dark:text-stone-400",          fresh: false, prompt: "Leg de lesstof van deze paragraaf uit alsof je het aan mijn opa uitlegt die echt niks van biologie weet. Simpel, grappig en met alledaagse voorbeelden.", tooltip: "Uitleg alsof je het aan opa vertelt" },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => handleBubbleClick(item.prompt, item.fresh)}
              disabled={isLoading}
              onMouseEnter={(e) => {
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                setTooltip({ text: item.tooltip, x: rect.left + rect.width / 2, y: rect.top });
              }}
              onMouseLeave={() => setTooltip(null)}
              className="inline-flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-medium transition hover:shadow-md hover:border-gray-300 disabled:opacity-50"
            >
              <span>{item.emoji}</span>
              <span className={item.color}>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-gres-blue/10 p-3">
        {input.length > 400 && (
          <p className={cn(
            "mb-1 text-right text-[10px] font-medium",
            input.length >= 500 ? "text-red-500" : "text-amber-500"
          )}>
            {input.length}/500{input.length >= 500 && " — te lang!"}
          </p>
        )}
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, 500))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Stel een vraag over deze les"
            aria-label="Stel een vraag aan Buffy"
            rows={1}
            className="flex-1 resize-none rounded-xl border border-gres-blue/15 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gres-blue/30"
          />
          {isLoading ? (
            <Button
              onClick={handleStop}
              aria-label="Stop het antwoord"
              className="shrink-0 min-h-[44px] bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-4"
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

      {/* Fixed tooltip — niet beperkt door overflow-hidden */}
      {tooltip && (
        <div
          className="pointer-events-none fixed z-[9999] -translate-x-1/2 -translate-y-full rounded-xl bg-gres-blue px-3 py-2 text-[11px] font-normal text-white shadow-lg whitespace-nowrap"
          style={{ left: tooltip.x, top: tooltip.y - 8 }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
