import { readFile } from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/validation';
import { countRecentByDetail, getClientIp, isBlocked, reportSuspicious } from '@/lib/security';
import { PASSWORD_MAX, checkSession, cookieName, getPageHash, makeSession, verifyPassword } from '@/lib/privatePages';

/**
 * /propuesta — página privada.
 * GET: con sesión válida sirve content/propuesta.html; si no, la pantalla de acceso.
 * POST: comprueba la clave (puesta en Panel → Ajustes → Empresa → Propuesta privada) y abre sesión.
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
<meta name="theme-color" content="#07090f">
<title>Propuesta privada · Myofia</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@300;400;500&display=swap" rel="stylesheet">
<style>
  *,*::before,*::after{box-sizing:border-box}
  html,body{height:100%}
  body{margin:0;background:#07090f;color:#ede9e3;font:400 1rem/1.6 "Inter Tight",system-ui,sans-serif;-webkit-font-smoothing:antialiased;display:grid;place-items:center;padding:1.5rem;overflow:hidden}
  body::before{content:"";position:fixed;inset:auto;left:50%;top:50%;width:90vmax;height:90vmax;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(242,162,58,.16),rgba(242,162,58,.03) 55%,transparent);z-index:-1}
  body::after{content:"";position:fixed;inset:0;pointer-events:none;opacity:.05;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
  main{width:min(100%,26rem);animation:in 1s cubic-bezier(.16,.84,.24,1) both}
  @keyframes in{from{opacity:0;transform:translateY(16px)}}
  .logo{display:flex;width:max-content;align-items:center;gap:.55rem;margin-bottom:3rem}
  .logo svg{width:24px;height:24px}.logo span{font-weight:500;font-size:1.2rem;letter-spacing:-.04em}
  .lock{display:inline-flex;align-items:center;gap:.6rem;font-size:.85rem;color:#b9b8b4;margin-bottom:1.25rem}
  .lock i{width:6px;height:6px;border-radius:50%;background:#f2a23a;box-shadow:0 0 0 5px rgba(242,162,58,.15)}
  h1{margin:0 0 1rem;font-weight:500;font-size:clamp(2.4rem,8vw,3.2rem);line-height:1;letter-spacing:-.045em}
  h1 em{font-family:"Instrument Serif",Georgia,serif;font-weight:400;letter-spacing:-.01em;color:#ebc68e}
  p{margin:0 0 2rem;color:#b9b8b4;font-weight:300}
  label{display:block;font-size:.82rem;color:#7f8391;margin-bottom:.5rem}
  .field{display:flex;gap:.5rem;padding:.4rem;border-radius:999px;background:#10141f;box-shadow:inset 0 0 0 1px rgba(237,233,227,.12);transition:box-shadow .3s}
  .field:focus-within{box-shadow:inset 0 0 0 1px #f2a23a,0 0 0 4px rgba(242,162,58,.12)}
  input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#ede9e3;font:inherit;font-size:1rem;padding:.6rem .9rem;letter-spacing:.04em}
  button{border:0;cursor:pointer;border-radius:999px;background:#f2a23a;color:#120c03;font:500 .95rem/1 "Inter Tight",system-ui,sans-serif;padding:0 1.3rem;display:inline-flex;align-items:center;gap:.5rem;transition:background .3s}
  button:hover{background:#f6b358}
  button:focus-visible{outline:1.5px solid #ebc68e;outline-offset:3px}
  .err{margin:1rem 0 0;font-size:.9rem;color:#f0a58a}
  small{display:block;margin-top:3rem;color:#7f8391;font-size:.8rem}
</style>
</head>
<body>
<main>
  <div class="logo"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="20" cy="12.5" r="4.5" fill="#f2a23a"/></svg><span>myofia</span></div>
  <div class="lock"><i></i>Documento privado</div>
  <h1>Vuestra <em>propuesta.</em></h1>
  <p>Escribe la clave que te hemos enviado para abrirla.</p>
  <form method="post" action="/propuesta" autocomplete="off">
    <label for="clave">Clave de acceso</label>
    <div class="field">
      <input id="clave" name="clave" type="password" required maxlength="${PASSWORD_MAX}" autofocus${error ? ' aria-invalid="true" aria-describedby="err"' : ''}>
      <button type="submit">Entrar <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></button>
    </div>
    ${error ? `<p class="err" id="err" role="alert">${esc(error)}</p>` : ''}
  </form>
  <small>Myofia · Vídeo 3D, IA y locución</small>
</main>
</body>
</html>`;
}
