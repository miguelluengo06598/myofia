'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Clapperboard, ExternalLink, Inbox, KeyRound, Lock, MessageCircle, UserRound } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { useLeadsContext, newRequests } from '@/app/portal/leads/context';
import { statusMeta, timeAgo, whatsappUrl } from '@/components/portal/leadMeta';
import { CountUp, EmptyState, Page, Panel, Skeleton } from '@/components/portal/ui';
import { STATUS_LABEL, type VideoStatus } from '@/lib/videos';
import { cn } from '@/lib/utils';

interface VideoRow {
  id: string;
  customer_name: string | null;
  customer_email: string | null;
  avatar_name: string;
  status: VideoStatus;
  due_date: string | null;
  created_at: string;
}

function greeting(): string {
  const h = Number(new Intl.DateTimeFormat('es-ES', { hour: 'numeric', hour12: false, timeZone: 'Europe/Madrid' }).format(new Date()));
  return h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
}

const dueLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

export default function AdminDashboard() {
  const { leads, loading } = useLeadsContext();
  const { user, session } = useAuth();
  const [videos, setVideos] = useState<VideoRow[] | null>(null);
  const [proposal, setProposal] = useState<{ hasPassword: boolean; setup: boolean } | null>(null);

  useEffect(() => {
    const token = session?.access_token;
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    fetch('/api/videos', { headers }).then((r) => r.json()).then((d) => setVideos(d.requests || [])).catch(() => setVideos([]));
    fetch('/api/agency/private-page?slug=propuesta', { headers }).then((r) => r.json()).then((d) => setProposal({ hasPassword: !!d.hasPassword, setup: !!d.setup })).catch(() => {});
  }, [session?.access_token]);

  const stats = useMemo(() => {
    const vs = videos || [];
    const active = vs.filter((v) => v.status !== 'delivered' && v.status !== 'cancelled');
    const today = new Date().toISOString().slice(0, 10);
    return {
      newList: newRequests(leads),
      active: active.sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999')),
      late: active.filter((v) => v.due_date && v.due_date < today).length,
      delivered: vs.filter((v) => v.status === 'delivered').length,
      won: leads.filter((l) => l.status === 'won').length,
    };
  }, [leads, videos]);

  const todayLabel = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(new Date());
  const firstName = (user?.email || '').split('@')[0].split(/[._-]/)[0];

  if (loading) {
    return (
      <Page title="Resumen" subtitle={todayLabel}>
        <Skeleton className="h-52" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      </Page>
    );
  }

  const todos: { n: number; label: string; href: string; icon: React.ReactNode }[] = [
    { n: stats.newList.length, label: stats.newList.length === 1 ? 'solicitud por responder' : 'solicitudes por responder', href: '/portal/leads', icon: <Inbox className="w-4 h-4" /> },
    { n: stats.late, label: stats.late === 1 ? 'vídeo fuera de fecha' : 'vídeos fuera de fecha', href: '/portal/videos', icon: <Clapperboard className="w-4 h-4" /> },
    { n: proposal && !proposal.hasPassword ? 1 : 0, label: 'propuesta sin clave', href: '/portal/propuestas', icon: <KeyRound className="w-4 h-4" /> },
  ].filter((t) => t.n > 0);

  const kpis = [
    { label: 'Solicitudes nuevas', value: stats.newList.length, href: '/portal/leads', icon: <Inbox className="w-4 h-4" /> },
    { label: 'Vídeos en curso', value: stats.active.length, href: '/portal/videos', icon: <Clapperboard className="w-4 h-4" /> },
    { label: 'Vídeos entregados', value: stats.delivered, href: '/portal/videos', icon: <CheckCircle2 className="w-4 h-4" /> },
    { label: 'Clientes ganados', value: stats.won, href: '/portal/leads', icon: <UserRound className="w-4 h-4" /> },
  ];

  return (
    <Page title="Resumen" subtitle={`${greeting()}${firstName ? `, ${firstName}` : ''} · ${todayLabel}`}>
      <section className="pn-hero p-5 md:p-7 pn-in">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-full px-3 py-1 border border-[var(--portal-line-strong)] text-[var(--signal)] mb-3">
              <Lock className="w-3.5 h-3.5" /> Propuesta privada
            </span>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">
              {proposal?.hasPassword ? 'Lista para enviar' : 'Ponle una clave'}
            </h2>
            <p className="text-sm text-white/55 mt-1 max-w-md">
              {proposal?.hasPassword
                ? 'Comparte el enlace y la clave con el cliente. Si cambias la clave, se cierra la sesión a quien ya la tuviera.'
                : 'La propuesta está cerrada hasta que le pongas una clave.'}
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              <Link href="/portal/propuestas" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full portal-cta text-sm">
                <KeyRound className="w-4 h-4" /> {proposal?.hasPassword ? 'Cambiar clave' : 'Poner clave'}
              </Link>
              <a href="/propuesta" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/15 text-sm hover:border-[var(--portal-line-strong)]">
                <ExternalLink className="w-4 h-4" /> Abrir
              </a>
            </div>
          </div>

          <div className="min-w-0">
            <div className="pn-title mb-3">Para hacer ahora</div>
            {todos.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-[var(--portal-line)] bg-white/[0.03] p-4 text-sm text-white/65">
                <CheckCircle2 className="w-5 h-5 text-[var(--signal)] shrink-0" /> Todo al día. No hay nada pendiente.
              </div>
            ) : (
              <ul className="space-y-2">
                {todos.map((t) => (
                  <li key={t.label}>
                    <Link href={t.href} className="flex items-center gap-3 rounded-2xl border border-[var(--portal-line)] bg-white/[0.04] hover:border-[var(--portal-line-strong)] px-4 py-3 transition-colors group">
                      <span className="w-8 h-8 rounded-xl bg-[var(--signal)]/12 text-[var(--signal)] flex items-center justify-center shrink-0">{t.icon}</span>
                      <span className="flex-1 text-sm"><b className="tabular-nums text-base mr-1.5">{t.n}</b>{t.label}</span>
                      <ArrowUpRight className="w-4 h-4 text-white/30 group-hover:text-[var(--signal)] transition-colors" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {kpis.map((k, i) => (
          <Link key={k.label} href={k.href} className="card-liquid card-liquid-interactive rounded-3xl p-4 md:p-5 pn-in" style={{ animationDelay: `${60 + i * 40}ms` }}>
            <div className="pn-title flex items-center gap-1.5">{k.icon}{k.label}</div>
            <div className="text-3xl font-semibold tracking-tight mt-3 tabular-nums"><CountUp value={k.value} /></div>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Solicitudes por responder" action={{ label: 'Ver todas', href: '/portal/leads' }} delay={120}>
          {stats.newList.length === 0 ? (
            <EmptyState icon={<Inbox className="w-6 h-6" />} title="Nada nuevo" text="Las solicitudes del formulario de la web aparecen aquí." />
          ) : (
            <ul className="space-y-1.5">
              {stats.newList.slice(0, 6).map((l) => {
                const wa = whatsappUrl(l.phone);
                const meta = statusMeta(l.status);
                return (
                  <li key={l.id} className="flex items-center gap-2">
                    <Link href={`/portal/leads?open=${l.id}`} className="pn-row flex-1 min-w-0 flex items-center gap-3 rounded-2xl px-3 py-2.5">
                      <span className={cn('w-2 h-2 rounded-full shrink-0', meta.dotColor)} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium truncate">{l.name}{l.company ? <span className="text-white/45 font-normal"> · {l.company}</span> : null}</span>
                        <span className="block text-xs text-white/45 truncate">{l.message}</span>
                      </span>
                      <span className="text-[11px] text-white/40 shrink-0">{timeAgo(l.created_at)}</span>
                    </Link>
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp a ${l.name}`} className="w-9 h-9 rounded-xl border border-white/10 hover:border-[var(--portal-line-strong)] flex items-center justify-center shrink-0">
                        <MessageCircle className="w-4 h-4 text-green-400" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Vídeos en curso" action={{ label: 'Ver todos', href: '/portal/videos' }} delay={160}>
          {videos === null ? (
            <Skeleton className="h-40" />
          ) : stats.active.length === 0 ? (
            <EmptyState icon={<Clapperboard className="w-6 h-6" />} title="Sin vídeos en curso" text="Crea uno desde Vídeos → Nuevo vídeo." />
          ) : (
            <ul className="space-y-1.5">
              {stats.active.slice(0, 6).map((v) => {
                const late = !!v.due_date && v.due_date < new Date().toISOString().slice(0, 10);
                return (
                  <li key={v.id}>
                    <Link href="/portal/videos" className="pn-row flex items-center gap-3 rounded-2xl px-3 py-2.5">
                      <Clapperboard className="w-4 h-4 text-[var(--signal)] shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium truncate">{v.customer_name || v.customer_email || 'Sin cliente'}</span>
                        <span className="block text-xs text-white/45 truncate">{STATUS_LABEL[v.status]}{v.avatar_name ? ` · ${v.avatar_name}` : ''}</span>
                      </span>
                      {v.due_date && <span className={cn('text-[11px] shrink-0', late ? 'text-red-400 font-semibold' : 'text-white/45')}>{dueLabel(v.due_date)}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </Page>
  );
}
