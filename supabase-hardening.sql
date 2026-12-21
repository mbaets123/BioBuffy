-- ============================================================
-- Biologie met Buffy — beveiliging van de database
-- ============================================================
-- VOOR ZOVER BEKEND NIET UITGEVOERD (laatst bekeken 22 december 2026). Draai dit in de Supabase SQL-editor zodra het project weer
-- actief is, en vóórdat de site weer live gaat.
--
-- Achtergrond: bij de controle op 29 oktober 2026 stonden deze policies in de database:
--   chapters, concepts, learning_goals, questions : alleen SELECT voor iedereen  (goed)
--   paragraphs : SELECT voor iedereen, én UPDATE voor iedereen                   (lek)
--   ai_usage   : INSERT voor anon                                                (zie stap 2)


-- ------------------------------------------------------------
-- Stap 1 — VERPLICHT: niemand mag lesstof overschrijven
-- ------------------------------------------------------------
-- De policy "Allow update paragraphs" stond op USING (true) / WITH CHECK (true) voor
-- iedereen. Met de publieke anon-key kan dan elke bezoeker een titel, transcript of
-- video_url aanpassen. Die video_url wordt als YouTube-video aan leerlingen getoond.
-- De app zelf schrijft nooit naar deze tabel, dus weghalen breekt niets.

DROP POLICY IF EXISTS "Allow update paragraphs" ON public.paragraphs;

-- Tweede slot: ook zonder policy horen deze rollen geen schrijfrechten te hebben.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE
  ON public.paragraphs, public.chapters, public.concepts, public.learning_goals, public.questions
  FROM anon, authenticated;


-- ------------------------------------------------------------
-- Stap 2 — AANBEVOLEN: gebruiksstatistiek alleen vanaf de server
-- ------------------------------------------------------------
-- Nu mag iedereen met de anon-key rijen toevoegen aan ai_usage. Dat lekt niets, maar
-- iemand kan de statistiek volschrijven. Dichtzetten gaat in deze volgorde:
--
--   a. Zet in Vercel de omgevingsvariabele SUPABASE_SERVICE_ROLE_KEY (zonder NEXT_PUBLIC_).
--      De server gebruikt die dan automatisch (zie src/lib/supabase-server.ts).
--   b. Draai daarna pas de regel hieronder.
--
-- Draai je b zonder a, dan stopt alleen het loggen van AI-gebruik; de site blijft werken.

-- DROP POLICY IF EXISTS "Allow anon inserts" ON public.ai_usage;


-- ------------------------------------------------------------
-- Controle — draai dit na afloop
-- ------------------------------------------------------------
-- Verwacht: elke tabel heeft rls_aan = true, en behalve ai_usage staat er nergens
-- een ander commando dan SELECT.

SELECT c.relname                          AS tabel,
       c.relrowsecurity                   AS rls_aan,
       COALESCE(p.policyname, '(geen)')   AS policy,
       COALESCE(p.cmd, '-')               AS commando,
       COALESCE(p.roles::text, '-')       AS rollen
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_policies p ON p.tablename = c.relname AND p.schemaname = 'public'
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY c.relname, p.cmd;
