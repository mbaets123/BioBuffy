# Biologie met Buffy

Online leeromgeving voor biologie, leerjaar 1 vmbo-t/havo (Grescollege). Per paragraaf: een
videoles, een samenvatting, kernbegrippen, oefenvragen op vier niveaus en Buffy, een AI-hulp
die uitlegt, overhoort en open antwoorden nakijkt. Per hoofdstuk is er een oefentoets.

De actuele stand van het project, de architectuur en wat er nog open staat: zie
[PROJECT-CONTEXT.md](PROJECT-CONTEXT.md).

## Lokaal draaien

```bash
npm ci
npm run dev
```

Maak eerst een `.env.local` met:

| Variabele | Waarvoor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL van het Supabase-project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publieke key, alleen leesrechten |
| `OPENROUTER_API_KEY` | key voor de AI-routes. Alleen op de server, nooit met `NEXT_PUBLIC_` |
| `SUPABASE_SERVICE_ROLE_KEY` | optioneel, alleen op de server. Zie `supabase-hardening.sql` |

`.env*` staat in `.gitignore`. Zet nooit een key in de code of in een commit.

## Controleren vóór een commit

```bash
npx tsc --noEmit   # types
npm run lint       # moet op 0 fouten en 0 waarschuwingen blijven
npm run build      # heeft een bereikbare database nodig: de homepage wordt vooraf gerenderd
```

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres) ·
OpenRouter voor de AI · gehost op Vercel.

Dit is een nieuwere Next.js dan de meeste voorbeelden op internet. Bij twijfel over een API:
kijk in `node_modules/next/dist/docs/`.
