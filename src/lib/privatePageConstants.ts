/** Constantes de las páginas privadas que también usa el navegador (sin crypto ni Supabase). */

export const PRIVATE_PAGES = { propuesta: 'Propuesta' } as const;
export type PrivateSlug = keyof typeof PRIVATE_PAGES;

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;
export const SESSION_DAYS = 14;

export const PRIVATE_PAGES_SETUP_SQL = `-- Páginas privadas con clave (por ejemplo, /propuesta).
CREATE TABLE IF NOT EXISTS private_pages (
  slug TEXT PRIMARY KEY CHECK (slug ~ '^[a-z0-9-]{1,40}$'),
  password_hash TEXT NOT NULL,
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE private_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private_pages FROM anon, authenticated;
GRANT ALL ON private_pages TO service_role;`;
