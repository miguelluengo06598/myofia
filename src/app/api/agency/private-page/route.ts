import { NextRequest, NextResponse } from 'next/server';
import { agencyUser } from '@/lib/routeAuth';
import { audit } from '@/lib/audit';
import { checkRateLimit } from '@/lib/validation';
import { PASSWORD_MAX, PASSWORD_MIN, PRIVATE_PAGES, getPageHash, setPagePassword, type PrivateSlug } from '@/lib/privatePages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function slugFrom(value: unknown): PrivateSlug | null {
  return typeof value === 'string' && value in PRIVATE_PAGES ? (value as PrivateSlug) : null;
}

// GET /api/agency/private-page?slug=propuesta → ¿tiene clave? (nunca devuelve la clave)
export async function GET(req: NextRequest) {
  const auth = await agencyUser(req);
  if ('error' in auth) return auth.error;
  const slug = slugFrom(req.nextUrl.searchParams.get('slug') || 'propuesta');
  if (!slug) return NextResponse.json({ error: 'Página desconocida' }, { status: 400 });
  const { hash, updatedAt, setup } = await getPageHash(slug);
  return NextResponse.json({ setup, hasPassword: !!hash, updatedAt });
}

// POST /api/agency/private-page { slug, password } → pone o cambia la clave
export async function POST(req: NextRequest) {
  const auth = await agencyUser(req, { write: true });
  if ('error' in auth) return auth.error;
  if (!checkRateLimit(`private-page-set:${auth.userId}`, 10, 60_000).allowed) {
    return NextResponse.json({ error: 'Demasiados cambios seguidos. Espera un minuto.' }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const slug = slugFrom(body.slug ?? 'propuesta');
  if (!slug) return NextResponse.json({ error: 'Página desconocida' }, { status: 400 });
  const password = typeof body.password === 'string' ? body.password.trim() : '';
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    return NextResponse.json({ error: `La clave debe tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.` }, { status: 400 });
  }
  const result = await setPagePassword(slug, password, auth.userId);
  if (!result.ok) {
    return NextResponse.json(
      result.setup ? { error: 'Falta crear la tabla en Supabase', setup: true } : { error: 'No se pudo guardar la clave' },
      { status: result.setup ? 409 : 500 },
    );
  }
  await audit(req, auth, 'proposal_password');
  return NextResponse.json({ ok: true });
}
