-- Myofia — esquema completo para un proyecto de Supabase nuevo.
-- Incluye solo lo que usa el panel: solicitudes de la web, equipo, vídeos y avatares,
-- propuestas privadas con clave, passkeys y seguridad.
-- Idempotente: se puede ejecutar más de una vez. Supabase → SQL Editor → Run.

-- ============================================
-- 1. profiles — un perfil por usuario (el más antiguo es la agencia)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  business_name TEXT,
  agency_logo_url TEXT,
  -- Correo para los avisos (SMTP, contraseña cifrada)
  agency_smtp_host TEXT,
  agency_smtp_port INTEGER DEFAULT 587,
  agency_smtp_user TEXT,
  agency_smtp_pass_encrypted TEXT,
  agency_smtp_sender TEXT,
  agency_smtp_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Nadie cambia su propia antigüedad ni su id (el panel considera administrador al perfil más antiguo)
CREATE OR REPLACE FUNCTION public.protect_profile_identity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF (NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.id IS DISTINCT FROM OLD.id)
     AND coalesce(auth.role(), '') <> 'service_role'
     AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
    RAISE EXCEPTION 'created_at and id can only be changed by the server' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_profile_identity ON profiles;
CREATE TRIGGER protect_profile_identity
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_identity();

-- ============================================
-- 2. team_members — personas del equipo
-- ============================================
CREATE TABLE IF NOT EXISTS team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  member_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'manager', 'member')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'removed')),
  token TEXT UNIQUE,
  accepted_at TIMESTAMPTZ,
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_team_members_owner_id ON team_members(owner_id);
CREATE INDEX IF NOT EXISTS idx_team_members_member_id ON team_members(member_id);
CREATE INDEX IF NOT EXISTS idx_team_members_email ON team_members(email);
CREATE INDEX IF NOT EXISTS idx_team_members_status ON team_members(status);

-- ============================================
-- 3. leads — solicitudes del formulario de la web
-- ============================================
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'won', 'lost')),
  source TEXT NOT NULL DEFAULT 'website',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_leads_owner_id ON leads(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);

-- ============================================
-- 4. Vídeos: catálogo de avatares y seguimiento interno
-- ============================================
CREATE TABLE IF NOT EXISTS avatars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  style TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}',
  image_url TEXT NOT NULL,
  preview_url TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_avatars_owner ON avatars(owner_id, active);

CREATE TABLE IF NOT EXISTS video_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  customer_name TEXT,
  customer_email TEXT,
  avatar_id UUID REFERENCES avatars(id) ON DELETE SET NULL,
  avatar_name TEXT NOT NULL DEFAULT '',
  avatar_image_url TEXT,
  script_notes TEXT NOT NULL,
  est_seconds INTEGER NOT NULL DEFAULT 0,
  product TEXT,
  tone TEXT,
  cta TEXT,
  drive_url TEXT,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'scripting', 'script_review', 'production', 'delivered', 'cancelled')),
  script_text TEXT,
  client_feedback TEXT,
  delivery_url TEXT,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_video_requests_owner ON video_requests(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_video_requests_avatar ON video_requests(avatar_id);

-- ============================================
-- 5. Propuestas privadas (clave guardada como hash scrypt)
-- ============================================
CREATE TABLE IF NOT EXISTS private_pages (
  slug TEXT PRIMARY KEY CHECK (slug ~ '^[a-z0-9-]{1,40}$'),
  password_hash TEXT NOT NULL,
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_private_pages_updated_by ON private_pages(updated_by);

-- ============================================
-- 6. Passkeys (huella / cara) del equipo
-- ============================================
CREATE TABLE IF NOT EXISTS passkeys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credential_id TEXT NOT NULL UNIQUE,
  public_key TEXT NOT NULL,
  counter BIGINT NOT NULL DEFAULT 0,
  transports TEXT[] NOT NULL DEFAULT '{}',
  device_name TEXT NOT NULL DEFAULT '',
  backed_up BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_passkeys_user ON passkeys(user_id);

CREATE TABLE IF NOT EXISTS passkey_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('register', 'login')),
  user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS passkey_sessions (
  session_id TEXT PRIMARY KEY,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_passkey_sessions_user ON passkey_sessions(user_id);

-- ============================================
-- 7. Seguridad: eventos sospechosos, IPs bloqueadas y de confianza
-- ============================================
CREATE TABLE IF NOT EXISTS security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip TEXT NOT NULL,
  kind TEXT NOT NULL,
  path TEXT,
  user_agent TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_security_events_ip ON security_events(ip, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_kind ON security_events(kind, created_at DESC);

CREATE TABLE IF NOT EXISTS blocked_ips (
  ip TEXT PRIMARY KEY,
  reason TEXT NOT NULL,
  blocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  manual BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS trusted_ips (
  ip TEXT PRIMARY KEY,
  label TEXT NOT NULL DEFAULT '',
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  auto BOOLEAN NOT NULL DEFAULT TRUE
);

-- Actividad del equipo en el panel: quién hizo qué (sin datos de clientes). Se borra sola a los 180 días.
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  actor_id UUID,
  action TEXT NOT NULL,
  target TEXT,
  ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_log_owner ON audit_log(owner_id, created_at DESC);

-- ============================================
-- 8. Permisos: todo pasa por el servidor (clave de servicio).
--    Desde el navegador solo se lee el propio perfil y se cambia la marca y el nombre.
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE avatars ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE passkeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE passkey_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE passkey_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_ips ENABLE ROW LEVEL SECURITY;
ALTER TABLE trusted_ips ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT TO authenticated USING ((SELECT auth.uid()) = id);
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);

REVOKE ALL ON profiles FROM anon, authenticated;
-- Todas las columnas menos la contraseña SMTP cifrada (solo la lee el servidor)
GRANT SELECT (id, full_name, email, avatar_url, business_name, agency_logo_url, agency_smtp_host, agency_smtp_port, agency_smtp_user, agency_smtp_sender, agency_smtp_enabled, created_at, updated_at) ON profiles TO authenticated;
GRANT UPDATE (business_name, agency_logo_url, full_name, avatar_url, updated_at) ON profiles TO authenticated;

REVOKE ALL ON team_members, leads, avatars, video_requests, private_pages, passkeys, passkey_challenges,
  passkey_sessions, security_events, blocked_ips, trusted_ips, audit_log FROM anon, authenticated;
GRANT ALL ON profiles, team_members, leads, avatars, video_requests, private_pages, passkeys, passkey_challenges,
  passkey_sessions, security_events, blocked_ips, trusted_ips, audit_log TO service_role;

-- Las funciones de los triggers no se pueden llamar desde la API
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_profile_identity() FROM PUBLIC, anon, authenticated;

-- ============================================
-- 9. Landing /analisis (igual que migrations/2026-12-27-analisis.sql)
-- ============================================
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
