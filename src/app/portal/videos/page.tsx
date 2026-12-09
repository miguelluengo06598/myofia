'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Clapperboard,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { EmptyState, Page, Panel, Skeleton } from '@/components/portal/ui';
import { timeAgo } from '@/components/portal/leadMeta';
import { STATUS_LABEL, type VideoStatus } from '@/lib/videos';
import { cn } from '@/lib/utils';
import { AvatarModal, NewAvatarButton, NewVideoModal, RequestDrawer, Thumb } from './parts';
import type { Avatar, VideoRequest } from './types';

type Filter = 'todo' | 'waiting' | 'production' | 'delivered' | 'all';

const FILTERS: { value: Filter; label: string; match: (s: VideoStatus) => boolean }[] = [
  { value: 'todo', label: 'Por hacer', match: (s) => s === 'requested' || s === 'scripting' },
  { value: 'waiting', label: 'En revisión', match: (s) => s === 'script_review' },
  { value: 'production', label: 'En producción', match: (s) => s === 'production' },
  { value: 'delivered', label: 'Entregados', match: (s) => s === 'delivered' },
  { value: 'all', label: 'Todos', match: () => true },
];

const TONE: Record<VideoStatus, string> = {
  requested: 'bg-yellow-400/10 text-yellow-400 border-yellow-400/30',
  scripting: 'bg-yellow-400/10 text-yellow-400 border-yellow-400/30',
  script_review: 'bg-blue-400/10 text-blue-400 border-blue-400/30',
  production: 'bg-[var(--signal)]/10 text-[var(--signal)] border-[var(--portal-line-strong)]',
  delivered: 'bg-green-400/10 text-green-400 border-green-400/30',
  cancelled: 'bg-white/5 text-white/45 border-white/15',
};

export default function VideosPage() {
  const { session } = useAuth();
  const token = session?.access_token;
  const [tab, setTab] = useState<'videos' | 'avatares'>('videos');
  const [loading, setLoading] = useState(true);
  const [setup, setSetup] = useState(false);
  const [requests, setRequests] = useState<VideoRequest[]>([]);
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [filter, setFilter] = useState<Filter>('todo');
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingAvatar, setEditingAvatar] = useState<Partial<Avatar> | null>(null);

  const headers = useMemo(() => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }), [token]);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [r, a] = await Promise.all([fetch('/api/videos', { headers }), fetch('/api/avatars', { headers })]);
      const rd = await r.json();
      const ad = await a.json();
      if (rd.setup || ad.setup) setSetup(true);
      else if (!r.ok || !a.ok) setError(rd.error || ad.error || 'No se pudo cargar');
      else {
        setSetup(false);
        setRequests(rd.requests || []);
        setAvatars(ad.avatars || []);
        setError(null);
      }
    } catch {
      setError('No se pudo cargar');
    } finally {
      setLoading(false);
    }
  }, [token, headers]);

  useEffect(() => { load(); }, [load]);

  const pending = requests.filter((r) => r.status === 'requested' || r.status === 'scripting').length;
  const shown = requests.filter((r) => FILTERS.find((f) => f.value === filter)!.match(r.status));
  const open = requests.find((r) => r.id === openId) || null;

  if (loading) {
    return (
      <Page title="Vídeos">
        <Skeleton className="h-12" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </Page>
    );
  }

  if (setup) {
    return (
      <Page title="Vídeos" subtitle="Seguimiento de vídeos y catálogo de avatares" width="max-w-3xl">
        <Panel title="Faltan las tablas de vídeos">
          <p className="text-sm text-white/65 mb-4">Ejecuta <b>migrations/myofia-schema.sql</b> en Supabase → SQL Editor y vuelve aquí.</p>
          <button onClick={load} className="px-4 py-2.5 rounded-full border border-white/15 text-sm hover:border-[var(--portal-line-strong)] cursor-pointer">Ya lo he ejecutado</button>
        </Panel>
      </Page>
    );
  }

  return (
    <Page
      title="Vídeos"
      subtitle="Seguimiento de vídeos y catálogo de avatares"
      width="max-w-[1200px]"
      actions={
        tab === 'avatares' ? <NewAvatarButton onClick={() => setEditingAvatar({})} /> : (
          <button onClick={() => setCreating(true)} className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full portal-cta text-xs cursor-pointer">
            <Plus className="w-4 h-4" /> Nuevo vídeo
          </button>
        )
      }
    >
      {error && <p role="alert" className="text-sm text-red-400 card-liquid rounded-2xl p-3">{error}</p>}

      <div className="flex items-center gap-2" role="tablist">
        <button role="tab" aria-selected={tab === 'videos'} onClick={() => setTab('videos')} className="pn-chip"><Clapperboard className="w-3.5 h-3.5" /> Vídeos {pending > 0 && <span className="tabular-nums">{pending}</span>}</button>
        <button role="tab" aria-selected={tab === 'avatares'} onClick={() => setTab('avatares')} className="pn-chip"><UserRound className="w-3.5 h-3.5" /> Avatares <span className="tabular-nums opacity-70">{avatars.length}</span></button>
      </div>

      {tab === 'videos' ? (
        <>
          <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 pb-1">
            {FILTERS.map((f) => {
              const n = requests.filter((r) => f.value === 'all' ? true : f.match(r.status)).length;
              return (
                <button key={f.value} onClick={() => setFilter(f.value)} aria-pressed={filter === f.value} className="pn-chip">
                  {f.label} <span className={cn('tabular-nums', filter === f.value ? 'text-black/60' : 'text-white/35')}>{n}</span>
                </button>
              );
            })}
          </div>

          {shown.length === 0 ? (
            <EmptyState icon={<Clapperboard className="w-6 h-6" />} title={filter === 'todo' ? 'Nada por hacer' : 'Sin vídeos aquí'} text="Crea un vídeo con «Nuevo vídeo»: cliente, avatar y lo que debe contar." />
          ) : (
            <ul className="space-y-3">
              {shown.map((r, i) => (
                <li key={r.id} className="pn-in" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                  <button onClick={() => setOpenId(r.id)} className="card-liquid rounded-3xl w-full text-left p-4 flex items-center gap-4 cursor-pointer">
                    <Thumb src={r.avatar_image_url} name={r.avatar_name} className="w-14 h-[72px]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold truncate">{r.customer_name || r.customer_email || 'Sin cliente'}</span>
                        <span className={cn('px-2.5 py-0.5 text-[11px] rounded-full border', TONE[r.status])}>{STATUS_LABEL[r.status]}</span>
                      </div>
                      <div className="text-xs text-white/50 mt-0.5 flex items-center gap-1.5 flex-wrap">{[r.avatar_name || 'Sin avatar', `≈ ${r.est_seconds} s`, r.tone].filter(Boolean).join(' · ')}{r.due_date && <span className="inline-flex items-center gap-1 text-white/60"><CalendarClock className="w-3 h-3" />{new Date(`${r.due_date}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span>}</div>
                      <p className="text-sm text-white/60 line-clamp-2 mt-1.5">{r.script_notes}</p>
                    </div>
                    <span className="text-[11px] text-white/40 shrink-0 self-start">{timeAgo(r.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : avatars.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<UserRound className="w-6 h-6" />}
            title="Tu catálogo está vacío"
            text="Añade tus avatares: nombre, estilo y el enlace de su imagen."
            action={<NewAvatarButton onClick={() => setEditingAvatar({})} />}
          />
        </Panel>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {avatars.map((a) => (
            <li key={a.id} className={cn('card-liquid rounded-3xl overflow-hidden pn-in', !a.active && 'opacity-55')}>
              <div className="relative">
                <Thumb src={a.image_url} name={a.name} className="w-full aspect-[3/4] rounded-none" />
                {!a.active && <span className="absolute top-2 left-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/70 text-white/80">Oculto</span>}
              </div>
              <div className="p-3">
                <div className="text-sm font-semibold truncate">{a.name}</div>
                <div className="text-xs text-white/50 truncate">{[a.style, a.gender].filter(Boolean).join(' · ') || 'Sin estilo'}</div>
                <div className="flex items-center gap-1 mt-2">
                  <button onClick={() => toggleAvatar(a)} aria-label={a.active ? `Ocultar ${a.name}` : `Mostrar ${a.name}`} title={a.active ? 'Archivar' : 'Volver a usar'} className="w-8 h-8 rounded-lg hover:bg-white/[0.06] flex items-center justify-center text-white/60 cursor-pointer">
                    {a.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => setEditingAvatar(a)} aria-label={`Editar ${a.name}`} className="w-8 h-8 rounded-lg hover:bg-white/[0.06] flex items-center justify-center text-white/60 cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => removeAvatar(a)} aria-label={`Eliminar ${a.name}`} className="ml-auto w-8 h-8 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-white/40 hover:text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <RequestDrawer
          key={open.id}
          request={open}
          headers={headers}
          onClose={() => setOpenId(null)}
          onChanged={load}
        />
      )}
      {creating && <NewVideoModal avatars={avatars.filter((a) => a.active)} headers={headers} onClose={() => setCreating(false)} onCreated={async (id) => { setCreating(false); await load(); setOpenId(id); }} />}
      {editingAvatar && <AvatarModal avatar={editingAvatar} headers={headers} onClose={() => setEditingAvatar(null)} onSaved={() => { setEditingAvatar(null); load(); }} />}
    </Page>
  );

  // — acciones del catálogo —
  async function toggleAvatar(a: Avatar) {
    setAvatars((all) => all.map((x) => (x.id === a.id ? { ...x, active: !a.active } : x)));
    const res = await fetch(`/api/avatars/${a.id}`, { method: 'PATCH', headers, body: JSON.stringify({ active: !a.active }) });
    if (!res.ok) await load();
  }
  async function removeAvatar(a: Avatar) {
    if (!confirm(`¿Eliminar a ${a.name} del catálogo? Los vídeos ya creados no cambian.`)) return;
    await fetch(`/api/avatars/${a.id}`, { method: 'DELETE', headers });
    await load();
  }
}
