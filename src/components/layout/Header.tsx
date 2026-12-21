"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DarkModeToggle } from "./DarkModeToggle";

export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <header className="sticky top-0 z-40 border-b border-gres-blue/10 bg-white dark:bg-gray-900 shadow-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex min-h-11 min-w-0 items-center gap-3">
          <Image
            src="/buffy-logo.png"
            alt="Buffy de bizon"
            width={40}
            height={40}
            className="shrink-0 rounded-full shadow-sm ring-2 ring-gres-yellow/40"
          />
          <div className="flex min-w-0 flex-col">
            <span className="whitespace-nowrap font-heading text-sm leading-tight text-gres-blue tracking-wide sm:text-base">
              Biologie met Buffy
            </span>
            {/* Op een telefoon is er naast de knoppen geen plek voor een tweede regel */}
            <span className="hidden text-xs font-medium text-muted-foreground sm:block">
              Leerjaar 1 vmbo t - havo
            </span>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          {!isHome && (
            <Link
              href="/"
              aria-label="Home: alle hoofdstukken"
              className="flex h-11 min-w-11 items-center justify-center rounded-lg bg-gres-blue/10 px-3 text-sm font-medium text-gres-blue transition-all hover:bg-gres-blue/20 sm:px-4"
            >
              <span className="sm:hidden" aria-hidden="true">🏠</span>
              <span className="hidden sm:inline">🏠 Home</span>
            </Link>
          )}
          <DarkModeToggle />
        </div>
      </div>
    </header>
  );
}
