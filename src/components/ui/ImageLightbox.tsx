"use client";

import { useEffect, useRef, useState } from "react";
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
 *
 * Vergroot is de afbeelding minstens 1000px breed en schuif je erdoorheen. Passend op het
 * scherm zou op een telefoon net zo klein zijn als in de pagina, en dan is de tekst onleesbaar.
 */
export function ImageLightbox({ src, alt }: ImageLightboxProps) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isLocal = src.startsWith("/");

  // Een echte <dialog>: Escape, focus vasthouden en focus teruggeven doet de browser zelf
  useEffect(() => {
    if (!open) return;
    dialogRef.current?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const close = () => dialogRef.current?.close();
  const largeClass = "mx-auto h-auto w-[max(1000px,min(94vw,calc(94vh*16/9)))] max-w-none rounded-2xl shadow-2xl";

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group relative w-full rounded-xl"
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
        <span className="mt-3 inline-flex min-h-11 items-center rounded-full bg-gres-blue/10 px-4 text-sm font-semibold text-gres-blue transition-colors group-hover:bg-gres-blue/20">
          🔍 Maak groter
        </span>
      </button>

      {open && (
        <dialog
          ref={dialogRef}
          aria-label={alt}
          onClose={() => setOpen(false)}
          className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/85 text-white backdrop:bg-transparent"
        >
          <div className="flex h-full cursor-pointer overflow-auto p-4 pt-20" onClick={close}>
            {/* m-auto centreert, en laat bij een te brede afbeelding wel de linkerkant bereikbaar */}
            <div className="m-auto cursor-auto" onClick={(e) => e.stopPropagation()}>
              {isLocal ? (
                <Image src={src} alt={alt} width={2400} height={1350} sizes="(min-width: 1100px) 94vw, 1000px" className={largeClass} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={alt} className={largeClass} />
              )}
            </div>
          </div>
          <button
            autoFocus
            onClick={close}
            className="absolute right-4 top-4 min-h-11 rounded-full bg-white px-5 text-sm font-semibold text-gray-900 shadow-lg transition hover:bg-gray-100"
          >
            ✕ Sluiten
          </button>
        </dialog>
      )}
    </>
  );
}
