'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Check,
  Download,
  Inbox,
  KanbanSquare,
  List,
  Mail,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { usePortalRoleContext } from '@/app/portal/context';
import { useLeadsContext } from './context';
import type { Lead } from './context';
import { cn } from '@/lib/utils';
import LeadDetailModal from '@/components/portal/LeadDetailModal';
import { CallTag, DemoTag, PriorityTag } from '@/components/portal/LeadAnalysis';
import LeadPdfButton from '@/components/portal/LeadPdfButton';
import { statusMeta, timeAgo, whatsappUrl } from '@/components/portal/leadMeta';
import { EmptyState, Page, Skeleton } from '@/components/portal/ui';
import { exportLeadsCsv } from '@/lib/leadsCsv';
import { callKey, callLabel, madrid } from '@/lib/analisis/calls';

type StatusFilter = 'all' | Lead['status'];
const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'new', label: 'Nuevas' },
  { value: 'contacted', label: 'Contactadas' },
  { value: 'won', label: 'Ganadas' },
  { value: 'lost', label: 'Descartadas' },
];

const BOARD: { status: Lead['status']; title: string; next: Lead['status'] | null; nextLabel: string }[] = [
  { status: 'new', title: 'Nuevas', next: 'contacted', nextLabel: 'Contactada' },
  { status: 'contacted', title: 'Contactadas', next: 'won', nextLabel: 'Ganada' },
  { status: 'won', title: 'Ganadas', next: null, nextLabel: '' },
  { status: 'lost', title: 'Descartadas', next: null, nextLabel: '' },
];

export default function LeadsPage() {
  const { session } = useAuth();
  const { leads, loading, refetch } = useLeadsContext();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<StatusFilter>(() => STATUS_FILTERS.find((f) => f.value === searchParams?.get('estado'))?.value ?? 'all');
  const [mode, setMode] = useState<'list' | 'board'>('list');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { teamRole } = usePortalRoleContext();
  const canEdit = teamRole !== 'member';

  // La vista (lista o tablero) se recuerda en este navegador
  useEffect(() => {
    try {
      if (localStorage.getItem('leads-mode') === 'board') setMode('board');
    } catch { /* sin almacenamiento */ }
  }, []);
  const changeMode = (m: 'list' | 'board') => {
    setMode(m);
    try { localStorage.setItem('leads-mode', m); } catch { /* ignore */ }
  };

  // /portal/leads?open=<id> — deep link from the dashboard
  const openParam = searchParams?.get('open');
  useEffect(() => {
    if (openParam) setSelectedId(openParam);
  }, [openParam]);

  const closeModal = () => {
    setSelectedId(null);
    if (openParam) router.replace('/portal/leads');
  };

  const move = async (lead: Lead, next: Lead['status']) => {
    if (!session?.access_token) return;
    setBusyId(lead.id);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) setError('No se pudo cambiar el estado. Inténtalo de nuevo.');
      else await refetch();
    } catch {
      setError('Sin conexión. Inténtalo de nuevo.');
    } finally {
      setBusyId(null);
    }
  };

  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) => {
      if (!q) return true;
      return [l.name, l.email, l.company, l.phone, l.message].some((v) => v?.toLowerCase().includes(q));
    });
  }, [leads, query]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: scoped.length, new: 0, contacted: 0, won: 0, lost: 0 };
    for (const l of scoped) c[l.status] = (c[l.status] || 0) + 1;
    return c;
  }, [scoped]);

  const sorted = (rows: Lead[]) =>
    rows.slice().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const filtered = sorted(status === 'all' ? scoped : scoped.filter((l) => l.status === status));
  const selected = selectedId ? leads.find((l) => l.id === selectedId) || null : null;

  // Llamadas pedidas desde /analisis que aún no han pasado
  const now = madrid(new Date());
  const calls = leads
    .flatMap((lead) => { const call = lead.questionnaire?.call; return call && lead.status !== 'lost' && callKey(call) >= now ? [{ lead, call }] : []; })
    .sort((a, b) => callKey(a.call).localeCompare(callKey(b.call)));

  const actions = (
    <>
      <div className="hidden sm:flex gap-1" role="group" aria-label="Vista">
        {([['list', List, 'Lista'], ['board', KanbanSquare, 'Tablero']] as const).map(([m, Icon, label]) => (
          <button
            key={m}
            onClick={() => changeMode(m)}
            aria-pressed={mode === m}
            className="pn-chip"
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>
      {leads.length > 0 && (
        <button
          onClick={() => exportLeadsCsv(leads)}
          className="pn-btn"
          aria-label="Exportar CSV"
        >
          <Download className="w-4 h-4" />
          <span className="hidden md:inline">Exportar</span>
        </button>
      )}
    </>
  );

  if (loading) {
    return (
      <Page title="Solicitudes">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </Page>
    );
  }

  if (leads.length === 0) {
    return (
      <Page title="Solicitudes">
        <EmptyState
          icon={<Inbox className="w-6 h-6" />}
          title="Sin solicitudes todavía"
          text="Cuando alguien escriba desde el formulario de tu web, aparecerá aquí."
        />
      </Page>
    );
  }

  const Card = ({ lead, compact }: { lead: Lead; compact?: boolean }) => {
    const meta = statusMeta(lead.status);
    const wa = whatsappUrl(lead.phone);
    const step = BOARD.find((b) => b.status === lead.status);
    return (
      <div className={cn('card-liquid rounded-2xl overflow-hidden', compact && 'rounded-2xl')}>
        <div className="flex flex-col sm:flex-row sm:items-center">
          <button onClick={() => setSelectedId(lead.id)} className="flex-1 min-w-0 text-left px-4 py-3.5 hover:bg-white/[0.03] transition-colors cursor-pointer">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[15px] font-semibold truncate">{lead.name}</span>
                  {!compact && (
                    <span className={cn('pn-tag shrink-0', meta.badgeClass)}>
                      <span className={cn('w-1.5 h-1.5 rounded-full', meta.dotColor)} />
                      {meta.label}
                    </span>
                  )}
                  <PriorityTag lead={lead} />
                  <CallTag lead={lead} />
                  <DemoTag lead={lead} />
                </div>
                <div className="flex items-center gap-x-3 gap-y-0.5 text-sm text-white/70 mt-1 flex-wrap">
                  {lead.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3 shrink-0" />{lead.phone}</span>}
                  {!compact && lead.email && <span className="flex items-center gap-1 truncate max-w-[220px]"><Mail className="w-3 h-3 shrink-0" />{lead.email}</span>}
                  {!compact && lead.company && <span className="flex items-center gap-1 truncate"><Building2 className="w-3 h-3 shrink-0" />{lead.company}</span>}
                </div>
              </div>
              <span className="text-[13px] text-white/70 shrink-0 pt-0.5">{timeAgo(lead.created_at)}</span>
            </div>

            {!compact && lead.message && <p className="text-sm text-white/70 line-clamp-1 mt-2">{lead.questionnaire ? lead.message.split('\n').slice(1).join(' · ') : lead.message}</p>}
          </button>

          {!compact && (
            <div className="flex items-center gap-0.5 px-2 pb-2 sm:py-2 sm:pl-0 shrink-0">
              {lead.phone && (
                <a href={`tel:${lead.phone}`} aria-label={`Llamar a ${lead.name}`} className="pn-icon-btn">
                  <Phone className="w-4 h-4" />
                </a>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp a ${lead.name}`} className="pn-icon-btn">
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
              {lead.email && (
                <a href={`mailto:${lead.email}`} aria-label={`Email a ${lead.name}`} className="pn-icon-btn">
                  <Mail className="w-4 h-4" />
                </a>
              )}
              <LeadPdfButton lead={lead} compact />
              {canEdit && lead.status === 'new' && (
                <button
                  onClick={() => move(lead, 'contacted')}
                  disabled={busyId === lead.id}
                  aria-label="Marcar como contactada"
                  title="Marcar como contactada"
                  className="pn-icon-btn"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
        {canEdit && compact && step?.next && (
          <button
            onClick={() => move(lead, step.next!)}
            disabled={busyId === lead.id}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[var(--signal)] border-t border-white/10 hover:bg-[var(--signal)]/10 disabled:opacity-40 cursor-pointer"
          >
            Pasar a {step.nextLabel} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <Page title="Solicitudes" subtitle="Lo que llega desde los formularios de la web" actions={actions}>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

      {calls.length > 0 && (
        <section aria-labelledby="proximas" className="card-liquid rounded-2xl p-4">
          <h2 id="proximas" className="pn-title">Próximas llamadas</h2>
          <ul className="mt-2 divide-y divide-white/10">
            {calls.slice(0, 6).map(({ lead, call }) => (
              <li key={lead.id}>
                <button onClick={() => setSelectedId(lead.id)} className="w-full min-h-11 py-2.5 flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-left text-sm cursor-pointer hover:text-[var(--signal)]">
                  <span className="font-semibold tabular-nums first-letter:uppercase sm:w-56">{callLabel(call)}</span>
                  <span className="text-white/70">{lead.name}{lead.company ? `, ${lead.company}` : ''}</span>
                </button>
              </li>
            ))}
          </ul>
          {calls.length > 6 && <p className="text-[13px] text-white/70 mt-1">Y {calls.length - 6} más.</p>}
        </section>
      )}

      {/* Barra de filtros */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 pb-1">
          {mode === 'list' ? (
            STATUS_FILTERS.map((f) => (
              <button key={f.value} onClick={() => setStatus(f.value)} aria-pressed={status === f.value} className="pn-chip">
                {f.label}
                <span className={'tabular-nums opacity-75'}>{counts[f.value] ?? 0}</span>
              </button>
            ))
          ) : (
            <span className="text-xs text-white/70">Pasa cada solicitud de columna con su botón.</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="sm:hidden flex gap-1" role="group" aria-label="Vista">
            {([['list', List], ['board', KanbanSquare]] as const).map(([m, Icon]) => (
              <button key={m} onClick={() => changeMode(m)} aria-pressed={mode === m} aria-label={m === 'list' ? 'Lista' : 'Tablero'} className="pn-chip">
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          <div className="relative flex-1 lg:flex-none">
            <Search className="w-4 h-4 text-white/70 absolute left-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nombre, email, teléfono…"
              aria-label="Buscar solicitudes"
              className="pn-field lg:w-72! pl-10!"
            />
          </div>
        </div>
      </div>

      {mode === 'list' ? (
        filtered.length === 0 ? (
          <EmptyState icon={<Search className="w-6 h-6" />} title="Nada coincide" text="Prueba con otros filtros o borra la búsqueda." />
        ) : (
          <ul className="space-y-3">
            {filtered.map((lead, i) => (
              <li key={lead.id} className="pn-in" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                <Card lead={lead} />
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 md:overflow-visible">
          {BOARD.map((col) => {
            const rows = sorted(scoped.filter((l) => l.status === col.status));
            return (
              <section key={col.status} className="snap-start shrink-0 w-[82%] sm:w-[48%] md:w-auto min-w-0 flex flex-col gap-2.5">
                <h2 className="pn-title flex items-center justify-between px-1">
                  <span className="flex items-center gap-2"><span className={cn('w-1.5 h-1.5 rounded-full', statusMeta(col.status).dotColor)} />{col.title}</span>
                  <span className="tabular-nums text-white/70">{rows.length}</span>
                </h2>
                {rows.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/12 py-8 text-center text-xs text-white/70">Vacío</div>
                ) : (
                  rows.map((lead) => <Card key={lead.id} lead={lead} compact />)
                )}
              </section>
            );
          })}
        </div>
      )}

      <LeadDetailModal lead={selected} onClose={closeModal} accessToken={session?.access_token} onChange={refetch} canEdit={canEdit} />
    </Page>
  );
}
