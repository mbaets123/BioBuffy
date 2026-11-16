"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

interface ImageLightboxProps {
  src: string;
  alt: string;
}

/**
 * Infographic met vergroten-op-klik.
 *
 * Lokale afbeeldingen gaan via next/image: de bron-PNG's zijn tot 2 MB, en zo krijgt
 * een telefoon een verkleinde WebP/AVIF van een fractie daarvan. Een externe URL uit
 * de database valt terug op een gewone img-tag, zodat die niet stukgaat op de
 * domeinlijst van next/image.
 */
export function ImageLightbox({ src, alt }: ImageLightboxProps) {
  const [open, setOpen] = useState(false);
  const isLocal = src.startsWith("/");

  // Sluiten met Escape, en de pagina erachter niet laten meescrollen
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group relative w-full cursor-zoom-in"
        aria-label={`${alt} vergroten`}
      >
        {isLocal ? (
          <Image
            src={src}
            alt={alt}
            width={1600}
            height={900}
            sizes="(min-width: 1024px) 66vw, 100vw"
            className="h-auto w-full rounded-xl"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} loading="lazy" className="w-full rounded-xl" />
        )}
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/0 transition-all group-hover:bg-black/10">
          <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-gres-blue opacity-0 shadow transition-opacity group-hover:opacity-100">
            🔍 Vergroten
          </span>
        </div>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <button
            autoFocus
            onClick={() => setOpen(false)}
            className="absolute top-4 right-4 rounded-full bg-white/20 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/30"
          >
            ✕ Sluiten
          </button>
          {isLocal ? (
            <Image
              src={src}
              alt={alt}
              width={2400}
              height={1350}
              sizes="90vw"
              className="h-auto max-h-[90vh] w-auto max-w-[90vw] rounded-2xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={alt}
              className="max-h-[90vh] max-w-[90vw] rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
      )}
    </>
  );
}
