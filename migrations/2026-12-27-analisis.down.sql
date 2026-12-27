-- Deshace migrations/2026-12-27-analisis.sql.
-- AVISO: borra las respuestas del cuestionario, las campañas y las puntuaciones guardadas. Las solicitudes
-- (nombre, email, teléfono, empresa y mensaje, que incluye un resumen de las respuestas) se conservan.
BEGIN;
DROP FUNCTION IF EXISTS public.bump_funnel(TEXT, SMALLINT, TEXT, BIGINT);
DROP TABLE IF EXISTS funnel_daily;
DROP TABLE IF EXISTS lead_settings;
DROP INDEX IF EXISTS idx_leads_submission;
DROP INDEX IF EXISTS idx_leads_source;
ALTER TABLE leads
  DROP COLUMN IF EXISTS website, DROP COLUMN IF EXISTS submission_id, DROP COLUMN IF EXISTS questionnaire,
  DROP COLUMN IF EXISTS attribution, DROP COLUMN IF EXISTS consents, DROP COLUMN IF EXISTS score,
  DROP COLUMN IF EXISTS score_detail, DROP COLUMN IF EXISTS score_manual;
COMMIT;
