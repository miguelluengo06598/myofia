'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Clapperboard, Fingerprint, Inbox, LockKeyhole, MessageCircle, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { useLeadsContext, newRequests } from '@/app/portal/leads/context';
import { usePortalRoleContext } from '@/app/portal/context';
import { timeAgo, whatsappUrl } from '@/components/portal/leadMeta';
import { EmptyState, Page, Panel, Skeleton } from '@/components/portal/ui';
import { PASSKEYS_REQUIRED } from '@/lib/passkeyConstants';
import { STATUS_LABEL, type VideoStatus } from '@/lib/videos';
import { cn } from '@/lib/utils';

interface VideoRow {
  id: string;
  customer_name: string | null;
  customer_email: string | null;
  avatar_name: string;
  status: VideoStatus;
  due_date: string | null;
}

const dueLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const madridToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());

export default function AdminDashboard() {
  const { leads, loading } = useLeadsContext();
  const { session } = useAuth();
  const { passkeys } = usePortalRoleContext();
  const [videos, setVideos] = useState<VideoRow[] | null>(null);
  const [videosFailed, setVideosFailed] = useState(false);
  const [proposalReady, setProposalReady] = useState<boolean | null>(null);

  useEffect(() => {
    const token = session?.access_token;
    if (!token) return;
    const get = (url: string) => fetch(url, { headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    get('/api/videos').then((d) => setVideos(d.requests || [])).catch(() => { setVideos([]); setVideosFailed(true); });
    get('/api/agency/private-page?slug=propuesta').then((d) => setProposalReady(!!d.hasPassword)).catch(() => {});
  }, [session?.access_token]);

  const today = madridToday();
  const data = useMemo(() => {
    const active = (videos || [])
      .filter((v) => v.status !== 'delivered' && v.status !== 'cancelled')
      .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'));
    return {
      waiting: newRequests(leads),
      contacted: leads.filter((l) => l.status === 'contacted').length,
      won: leads.filter((l) => l.status === 'won').length,
      active,
      late: active.filter((v) => v.due_date && v.due_date < today).length,
    };
  }, [leads, videos, today]);

  const dateLabel = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(new Date());
  const subtitle = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);

  if (loading) {
    return (
      <Page title="Inicio" subtitle={subtitle}>
        <Skeleton className="h-24" />
        <div className="grid gap-5 xl:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
      </Page>
    );
  }

  const pending: { icon: LucideIcon; text: string; href: string }[] = [];
  if (data.late) pending.push({ icon: Clapperboard, text: data.late === 1 ? 'Un vídeo ha pasado su fecha de entrega' : `${data.late} vídeos han pasado su fecha de entrega`, href: '/portal/videos' });
  if (proposalReady === false) pending.push({ icon: LockKeyhole, text: 'Pon una clave a la propuesta para poder enviarla', href: '/portal/propuestas' });
  if (passkeys < PASSKEYS_REQUIRED) pending.push({ icon: Fingerprint, text: passkeys ? 'Registra un segundo dispositivo para proteger el panel con tu huella' : 'Protege el panel con tu huella o tu cara', href: '/portal/security' });

  const stages = [
    { label: 'Por responder', value: data.waiting.length, href: '/portal/leads?estado=new', hot: data.waiting.length > 0 },
    { label: 'Contactadas', value: data.contacted, href: '/portal/leads?estado=contacted' },
    { label: 'Ganadas', value: data.won, href: '/portal/leads?estado=won' },
    { label: 'Vídeos en curso', value: videos === null || videosFailed ? '–' : data.active.length, href: '/portal/videos' },
  ];

  return (
    <Page title="Inicio" subtitle={subtitle}>
      <div className="card-liquid grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
        {stages.map((s, i) => (
          <Link key={s.label} href={s.href} className={cn('pn-row px-4 md:px-6 py-4 md:py-5 border-[var(--portal-line)]', i % 2 === 1 && 'border-l', i > 1 && 'border-t lg:border-t-0', i === 2 && 'lg:border-l')}>
            <span className={cn('block text-3xl font-semibold tabular-nums tracking-tight', s.hot && 'text-[var(--signal)]')}>{s.value}</span>
            <span className="block text-sm text-white/75 mt-1">{s.label}</span>
          </Link>
        ))}
      </div>

      {pending.length > 0 && (
        <Panel title="Pendiente">
          <ul className="-mx-2">
            {pending.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className="pn-row flex items-center gap-3 rounded-xl px-2 min-h-12 text-[15px]">
                  <p.icon className="w-[18px] h-[18px] text-[var(--signal)] shrink-0" aria-hidden="true" />
                  <span className="flex-1 py-2">{p.text}</span>
                  <ChevronRight className="w-4 h-4 text-white/60 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid gap-5 xl:grid-cols-2 items-start">
        <Panel title="Solicitudes por responder" action={{ label: 'Ver todas', href: '/portal/leads' }}>
          {data.waiting.length === 0 ? (
            <EmptyState icon={<Inbox className="w-6 h-6" />} title="Nada por responder" text="Lo que llegue desde el formulario de la web aparecerá aquí." />
          ) : (
            <ul className="-mx-2">
              {data.waiting.slice(0, 6).map((l) => {
                const wa = whatsappUrl(l.phone);
                return (
                  <li key={l.id} className="flex items-center gap-1">
                    <Link href={`/portal/leads?open=${l.id}`} className="pn-row flex-1 min-w-0 rounded-xl px-2 py-2.5">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-[15px] font-medium truncate">{l.name}{l.company && <span className="text-white/70 font-normal"> · {l.company}</span>}</span>
                        <span className="text-[13px] text-white/70 shrink-0">{timeAgo(l.created_at)}</span>
                      </span>
                      <span className="block text-sm text-white/70 truncate mt-0.5">{l.message}</span>
                    </Link>
                    {wa && <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`Escribir a ${l.name} por WhatsApp`} title="WhatsApp" className="pn-icon-btn"><MessageCircle className="w-[18px] h-[18px]" /></a>}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Próximas entregas" action={{ label: 'Ver vídeos', href: '/portal/videos' }}>
          {videos === null ? (
            <Skeleton className="h-40" />
          ) : videosFailed ? (
            <p role="alert" className="text-sm text-red-300">No se pudieron cargar los vídeos. Recarga la página.</p>
          ) : data.active.length === 0 ? (
            <EmptyState icon={<Clapperboard className="w-6 h-6" />} title="Sin vídeos en curso" text="Crea un encargo desde Vídeos y aparecerá aquí con su fecha." />
          ) : (
            <ul className="-mx-2">
              {data.active.slice(0, 6).map((v) => {
                const late = !!v.due_date && v.due_date < today;
                return (
                  <li key={v.id}>
                    <Link href={`/portal/videos?open=${v.id}`} className="pn-row flex items-baseline justify-between gap-3 rounded-xl px-2 py-2.5">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-medium truncate">{v.customer_name || v.customer_email || 'Sin cliente'}</span>
                        <span className="block text-sm text-white/70 truncate mt-0.5">{STATUS_LABEL[v.status]}{v.avatar_name ? ` · ${v.avatar_name}` : ''}</span>
                      </span>
                      <span className={cn('text-sm shrink-0', late ? 'text-red-300 font-medium' : 'text-white/70')}>{v.due_date ? (late ? `Tarde, era el ${dueLabel(v.due_date)}` : dueLabel(v.due_date)) : 'Sin fecha'}</span>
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
