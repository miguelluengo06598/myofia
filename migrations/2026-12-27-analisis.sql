-- Landing /analisis: respuestas del cuestionario, campaña, consentimientos y puntuación de cada solicitud,
-- más los recuentos anónimos del embudo.
-- Solo añade: no cambia ni borra ningún dato. Idempotente. Supabase → SQL Editor → Run.
-- Para deshacerla: migrations/2026-12-27-analisis.down.sql
BEGIN;

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS website TEXT,
  ADD COLUMN IF NOT EXISTS submission_id UUID,          -- evita solicitudes repetidas al reintentar
  ADD COLUMN IF NOT EXISTS questionnaire JSONB,         -- { version, answers, comments, recommendations, seconds }
  ADD COLUMN IF NOT EXISTS attribution JSONB,           -- { utm_*, landing, referrer }
  ADD COLUMN IF NOT EXISTS consents JSONB,              -- { privacy, commercial, … }
  ADD COLUMN IF NOT EXISTS score SMALLINT CHECK (score BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS score_detail JSONB,          -- de dónde sale la puntuación
  ADD COLUMN IF NOT EXISTS score_manual SMALLINT CHECK (score_manual BETWEEN 0 AND 100); -- corregida por el equipo

CREATE UNIQUE INDEX IF NOT EXISTS idx_leads_submission ON leads(submission_id);
CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(source, created_at DESC);

-- Pesos de la puntuación (si no hay fila, valen los de src/lib/analisis/scoring.ts)
CREATE TABLE IF NOT EXISTS lead_settings (
  owner_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  scoring JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Embudo: recuentos por día, sin IP ni identificadores
CREATE TABLE IF NOT EXISTS funnel_daily (
  day DATE NOT NULL,
  event TEXT NOT NULL,
  step SMALLINT NOT NULL DEFAULT 0,
  campaign TEXT NOT NULL DEFAULT '',
  hits INTEGER NOT NULL DEFAULT 0,
  ms_total BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, step, campaign)
);

CREATE OR REPLACE FUNCTION public.bump_funnel(p_event TEXT, p_step SMALLINT DEFAULT 0, p_campaign TEXT DEFAULT '', p_ms BIGINT DEFAULT 0)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  INSERT INTO funnel_daily AS f (day, event, step, campaign, hits, ms_total)
  VALUES ((now() AT TIME ZONE 'Europe/Madrid')::date, p_event, p_step, p_campaign, 1, p_ms)
  ON CONFLICT (day, event, step, campaign) DO UPDATE SET hits = f.hits + 1, ms_total = f.ms_total + EXCLUDED.ms_total;
$$;

-- Solo el servidor
ALTER TABLE lead_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE funnel_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lead_settings, funnel_daily FROM anon, authenticated;
GRANT ALL ON lead_settings, funnel_daily TO service_role;
REVOKE EXECUTE ON FUNCTION public.bump_funnel(TEXT, SMALLINT, TEXT, BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_funnel(TEXT, SMALLINT, TEXT, BIGINT) TO service_role;

COMMIT;
