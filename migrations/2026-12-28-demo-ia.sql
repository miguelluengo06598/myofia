-- Asistente IA de la demo interactiva (/demo): sesiones, mensajes, presupuesto e interruptor.
-- Solo añade tablas y funciones nuevas: no toca nada existente. Idempotente. Supabase → SQL Editor → Run.
-- Para deshacerla: migrations/2026-12-28-demo-ia.down.sql
--
-- El dinero se cuenta en nanodólares (1 USD = 1.000.000.000) con enteros: sin decimales no hay redondeos.
-- Todas las decisiones pasan por la fila de demo_settings bloqueada (FOR UPDATE), así que dos peticiones a la
-- vez nunca ven el mismo saldo.
BEGIN;

-- Interruptor de emergencia. Nace apagado: se enciende en Panel → Landing de análisis.
CREATE TABLE IF NOT EXISTS demo_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO demo_settings (id) VALUES (TRUE) ON CONFLICT DO NOTHING;

-- Gasto por periodo: 'd:2026-12-28' y 'm:2026-12'
CREATE TABLE IF NOT EXISTS demo_budget (
  period TEXT PRIMARY KEY,
  spent_nano BIGINT NOT NULL DEFAULT 0 CHECK (spent_nano >= 0),
  calls INTEGER NOT NULL DEFAULT 0
);

-- Sin IP ni navegador en claro: solo huellas HMAC que no se pueden revertir sin la clave del servidor
CREATE TABLE IF NOT EXISTS demo_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  first_message UUID NOT NULL,   -- quien repite su primer envío recupera su sesión; nadie más
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_demo_sessions_visitor ON demo_sessions(visitor_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_demo_sessions_ip ON demo_sessions(ip_hash, created_at DESC);

CREATE TABLE IF NOT EXISTS demo_turns (
  session_id UUID NOT NULL REFERENCES demo_sessions(id) ON DELETE CASCADE,
  message_id UUID NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'done', 'failed')),
  question TEXT,
  reply TEXT,
  day_period TEXT NOT NULL,
  month_period TEXT NOT NULL,
  cost_nano BIGINT NOT NULL CHECK (cost_nano >= 0),   -- lo reservado mientras está en curso; después, lo real
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (session_id, message_id)
);

-- Abre la demostración de un visitante. Solo devuelve una ya abierta si se repite el mismo primer mensaje: dos
-- personas tras la misma conexión y con el mismo móvil no deben acabar en la misma conversación.
CREATE OR REPLACE FUNCTION public.demo_start(p_visitor TEXT, p_ip TEXT, p_message UUID, p_ttl_seconds INTEGER, p_max_per_ip INTEGER)
RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_on BOOLEAN;
  s demo_sessions%ROWTYPE;
BEGIN
  SELECT enabled INTO v_on FROM demo_settings WHERE id FOR UPDATE;
  IF NOT COALESCE(v_on, FALSE) THEN RETURN jsonb_build_object('status', 'off'); END IF;

  -- Limpieza: los textos duran una hora y las sesiones dos días
  UPDATE demo_turns SET question = NULL, reply = NULL WHERE created_at < now() - INTERVAL '1 hour' AND question IS NOT NULL;
  DELETE FROM demo_sessions WHERE created_at < now() - INTERVAL '2 days';

  SELECT * INTO s FROM demo_sessions WHERE visitor_hash = p_visitor AND created_at > now() - INTERVAL '24 hours' ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('status', CASE WHEN s.first_message = p_message THEN 'ok' ELSE 'used' END, 'session', CASE WHEN s.first_message = p_message THEN s.id END);
  END IF;
  IF (SELECT count(*) FROM demo_sessions WHERE ip_hash = p_ip AND created_at > now() - INTERVAL '24 hours') >= p_max_per_ip THEN
    RETURN jsonb_build_object('status', 'used');
  END IF;

  INSERT INTO demo_sessions (visitor_hash, ip_hash, first_message, expires_at) VALUES (p_visitor, p_ip, p_message, now() + make_interval(secs => p_ttl_seconds)) RETURNING * INTO s;
  RETURN jsonb_build_object('status', 'ok', 'session', s.id);
END $$;

-- Reserva el coste máximo de un mensaje ANTES de llamar a Claude. Solo 'ok' autoriza la llamada.
CREATE OR REPLACE FUNCTION public.demo_reserve(
  p_session UUID, p_message UUID, p_question TEXT, p_cost_nano BIGINT,
  p_daily_nano BIGINT, p_monthly_nano BIGINT, p_max_messages INTEGER
) RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_on BOOLEAN;
  s demo_sessions%ROWTYPE;
  t demo_turns%ROWTYPE;
  v_day TEXT := 'd:' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'YYYY-MM-DD');
  v_month TEXT := 'm:' || to_char(now() AT TIME ZONE 'Europe/Madrid', 'YYYY-MM');
  v_used INTEGER;
  v_attempts INTEGER;
BEGIN
  IF p_cost_nano IS NULL OR p_cost_nano <= 0 OR p_daily_nano IS NULL OR p_monthly_nano IS NULL OR p_max_messages IS NULL THEN
    RAISE EXCEPTION 'reserva no válida';
  END IF;
  SELECT enabled INTO v_on FROM demo_settings WHERE id FOR UPDATE;
  IF NOT COALESCE(v_on, FALSE) THEN RETURN jsonb_build_object('status', 'off'); END IF;

  SELECT * INTO s FROM demo_sessions WHERE id = p_session FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'expired'); END IF;

  SELECT count(*) FILTER (WHERE status <> 'failed'), count(*) INTO v_used, v_attempts FROM demo_turns WHERE session_id = p_session;

  -- El mismo mensaje repetido (doble clic, reintento) no se paga dos veces
  SELECT * INTO t FROM demo_turns WHERE session_id = p_session AND message_id = p_message;
  IF FOUND THEN
    IF t.status = 'done' AND t.reply IS NOT NULL THEN
      RETURN jsonb_build_object('status', 'replay', 'reply', t.reply, 'used', v_used);
    END IF;
    RETURN jsonb_build_object('status', CASE WHEN t.status = 'pending' THEN 'busy' ELSE 'failed' END, 'used', v_used);
  END IF;

  IF s.expires_at <= now() THEN RETURN jsonb_build_object('status', 'expired', 'used', v_used); END IF;
  IF v_used >= p_max_messages OR v_attempts >= p_max_messages * 2 THEN RETURN jsonb_build_object('status', 'exhausted', 'used', v_used); END IF;
  IF EXISTS (SELECT 1 FROM demo_turns WHERE session_id = p_session AND status = 'pending' AND created_at > now() - INTERVAL '30 seconds') THEN
    RETURN jsonb_build_object('status', 'busy', 'used', v_used);
  END IF;

  INSERT INTO demo_budget (period) VALUES (v_day), (v_month) ON CONFLICT DO NOTHING;
  IF (SELECT spent_nano FROM demo_budget WHERE period = v_day) + p_cost_nano > p_daily_nano
     OR (SELECT spent_nano FROM demo_budget WHERE period = v_month) + p_cost_nano > p_monthly_nano THEN
    RETURN jsonb_build_object('status', 'budget', 'used', v_used);
  END IF;

  UPDATE demo_budget SET spent_nano = spent_nano + p_cost_nano, calls = calls + 1 WHERE period IN (v_day, v_month);
  INSERT INTO demo_turns (session_id, message_id, status, question, day_period, month_period, cost_nano)
  VALUES (p_session, p_message, 'pending', p_question, v_day, v_month, p_cost_nano);

  RETURN jsonb_build_object('status', 'ok', 'used', v_used + 1);
END $$;

-- Cierra un mensaje con su coste real. Con p_cost_nano NULL (no se sabe si Claude llegó a cobrar) se queda lo reservado.
CREATE OR REPLACE FUNCTION public.demo_settle(p_session UUID, p_message UUID, p_reply TEXT, p_cost_nano BIGINT)
RETURNS VOID LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  t demo_turns%ROWTYPE;
  v_cost BIGINT;
BEGIN
  PERFORM 1 FROM demo_settings WHERE id FOR UPDATE;
  SELECT * INTO t FROM demo_turns WHERE session_id = p_session AND message_id = p_message AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  v_cost := GREATEST(0, COALESCE(p_cost_nano, t.cost_nano));
  UPDATE demo_budget SET spent_nano = GREATEST(0, spent_nano - t.cost_nano + v_cost) WHERE period IN (t.day_period, t.month_period);
  UPDATE demo_turns SET status = CASE WHEN p_reply IS NULL THEN 'failed' ELSE 'done' END, reply = p_reply, cost_nano = v_cost
  WHERE session_id = p_session AND message_id = p_message;
END $$;

-- Solo el servidor
ALTER TABLE demo_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo_budget ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo_turns ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON demo_settings, demo_budget, demo_sessions, demo_turns FROM anon, authenticated;
GRANT ALL ON demo_settings, demo_budget, demo_sessions, demo_turns TO service_role;
REVOKE EXECUTE ON FUNCTION public.demo_start(TEXT, TEXT, UUID, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.demo_reserve(UUID, UUID, TEXT, BIGINT, BIGINT, BIGINT, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.demo_settle(UUID, UUID, TEXT, BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.demo_start(TEXT, TEXT, UUID, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.demo_reserve(UUID, UUID, TEXT, BIGINT, BIGINT, BIGINT, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.demo_settle(UUID, UUID, TEXT, BIGINT) TO service_role;

COMMIT;
