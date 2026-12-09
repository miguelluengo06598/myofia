'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Eye, EyeOff, KeyRound, Loader2, Lock } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { PASSWORD_MAX, PASSWORD_MIN, PRIVATE_PAGES_SETUP_SQL } from '@/lib/privatePageConstants';
import { timeAgo } from '@/components/portal/leadMeta';
import { cn } from '@/lib/utils';

/** Clave de la propuesta privada (/propuesta): ponerla o cambiarla. Nunca se muestra la clave guardada. */
export function PrivateProposal() {
  const { session } = useAuth();
  const token = session?.access_token;
  const [state, setState] = useState<{ hasPassword: boolean; updatedAt: string | null } | null>(null);
  const [setup, setSetup] = useState(false);
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState<'sql' | 'link' | null>(null);
  const [origin, setOrigin] = useState('');

  useEffect(() => setOrigin(window.location.origin), []);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/agency/private-page?slug=propuesta', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setSetup(!!data.setup);
      setState({ hasPassword: !!data.hasPassword, updatedAt: data.updatedAt ?? null });
    } else setState({ hasPassword: false, updatedAt: null });
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const copy = async (text: string, what: 'sql' | 'link') => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(null), 2000); } catch { /* ignore */ }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/agency/private-page', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: 'propuesta', password }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.setup) { setSetup(true); return; }
      if (!res.ok) { setMsg({ ok: false, text: data.error || 'No se pudo guardar la clave' }); return; }
      setPassword('');
      setMsg({ ok: true, text: state?.hasPassword ? 'Clave cambiada. Quien tenía la anterior tendrá que escribir la nueva.' : 'Clave guardada. Ya puedes enviar el enlace y la clave al cliente.' });
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (setup) {
    return (
      <div className="card-liquid rounded-3xl p-5 md:p-6 space-y-4">
        <p className="text-sm text-white/65">Para activar la propuesta privada hace falta crear una tabla. Copia este código, pégalo en <b>Supabase → SQL Editor → Run</b> y vuelve aquí.</p>
        <pre className="whitespace-pre-wrap break-words rounded-2xl border border-white/10 bg-black/30 p-4 text-xs leading-relaxed font-mono max-h-64 overflow-y-auto">{PRIVATE_PAGES_SETUP_SQL}</pre>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => copy(PRIVATE_PAGES_SETUP_SQL, 'sql')} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full portal-cta text-sm cursor-pointer">
            {copied === 'sql' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied === 'sql' ? 'Copiado' : 'Copiar SQL'}
          </button>
          <button onClick={() => { setSetup(false); load(); }} className="px-4 py-2.5 rounded-full border border-white/15 text-sm hover:border-[var(--portal-line-strong)] cursor-pointer">Ya lo he ejecutado</button>
        </div>
      </div>
    );
  }

  const link = `${origin}/propuesta`;
  const active = !!state?.hasPassword;

  return (
    <div className="card-liquid rounded-3xl p-5 md:p-6 space-y-5">
      <div className={cn('rounded-2xl border p-4 flex items-start gap-3', active ? 'border-green-400/30 bg-green-400/[0.06]' : 'border-yellow-400/30 bg-yellow-400/[0.06]')}>
        <Lock className={cn('w-5 h-5 shrink-0 mt-0.5', active ? 'text-green-400' : 'text-yellow-400')} />
        <div className="text-sm">
          <div className="font-semibold">{state === null ? 'Comprobando…' : active ? 'La propuesta está protegida con clave' : 'La propuesta aún no tiene clave'}</div>
          <p className="text-white/65 mt-1">
            {active
              ? `Solo se abre escribiendo la clave.${state?.updatedAt ? ` Último cambio ${timeAgo(state.updatedAt)}.` : ''} Por seguridad no se puede ver la clave guardada: si la olvidas, pon una nueva.`
              : 'Mientras no tenga clave, nadie puede abrirla. Pon una y envía al cliente el enlace y la clave por separado.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <code className="flex-1 truncate rounded-full border border-white/10 bg-black/20 px-4 py-2.5 text-sm">{link || '/propuesta'}</code>
        <div className="flex gap-2">
          <button type="button" onClick={() => copy(link, 'link')} className="inline-flex items-center gap-2 px-4 h-11 rounded-full border border-white/15 text-sm hover:border-[var(--portal-line-strong)] cursor-pointer">
            {copied === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied === 'link' ? 'Copiado' : 'Copiar enlace'}
          </button>
          <a href="/propuesta" target="_blank" rel="noopener" className="inline-flex items-center gap-2 px-4 h-11 rounded-full border border-white/15 text-sm hover:border-[var(--portal-line-strong)]">
            <ExternalLink className="w-4 h-4" /> Abrir
          </a>
        </div>
      </div>

      <form onSubmit={save} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            type={show ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={PASSWORD_MIN}
            maxLength={PASSWORD_MAX}
            required
            autoComplete="new-password"
            placeholder={active ? 'Nueva clave' : 'Clave para la propuesta'}
            aria-label={active ? 'Nueva clave de la propuesta' : 'Clave de la propuesta'}
            className="w-full rounded-full border px-4 py-2.5 pr-11 text-sm outline-none"
          />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ocultar clave' : 'Mostrar clave'} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-white/50 hover:text-white flex items-center justify-center cursor-pointer">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <button type="submit" disabled={busy || password.trim().length < PASSWORD_MIN} className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-full portal-cta text-sm cursor-pointer disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} {active ? 'Cambiar clave' : 'Guardar clave'}
        </button>
      </form>
      <p className="text-xs text-white/45">Mínimo {PASSWORD_MIN} caracteres. Al cambiarla, se cierra el acceso de quien entró con la anterior.</p>
      {msg && <p role="status" className={cn('text-sm', msg.ok ? 'text-green-400' : 'text-red-400')}>{msg.text}</p>}
    </div>
  );
}
