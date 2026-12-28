-- Deshace migrations/2026-12-28-demo-ia.sql. Borra las demostraciones y el contador de gasto; nada más.
-- La web sigue funcionando: sin estas tablas contesta con respuestas predefinidas y no llama a Claude.
BEGIN;
DROP FUNCTION IF EXISTS public.demo_settle(UUID, UUID, TEXT, BIGINT);
DROP FUNCTION IF EXISTS public.demo_reserve(UUID, UUID, TEXT, BIGINT, BIGINT, BIGINT, INTEGER);
DROP FUNCTION IF EXISTS public.demo_start(TEXT, TEXT, UUID, INTEGER, INTEGER);
DROP TABLE IF EXISTS demo_turns;
DROP TABLE IF EXISTS demo_sessions;
DROP TABLE IF EXISTS demo_budget;
DROP TABLE IF EXISTS demo_settings;
COMMIT;
