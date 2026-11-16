"use client";

/**
 * Het thema staat als class op <html> (gezet door het inline script in layout.tsx,
 * vóór de eerste paint). De knop leest en wisselt die class; welk icoon zichtbaar is
 * regelt CSS. Zo is er geen React-state die bij het laden kan verspringen.
 */
export function DarkModeToggle() {
  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* opslag geblokkeerd: het thema geldt dan alleen voor deze pagina */
    }
  }

  return (
    <button
      onClick={toggle}
      className="flex h-10 w-10 items-center justify-center rounded-lg bg-gres-blue/10 text-gres-blue transition-all hover:bg-gres-blue/20"
      aria-label="Wissel tussen licht en donker thema"
      title="Licht of donker thema"
    >
      <span className="dark:hidden" aria-hidden="true">🌙</span>
      <span className="hidden dark:inline" aria-hidden="true">☀️</span>
    </button>
  );
}
