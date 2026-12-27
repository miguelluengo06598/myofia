import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { agencyUser } from '@/lib/routeAuth';
import { checkRateLimit } from '@/lib/validation';
import { ACCOUNT_PASSWORD_MAX, ACCOUNT_PASSWORD_MIN } from '@/lib/passkeyConstants';
import { audit } from '@/lib/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/password { current, next }
 * Exige la contraseña actual (un ordenador desatendido no basta para quedarse la cuenta) y cierra las demás sesiones.
 */
export async function POST(req: NextRequest) {
  const auth = await agencyUser(req);
  if ('error' in auth) return auth.error;
  if (!checkRateLimit(`password:${auth.userId}`, 5, 15 * 60_000).allowed) {
    return NextResponse.json({ error: 'Demasiados intentos. Espera 15 minutos.' }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const current = typeof body.current === 'string' ? body.current : '';
  const next = typeof body.next === 'string' ? body.next : '';
  if (next.length < ACCOUNT_PASSWORD_MIN || Buffer.byteLength(next) > ACCOUNT_PASSWORD_MAX) {
    return NextResponse.json({ error: `Usa entre ${ACCOUNT_PASSWORD_MIN} y ${ACCOUNT_PASSWORD_MAX} caracteres.` }, { status: 400 });
  }
  if (current === next) return NextResponse.json({ error: 'Elige una contraseña distinta a la actual.' }, { status: 400 });

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const { data: account } = await supabaseAdmin.auth.admin.getUserById(auth.userId);
  const email = account?.user?.email;
  if (!url || !anon || !email) return NextResponse.json({ error: 'No se pudo cambiar la contraseña.' }, { status: 503 });

  const check = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: ok, error: wrong } = await check.auth.signInWithPassword({ email, password: current });
  if (wrong || !ok.session) return NextResponse.json({ error: 'La contraseña actual no es correcta.' }, { status: 400 });

  const { error } = await supabaseAdmin.auth.admin.updateUserById(auth.userId, { password: next });
  // Deja abierta solo la sesión desde la que se hace el cambio (también cierra la de la comprobación)
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { error: outError } = await supabaseAdmin.auth.admin.signOut(token, 'others');
  if (error) return NextResponse.json({ error: 'No se pudo cambiar la contraseña.' }, { status: 500 });

  await audit(req, auth, 'password_changed');
  return NextResponse.json({ ok: true, othersClosed: !outError });
}
