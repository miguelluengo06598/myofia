import { readFile } from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/validation';
import { countRecentByDetail, getClientIp, isBlocked, reportSuspicious } from '@/lib/security';
import { PASSWORD_MAX, checkSession, cookieName, getPageHash, makeSession, verifyPassword } from '@/lib/privatePages';

/**
 * /propuesta — página privada.
 * GET: con sesión válida sirve content/propuesta.html; si no, la pantalla de acceso.
 * POST: comprueba la clave (puesta en Panel → Propuesta) y abre sesión.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SLUG = 'propuesta' as const;
const PRIVATE_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

const ERRORS: Record<string, string> = {
  clave: 'Esa clave no es correcta. Vuelve a intentarlo.',
  espera: 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  'sin-clave': 'Esta propuesta todavía no tiene clave. Pídesela a quien te la envió.',
};

function redirect(req: NextRequest, error?: string) {
  const url = new URL('/propuesta', req.url);
  if (error) url.searchParams.set('error', error);
  return NextResponse.redirect(url, 303);
}

export async function GET(req: NextRequest) {
  const { hash } = await getPageHash(SLUG);
  if (checkSession(SLUG, req.cookies.get(cookieName(SLUG))?.value, hash)) {
    const html = await readFile(path.join(process.cwd(), 'content', 'propuesta.html'), 'utf8');
    return new NextResponse(html, { headers: PRIVATE_HEADERS });
  }
  const error = ERRORS[req.nextUrl.searchParams.get('error') || ''] || '';
  return new NextResponse(loginPage(error), { status: hash ? 401 : 200, headers: PRIVATE_HEADERS });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  if (await isBlocked(ip)) return redirect(req, 'espera');
  if (!checkRateLimit(`private-page:${ip}`, 8, 10 * 60_000).allowed) return redirect(req, 'espera');

  // Ataque repartido entre muchas IPs: con 40 fallos en una hora se pausa el formulario para todos durante esa hora
  if ((await countRecentByDetail('login_failed', 'clave de /propuesta', 60 * 60_000, 40)) >= 40) return redirect(req, 'espera');

  const form = await req.formData().catch(() => null);
  const password = String(form?.get('clave') ?? '').trim().slice(0, PASSWORD_MAX);
  const { hash } = await getPageHash(SLUG);
  if (!hash) return redirect(req, 'sin-clave');

  if (!password || !(await verifyPassword(password, hash))) {
    await reportSuspicious({ ip, kind: 'login_failed', path: '/propuesta', userAgent: req.headers.get('user-agent'), detail: 'clave de /propuesta' });
    return redirect(req, 'clave');
  }

  const session = makeSession(SLUG, hash);
  const res = redirect(req);
  res.cookies.set(cookieName(SLUG), session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/propuesta',
    maxAge: session.maxAge,
  });
  return res;
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function loginPage(error: string) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0c1208">
<title>Propuesta privada · Myofia</title>
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Unbounded:wght@700;800;900&display=swap" rel="stylesheet">
<style>
  *,*::before,*::after{box-sizing:border-box}
  body{margin:0;min-height:100svh;background:#0c1208;color:#ecf2e0;color-scheme:dark;font:400 1rem/1.6 "Inter",system-ui,sans-serif;-webkit-font-smoothing:antialiased;display:grid;place-items:center;padding:1rem}
  /* escena: la misma luz de ventana que la web */
  .scene { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; background: linear-gradient(160deg, #18220d, #0c1208 55%, #090e06); }
  .scene::before { content: ""; position: absolute; width: max(62vw, 520px); height: 92vh; right: -4vw; top: -6vh; transform: skew(-14deg, 9deg); filter: blur(16px); opacity: .5;
    background: linear-gradient(90deg, transparent 31%, #0f170a 31% 35%, transparent 35% 65%, #0f170a 65% 69%, transparent 69%), linear-gradient(180deg, transparent 46%, #0f170a 46% 51%, transparent 51%), linear-gradient(200deg, #b9e02f, #6d9218 38%, #2c3d0f 78%, transparent); }
  .scene::after { content: ""; position: absolute; width: 70vw; height: 60vh; left: -20vw; bottom: -25vh; border-radius: 50%; background: rgba(109,146,24,.3); filter: blur(90px); }
  main{width:min(100%,28rem);padding:clamp(1.5rem,6vw,2.5rem);background:rgba(24,33,16,.58);border:1px solid rgba(236,242,224,.16);border-radius:1.5rem;-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px)}
  .logo,h1{font-family:"Unbounded",system-ui,sans-serif;letter-spacing:-.035em}
  .logo{font-weight:900;font-size:1.2rem;line-height:1}.logo b{color:#d3ff3c;font-weight:900}
  h1{margin:2.25rem 0 .75rem;font-weight:700;font-size:1.75rem;line-height:1.15}
  p{margin:0 0 1.75rem;color:rgba(236,242,224,.78)}
  label{display:block;font-size:.9rem;color:rgba(236,242,224,.78);margin-bottom:.4rem}
  input{width:100%;min-height:3rem;padding:.7rem .9rem;border-radius:.75rem;border:1px solid rgba(236,242,224,.3);background:rgba(9,14,6,.6);color:#ecf2e0;font:inherit}
  input:focus{outline:0;border-color:#d3ff3c;box-shadow:0 0 0 3px rgba(211,255,60,.2)}
  button{width:100%;min-height:3.1rem;margin-top:.9rem;border:0;border-radius:999px;background:#d3ff3c;color:#0c1208;font:600 .95rem/1 "Inter",system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:.5rem;transition:background-color .15s}
  button:hover{background:#e2ff7d}
  button:focus-visible{outline:2px solid #d3ff3c;outline-offset:3px}
  .err{margin:1rem 0 0;font-size:.95rem;color:#ffb4a8}
</style>
</head>
<body>
<div class="scene" aria-hidden="true"></div>
<main>
  <div class="logo">myofi<b>a</b></div>
  <h1>Vuestra propuesta</h1>
  <p>Escribe la clave que te hemos enviado para abrirla.</p>
  <form method="post" action="/propuesta" autocomplete="off">
    <label for="clave">Clave de acceso</label>
      <input id="clave" name="clave" type="password" required maxlength="${PASSWORD_MAX}" autofocus${error ? ' aria-invalid="true" aria-describedby="err"' : ''}>
      <button type="submit">Entrar <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></button>
    ${error ? `<p class="err" id="err" role="alert">${esc(error)}</p>` : ''}
  </form>
</main>
</body>
</html>`;
}
