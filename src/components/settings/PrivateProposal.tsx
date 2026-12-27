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
      <div className="space-y-4">
        <p className="text-sm text-white/65">Para activar la propuesta privada hace falta crear una tabla. Copia este código, pégalo en <b>Supabase → SQL Editor → Run</b> y vuelve aquí.</p>
        <pre className="whitespace-pre-wrap break-words rounded-2xl border border-white/10 bg-black/30 p-4 text-xs leading-relaxed font-mono max-h-64 overflow-y-auto">{PRIVATE_PAGES_SETUP_SQL}</pre>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => copy(PRIVATE_PAGES_SETUP_SQL, 'sql')} className="pn-btn portal-cta">
            {copied === 'sql' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied === 'sql' ? 'Copiado' : 'Copiar SQL'}
          </button>
          <button onClick={() => { setSetup(false); load(); }} className="pn-btn">Ya lo he ejecutado</button>
        </div>
      </div>
    );
  }

  const link = `${origin}/propuesta`;
  const active = !!state?.hasPassword;

  return (
    <div className="space-y-5">
      <div className={'flex items-start gap-3'}>
        <Lock className={cn('w-5 h-5 shrink-0 mt-0.5', active ? 'text-[var(--signal)]' : 'text-amber-200')} />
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
          <button type="button" onClick={() => copy(link, 'link')} className="pn-btn">
            {copied === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied === 'link' ? 'Copiado' : 'Copiar enlace'}
          </button>
          <a href="/propuesta" target="_blank" rel="noopener" className="pn-btn">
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
            className="w-full pn-field"
          />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ocultar clave' : 'Mostrar clave'} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-white/70 hover:text-white flex items-center justify-center cursor-pointer">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <button type="submit" disabled={busy || password.trim().length < PASSWORD_MIN} className="pn-btn portal-cta">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} {active ? 'Cambiar clave' : 'Guardar clave'}
        </button>
      </form>
      <p className="text-xs text-white/70">Mínimo {PASSWORD_MIN} caracteres. Al cambiarla, se cierra el acceso de quien entró con la anterior.</p>
      {msg && <p role="status" className={cn('text-sm', msg.ok ? 'text-[var(--signal)]' : 'text-red-300')}>{msg.text}</p>}
    </div>
  );
}
