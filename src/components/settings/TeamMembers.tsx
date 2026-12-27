'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { usePortalRoleContext } from '@/app/portal/context';
import { EmptyState, Notice, Skeleton, type Msg } from '@/components/portal/ui';
import { ROLE_HELP, ROLE_LABEL } from '@/lib/roles';

type Role = keyof typeof ROLE_HELP;

interface TeamMember {
  id: string;
  email: string;
  role: Role;
  status: string;
}

/** Invitar a personas, cambiar su permiso o quitarles el acceso. */
export function TeamMembers() {
  const { session, user } = useAuth();
  const { teamRole } = usePortalRoleContext();
  const token = session?.access_token;
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('member');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);

  const isAdmin = teamRole === 'owner' || teamRole === 'admin';
  const roles = (Object.keys(ROLE_HELP) as Role[]).filter((r) => isAdmin || r !== 'admin');

  const call = useCallback(async (url: string, method = 'GET', body?: unknown) => {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'No se pudo completar');
    return data;
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setMembers((await call('/api/team/members')).members || []);
    } catch {
      setMembers([]);
      setMsg({ ok: false, text: 'No se pudo cargar el equipo.' });
    }
  }, [token, call]);
  useEffect(() => { load(); }, [load]);

  const run = async (key: string, action: () => Promise<string>) => {
    setBusy(key);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await action() });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo completar' });
    } finally {
      setBusy(null);
    }
  };

  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    const to = email.trim();
    run('invite', async () => {
      const data = await call('/api/team/invite', 'POST', { email: to, role });
      setEmail('');
      return data.emailSent === false ? `Invitación creada para ${to}, pero no se pudo enviar el correo. Revisa Ajustes → Correo.` : `Invitación enviada a ${to}. Caduca en 7 días.`;
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={invite} className="space-y-3">
        <div className="grid sm:grid-cols-[1fr_12rem_auto] gap-3 items-end">
          <label className="block"><span className="pn-label">Email</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="persona@empresa.com" className="pn-field" /></label>
          <label className="block"><span className="pn-label">Permiso</span>
            <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="pn-field">{roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>
          </label>
          <button type="submit" disabled={busy === 'invite' || !email.trim()} className="pn-btn portal-cta">{busy === 'invite' && <Loader2 className="w-4 h-4 animate-spin" />} Invitar</button>
        </div>
        <p className="text-sm text-white/70">{ROLE_LABEL[role]}: {ROLE_HELP[role]}</p>
      </form>
      <Notice msg={msg} />

      {members === null ? <Skeleton className="h-24" /> : members.length === 0 ? (
        <EmptyState title="Solo estás tú" text="Cuando invites a alguien aparecerá aquí." />
      ) : (
        <ul className="divide-y divide-white/10 border-t border-[var(--portal-line)]">
          {members.map((m) => {
            const locked = m.email.toLowerCase() === user?.email?.toLowerCase() || (m.role === 'admin' && !isAdmin);
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1 basis-52">
                  <div className="text-[15px] font-medium truncate">{m.email}</div>
                  {m.status !== 'accepted' && <div className="text-sm text-white/70">Invitación sin aceptar</div>}
                </div>
                {locked ? <span className="text-sm text-white/75">{ROLE_LABEL[m.role]}</span> : (
                  <>
                    <select value={m.role} disabled={!!busy} onChange={(e) => { const next = e.target.value; run(m.id, async () => { await call(`/api/team/members/${m.id}`, 'PATCH', { role: next }); return 'Permiso cambiado.'; }); }} aria-label={`Permiso de ${m.email}`} className="pn-field w-44!">
                      {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                    <button type="button" disabled={!!busy} onClick={() => confirm(`¿Quitar el acceso a ${m.email}?`) && run(m.id, async () => { await call(`/api/team/members/${m.id}`, 'DELETE'); return `${m.email} ya no tiene acceso.`; })} className="pn-btn pn-btn-danger">Quitar</button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
