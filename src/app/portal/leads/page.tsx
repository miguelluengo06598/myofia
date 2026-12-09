'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  BellRing,
  Building2,
  Check,
  CircleSlash,
  Download,
  Inbox,
  KanbanSquare,
  List,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { useLeadsContext } from './context';
import type { Lead } from './context';
import { cn } from '@/lib/utils';
import LeadDetailModal from '@/components/portal/LeadDetailModal';
import { statusMeta, timeAgo, whatsappUrl } from '@/components/portal/leadMeta';
import { EmptyState, Page, Skeleton } from '@/components/portal/ui';
import { exportLeadsCsv } from '@/lib/leadsCsv';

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
  const [status, setStatus] = useState<StatusFilter>('all');
  const [mode, setMode] = useState<'list' | 'board'>('list');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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
    try {
      await fetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ status: next }),
      });
      await refetch();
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

  const actions = (
    <>
      <div className="hidden sm:flex rounded-full border border-white/12 p-0.5 bg-white/[0.03]" role="group" aria-label="Vista">
        {([['list', List, 'Lista'], ['board', KanbanSquare, 'Tablero']] as const).map(([m, Icon, label]) => (
          <button
            key={m}
            onClick={() => changeMode(m)}
            aria-pressed={mode === m}
            className={cn('flex items-center gap-1.5 px-3 h-8 rounded-full text-xs font-medium cursor-pointer transition-colors', mode === m ? 'bg-[var(--signal)] text-black font-semibold' : 'text-white/55 hover:text-white')}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>
      {leads.length > 0 && (
        <button
          onClick={() => exportLeadsCsv(leads)}
          className="flex items-center gap-1.5 px-3 h-9 border border-white/15 hover:border-[var(--portal-line-strong)] text-white/70 hover:text-white rounded-full text-xs font-medium transition-colors cursor-pointer"
          aria-label="Exportar CSV"
        >
          <Download className="w-4 h-4" />
          <span className="hidden md:inline">Exportar CSV</span>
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
      <div className={cn('card-liquid rounded-3xl overflow-hidden', compact && 'rounded-2xl')}>
        <div className="flex items-stretch">
          <button onClick={() => setSelectedId(lead.id)} className="flex-1 min-w-0 text-left px-4 py-3.5 hover:bg-white/[0.03] transition-colors cursor-pointer">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold truncate">{lead.name}</span>
                  {!compact && (
                    <span className={cn('px-2 py-0.5 text-[11px] rounded-full inline-flex items-center gap-1.5 shrink-0', meta.badgeClass)}>
                      <span className={cn('w-1.5 h-1.5 rounded-full', meta.dotColor)} />
                      {meta.label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-x-3 gap-y-0.5 text-xs text-white/50 mt-1 flex-wrap">
                  {lead.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3 shrink-0" />{lead.phone}</span>}
                  {!compact && lead.email && <span className="flex items-center gap-1 truncate max-w-[220px]"><Mail className="w-3 h-3 shrink-0" />{lead.email}</span>}
                  {!compact && lead.company && <span className="flex items-center gap-1 truncate"><Building2 className="w-3 h-3 shrink-0" />{lead.company}</span>}
                </div>
              </div>
              <span className="text-[11px] text-white/40 shrink-0 pt-0.5">{timeAgo(lead.created_at)}</span>
            </div>

            {!compact && lead.message && <p className="text-sm text-white/50 line-clamp-1 mt-2">{lead.message}</p>}
          </button>

          {!compact && (lead.phone || lead.email || (step?.next)) && (
            <div className="flex flex-col border-l border-white/10 divide-y divide-white/10 shrink-0 w-12">
              {lead.phone && (
                <a href={`tel:${lead.phone}`} aria-label={`Llamar a ${lead.name}`} className="flex-1 min-h-10 flex items-center justify-center hover:bg-white/[0.06] text-white/70">
                  <Phone className="w-4 h-4" />
                </a>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp a ${lead.name}`} className="flex-1 min-h-10 flex items-center justify-center hover:bg-white/[0.06] text-green-400">
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
              {lead.email && (
                <a href={`mailto:${lead.email}`} aria-label={`Email a ${lead.name}`} className="flex-1 min-h-10 flex items-center justify-center hover:bg-white/[0.06] text-white/70">
                  <Mail className="w-4 h-4" />
                </a>
              )}
              {lead.status === 'new' && (
                <button
                  onClick={() => move(lead, 'contacted')}
                  disabled={busyId === lead.id}
                  aria-label="Marcar como contactada"
                  title="Marcar como contactada"
                  className="flex-1 min-h-10 flex items-center justify-center hover:bg-[var(--signal)]/15 text-[var(--signal)] disabled:opacity-40 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
        {compact && step?.next && (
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
    <Page title="Solicitudes" subtitle={`${leads.length} en total`} actions={actions}>
      {/* Resumen: cada tarjeta filtra la lista */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {([
          { v: 'new', label: 'Por contactar', icon: BellRing, tone: 'text-yellow-400' },
          { v: 'contacted', label: 'Contactadas', icon: UserCheck, tone: 'text-blue-400' },
          { v: 'won', label: 'Ganadas', icon: Trophy, tone: 'text-green-400' },
          { v: 'lost', label: 'Descartadas', icon: CircleSlash, tone: 'text-white/40' },
        ] as const).map((k, i) => (
          <button
            key={k.v}
            onClick={() => { setStatus(status === k.v ? 'all' : k.v); changeMode('list'); }}
            aria-pressed={status === k.v}
            className={cn('card-liquid rounded-3xl p-4 text-left cursor-pointer pn-in', status === k.v && 'shadow-[0_0_0_2px_var(--signal),0_0_30px_-8px_var(--signal)]')}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="pn-title mb-1.5 flex items-center gap-1.5"><k.icon className={cn('w-3.5 h-3.5', k.tone)} /> {k.label}</div>
            <div className="text-2xl md:text-3xl font-semibold tabular-nums">{leads.filter((l) => l.status === k.v).length}</div>
          </button>
        ))}
      </div>

      {/* Barra de filtros */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 pb-1">
          {mode === 'list' ? (
            STATUS_FILTERS.map((f) => (
              <button key={f.value} onClick={() => setStatus(f.value)} aria-pressed={status === f.value} className="pn-chip">
                {f.label}
                <span className={cn('tabular-nums', status === f.value ? 'text-black/60' : 'text-white/35')}>{counts[f.value] ?? 0}</span>
              </button>
            ))
          ) : (
            <span className="text-xs text-white/45">Mueve cada solicitud con «Pasar a…».</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="sm:hidden flex rounded-full border border-white/12 p-0.5 bg-white/[0.03]" role="group" aria-label="Vista">
            {([['list', List], ['board', KanbanSquare]] as const).map(([m, Icon]) => (
              <button key={m} onClick={() => changeMode(m)} aria-pressed={mode === m} aria-label={m === 'list' ? 'Lista' : 'Tablero'} className={cn('w-9 h-8 flex items-center justify-center rounded-full cursor-pointer', mode === m ? 'bg-[var(--signal)] text-black' : 'text-white/55')}>
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          <div className="relative flex-1 lg:flex-none">
            <Search className="w-4 h-4 text-white/35 absolute left-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nombre, email, teléfono…"
              aria-label="Buscar solicitudes"
              className="w-full lg:w-72 pl-10 pr-3 py-2.5 border border-[var(--portal-line-strong)] rounded-full text-sm outline-none placeholder:text-white/30"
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
                  <span className="tabular-nums text-white/60">{rows.length}</span>
                </h2>
                {rows.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/12 py-8 text-center text-xs text-white/35">Vacío</div>
                ) : (
                  rows.map((lead) => <Card key={lead.id} lead={lead} compact />)
                )}
              </section>
            );
          })}
        </div>
      )}

      <LeadDetailModal lead={selected} onClose={closeModal} accessToken={session?.access_token} onChange={refetch} />
    </Page>
  );
}
