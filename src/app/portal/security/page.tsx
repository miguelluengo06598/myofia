'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Copy, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { EmptyState, Page, Panel, Skeleton, Tabs } from '@/components/portal/ui';
import { timeAgo } from '@/components/portal/leadMeta';
import { PasskeysSettings } from '@/components/settings/PasskeysSettings';
import { ChangePassword } from '@/components/settings/ChangePassword';
import { IDLE_HOURS } from '@/hooks/useIdleSignOut';
import { AUDIT_LABEL, type AuditAction } from '@/lib/auditLabels';
import { ROLE_LABEL } from '@/lib/roles';
import { KIND_LABEL, SECURITY_SETUP_SQL, type SecurityKind } from '@/lib/security';

interface Blocked { ip: string; reason: string; blocked_at: string; expires_at: string | null; manual: boolean }
interface Trusted { ip: string; label: string; added_at: string; last_seen: string; auto: boolean }
interface EventRow { id: string; ip: string; kind: SecurityKind; path: string | null; created_at: string }
interface Activity { id: string; who: string; action: AuditAction; target: string | null; ip: string | null; created_at: string }
interface Data { myIp: string; blocked: Blocked[]; events: EventRow[]; trusted: Trusted[]; activity: Activity[]; canManage: boolean }

type Tab = 'acceso' | 'actividad' | 'ips';

const when = (d: string) => new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const until = (b: Blocked) => (b.expires_at ? `hasta el ${when(b.expires_at)}` : 'para siempre');
const detail = (a: Activity) => (a.action === 'team_role' || a.action === 'team_invited' ? ROLE_LABEL[a.target as keyof typeof ROLE_LABEL] : a.target) || '';
const row = 'flex flex-wrap items-center gap-x-3 gap-y-2 py-3';

export default function SecurityPage() {
  const { session } = useAuth();
  const token = session?.access_token;
  const [tab, setTab] = useState<Tab>('acceso');
  const [data, setData] = useState<Data | null>(null);
  const [setup, setSetup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [newIp, setNewIp] = useState('');
  const [days, setDays] = useState('30');
  const [trustLabel, setTrustLabel] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/security', { headers: { Authorization: `Bearer ${token}` } });
      const d = await res.json();
      if (d.setup) return setSetup(true);
      if (!res.ok) throw new Error(d.error);
      setSetup(false);
      setData(d);
      setError(null);
    } catch {
      setError('No se pudo cargar la actividad ni los bloqueos.');
    }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  const send = async (key: string, method: 'POST' | 'DELETE', query: string, body?: unknown) => {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch(`/api/security${query}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setError(d.error || 'No se pudo completar la acción'); return false; }
      await load();
      return true;
    } catch {
      setError('Sin conexión. Inténtalo de nuevo.');
      return false;
    } finally {
      setBusy(null);
    }
  };
  const block = (ip: string, d: number | null) => send(ip, 'POST', '', { ip, days: d ?? undefined });

  // Intentos agrupados por IP, sin las ya bloqueadas
  const suspicious = useMemo(() => {
    const blocked = new Set(data?.blocked.map((b) => b.ip));
    const map = new Map<string, { ip: string; n: number; kinds: Set<SecurityKind>; last: string }>();
    for (const e of data?.events || []) {
      if (blocked.has(e.ip)) continue;
      const g = map.get(e.ip) || { ip: e.ip, n: 0, kinds: new Set<SecurityKind>(), last: e.created_at };
      g.n += 1;
      g.kinds.add(e.kind);
      if (e.created_at > g.last) g.last = e.created_at;
      map.set(e.ip, g);
    }
    return [...map.values()].sort((a, b) => b.last.localeCompare(a.last)).slice(0, 15);
  }, [data]);

  const loadingBlock = !data && !error && <Skeleton className="h-56" />;
  const canManage = !!data?.canManage;

  return (
    <Page
      title="Seguridad"
      width="max-w-3xl"
      tabs={<Tabs label="Seguridad" value={tab} onChange={setTab} items={[{ id: 'acceso', label: 'Tu acceso' }, { id: 'actividad', label: 'Actividad' }, { id: 'ips', label: 'Bloqueos', count: data?.blocked.length }]} />}
    >
      {error && tab !== 'acceso' && <p role="alert" className="text-sm text-red-300">{error}</p>}

      {tab === 'acceso' && (
        <>
          <Panel title="Entrar con huella o cara"><PasskeysSettings /></Panel>
          <Panel title="Contraseña y sesiones" text={`El panel se cierra solo tras ${IDLE_HOURS} horas sin usarlo.`}><ChangePassword /></Panel>
        </>
      )}

      {tab !== 'acceso' && setup && (
        <Panel title="Faltan las tablas de seguridad" text="Copia este código, ejecútalo en Supabase → SQL Editor y vuelve aquí.">
          <pre className="whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-black/30 p-4 text-xs leading-relaxed font-mono max-h-72 overflow-y-auto">{SECURITY_SETUP_SQL}</pre>
          <div className="flex flex-wrap gap-2 mt-4">
            <button onClick={async () => { try { await navigator.clipboard.writeText(SECURITY_SETUP_SQL); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } }} className="pn-btn portal-cta">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copiado' : 'Copiar código'}
            </button>
            <button onClick={load} className="pn-btn">Ya lo he ejecutado</button>
          </div>
        </Panel>
      )}

      {tab === 'actividad' && !setup && (loadingBlock || (data && (
        <Panel title="Quién ha hecho qué" text="Entradas y cambios importantes del equipo. Se guardan 180 días.">
          {data.activity.length === 0 ? <EmptyState title="Aún no hay actividad" text="Se empieza a apuntar desde la próxima entrada." /> : (
            <ul className="divide-y divide-white/10 -my-3">
              {data.activity.map((a) => (
                <li key={a.id} className="py-3 flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[15px]">{AUDIT_LABEL[a.action] ?? a.action}{detail(a) && <span className="text-white/70"> · {detail(a)}</span>}</div>
                    <div className="text-sm text-white/70 truncate">{a.who}{a.ip && a.ip !== 'unknown' ? ` desde ${a.ip}` : ''}</div>
                  </div>
                  <time dateTime={a.created_at} className="text-sm text-white/70 shrink-0">{when(a.created_at)}</time>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )))}

      {tab === 'ips' && !setup && (loadingBlock || (data && (
        <>
          <Panel title="IPs bloqueadas" text="Quien falla la clave seis veces en 15 minutos o busca agujeros en la web se bloquea solo.">
            {data.blocked.length === 0 ? <EmptyState icon={<ShieldCheck className="w-6 h-6" />} title="Nadie bloqueado" /> : (
              <ul className="divide-y divide-white/10 -mt-3">
                {data.blocked.map((b) => (
                  <li key={b.ip} className={row}>
                    <div className="min-w-0 flex-1 basis-52">
                      <div className="text-[15px] font-medium break-all">{b.ip}</div>
                      <div className="text-sm text-white/70 break-words">{b.reason}, {until(b)}</div>
                    </div>
                    {canManage && <button onClick={() => send(b.ip, 'DELETE', `?ip=${encodeURIComponent(b.ip)}`)} disabled={!!busy} className="pn-btn">{busy === b.ip && <Loader2 className="w-4 h-4 animate-spin" />} Desbloquear</button>}
                  </li>
                ))}
              </ul>
            )}
            {canManage && (
              <form onSubmit={async (e) => { e.preventDefault(); if (await block(newIp.trim(), days === 'forever' ? null : Number(days))) setNewIp(''); }} className="mt-3 pt-5 border-t border-white/10 grid sm:grid-cols-[1fr_10rem_auto] gap-3 items-end">
                <label className="block"><span className="pn-label">Bloquear una IP</span><input required value={newIp} onChange={(e) => setNewIp(e.target.value)} placeholder="203.0.113.7" className="pn-field" /></label>
                <label className="block"><span className="pn-label">Durante</span>
                  <select value={days} onChange={(e) => setDays(e.target.value)} className="pn-field"><option value="1">1 día</option><option value="7">7 días</option><option value="30">30 días</option><option value="forever">Siempre</option></select>
                </label>
                <button type="submit" disabled={!!busy || !newIp.trim()} className="pn-btn">Bloquear</button>
              </form>
            )}
          </Panel>

          <Panel title="Intentos sospechosos" text="Últimos 7 días, sin contar las IPs ya bloqueadas.">
            {suspicious.length === 0 ? <EmptyState icon={<ShieldCheck className="w-6 h-6" />} title="Todo tranquilo" /> : (
              <ul className="divide-y divide-white/10 -my-3">
                {suspicious.map((g) => (
                  <li key={g.ip} className={row}>
                    <div className="min-w-0 flex-1 basis-52">
                      <div className="text-[15px] font-medium break-all">{g.ip}</div>
                      <div className="text-sm text-white/70">{[...g.kinds].map((k) => KIND_LABEL[k]).join(', ')}. {g.n === 1 ? 'Una vez' : `${g.n} veces`}, {timeAgo(g.last).toLowerCase()}</div>
                    </div>
                    {canManage && g.ip !== data.myIp && <button onClick={() => block(g.ip, 30)} disabled={!!busy} className="pn-btn pn-btn-danger">{busy === g.ip && <Loader2 className="w-4 h-4 animate-spin" />} Bloquear 30 días</button>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="IPs de confianza" text="Nunca se bloquean. Se añaden solas al entrar en el panel; quita las de redes que no sean tuyas.">
            {data.trusted.length === 0 ? <EmptyState title="Ninguna todavía" /> : (
              <ul className="divide-y divide-white/10 -my-3">
                {data.trusted.map((t) => (
                  <li key={t.ip} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-medium break-all">{t.ip}{t.ip === data.myIp && <span className="text-[var(--signal)] font-normal"> (la tuya)</span>}</div>
                      <div className="text-sm text-white/70 truncate">{t.label || (t.auto ? 'Añadida al entrar' : 'Añadida a mano')}, usada {timeAgo(t.last_seen).toLowerCase()}</div>
                    </div>
                    {canManage && <button onClick={() => send(t.ip, 'DELETE', `?ip=${encodeURIComponent(t.ip)}&trusted=1`)} disabled={!!busy} aria-label={`Quitar ${t.ip}`} title="Quitar" className="pn-icon-btn"><Trash2 className="w-[18px] h-[18px]" /></button>}
                  </li>
                ))}
              </ul>
            )}
            {canManage && data.myIp && data.myIp !== 'unknown' && !data.trusted.some((t) => t.ip === data.myIp) && (
              <form onSubmit={async (e) => { e.preventDefault(); if (await send('trust', 'POST', '', { trust: true, label: trustLabel.trim() || undefined })) setTrustLabel(''); }} className="mt-5 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-end gap-3">
                <label className="block flex-1"><span className="pn-label">Tu IP actual es {data.myIp}. Ponle un nombre</span><input value={trustLabel} onChange={(e) => setTrustLabel(e.target.value)} maxLength={80} placeholder="Oficina" className="pn-field" /></label>
                <button type="submit" disabled={!!busy} className="pn-btn">Añadir</button>
              </form>
            )}
          </Panel>
        </>
      )))}
    </Page>
  );
}
