import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content-Security-Policy: vangt op wat we in de code over het hoofd zien.
 * Zonder nonces (die zouden elke pagina dynamisch maken), dus 'unsafe-inline' voor
 * scripts blijft nodig voor Next zelf en het thema-script in layout.tsx. De winst zit
 * in de rest: geen scripts, frames of verbindingen naar onbekende domeinen.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  // Alle API-verzoeken gaan naar onze eigen routes; de AI wordt alleen server-side aangeroepen
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  // Alleen de videolessen mogen in een frame
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Voorkomt dat de site in een iframe op andere sites geladen wordt (clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  // Browser mag content-type niet raden
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Stuur geen volledige URL mee naar externe sites
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // App gebruikt geen camera/microfoon/locatie
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
