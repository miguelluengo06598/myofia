'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { supabase } from '@/lib/supabase';
import { Notice, type Msg } from '@/components/portal/ui';
import { ACCOUNT_PASSWORD_MIN } from '@/lib/passkeyConstants';

/** Cambiar la contraseña (pide la actual) y cerrar todas las sesiones abiertas. */
export function ChangePassword() {
  const { session } = useAuth();
  const [f, setF] = useState({ current: '', next: '', repeat: '' });
  const [busy, setBusy] = useState<'save' | 'out' | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (f.next.length < ACCOUNT_PASSWORD_MIN) return setMsg({ ok: false, text: `Usa al menos ${ACCOUNT_PASSWORD_MIN} caracteres.` });
    if (f.next !== f.repeat) return setMsg({ ok: false, text: 'Las contraseñas nuevas no coinciden.' });
    setBusy('save');
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ current: f.current, next: f.next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg({ ok: false, text: data.error || 'No se pudo cambiar la contraseña.' });
      setF({ current: '', next: '', repeat: '' });
      setMsg({ ok: true, text: data.othersClosed ? 'Contraseña cambiada. Se han cerrado las demás sesiones.' : 'Contraseña cambiada, pero no se pudieron cerrar las demás sesiones. Usa el botón de abajo.' });
    } catch {
      setMsg({ ok: false, text: 'Sin conexión. Inténtalo de nuevo.' });
    } finally {
      setBusy(null);
    }
  };

  const closeAll = async () => {
    if (!confirm('Se cerrará la sesión en todos tus dispositivos, también en este. ¿Seguir?')) return;
    setBusy('out');
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    if (error) {
      setBusy(null);
      return setMsg({ ok: false, text: 'No se pudieron cerrar las sesiones. Inténtalo de nuevo.' });
    }
    window.location.href = '/auth';
  };

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="space-y-4">
        <label className="block sm:max-w-[calc(50%-0.5rem)]"><span className="pn-label">Contraseña actual</span><input type="password" required value={f.current} onChange={set('current')} autoComplete="current-password" className="pn-field" /></label>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block"><span className="pn-label">Contraseña nueva</span><input type="password" required value={f.next} onChange={set('next')} autoComplete="new-password" className="pn-field" /></label>
          <label className="block"><span className="pn-label">Repite la nueva</span><input type="password" required value={f.repeat} onChange={set('repeat')} autoComplete="new-password" className="pn-field" /></label>
        </div>
        <button type="submit" disabled={!!busy || !f.current || !f.next} className="pn-btn portal-cta">{busy === 'save' && <Loader2 className="w-4 h-4 animate-spin" />} Cambiar contraseña</button>
        <Notice msg={msg} />
      </form>
      <div className="border-t border-[var(--portal-line)] pt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/75 max-w-md">Si has perdido un dispositivo o entraste desde uno ajeno, cierra todas tus sesiones.</p>
        <button type="button" onClick={closeAll} disabled={!!busy} className="pn-btn">{busy === 'out' && <Loader2 className="w-4 h-4 animate-spin" />} Cerrar todas las sesiones</button>
      </div>
    </div>
  );
}
