'use client';

import { useEffect, useState } from 'react';
import { Building2, Loader2, Mail, MessageCircle, Phone, Trash2, X } from 'lucide-react';
import { whatsappDigits } from '@/lib/contact';
import type { Lead } from '@/app/portal/leads/context';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { statusMeta, statusOptions, timeAgo } from '@/components/portal/leadMeta';
import LeadAnalysis, { DemoTag, PriorityTag } from '@/components/portal/LeadAnalysis';
import LeadPdfButton from '@/components/portal/LeadPdfButton';
import { cn } from '@/lib/utils';

interface LeadDetailModalProps {
  lead: Lead | null;
  onClose: () => void;
  accessToken: string | undefined;
  onChange: () => void;
  /** Los miembros de solo lectura no ven los botones de cambiar o borrar */
  canEdit: boolean;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';

export default function LeadDetailModal({ lead, onClose, accessToken, onChange, canEdit }: LeadDetailModalProps) {
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEscapeKey(!!lead, onClose);

  useEffect(() => {
    setNotes(lead?.notes || '');
    setConfirmDelete(false);
    setError(null);
  }, [lead?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!lead) return null;

  const meta = statusMeta(lead.status);
  const phoneDigits = whatsappDigits(lead.phone);

  const updateLead = async (updates: Record<string, unknown>) => {
    if (!accessToken) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify(updates),
      });
      if (res.ok) onChange();
      else setError('No se pudo guardar el cambio');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!accessToken) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } });
      if (res.ok) {
        onChange();
        onClose();
      } else setError('No se pudo eliminar');
    } finally {
      setDeleting(false);
    }
  };

  const contact = [
    lead.phone ? { href: `tel:${lead.phone.replace(/[^\d+]/g, '')}`, label: 'Llamar', icon: Phone, external: false, tone: '' } : null,
    phoneDigits.length >= 8 ? { href: `https://wa.me/${phoneDigits}`, label: 'WhatsApp', icon: MessageCircle, external: true, tone: 'text-green-400' } : null,
    lead.email ? { href: `mailto:${lead.email}`, label: 'Email', icon: Mail, external: false, tone: '' } : null,
  ].filter(Boolean) as { href: string; label: string; icon: typeof Phone; external: boolean; tone: string }[];

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-end sm:items-stretch sm:justify-end" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lead-detail-title"
        className="card-liquid pn-drawer w-full sm:max-w-xl h-[94dvh] sm:h-auto flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center font-kinetic text-lg text-[var(--signal)] bg-[var(--signal)]/10 border border-[var(--portal-line-strong)]">
              {initials(lead.name)}
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="lead-detail-title" className="text-lg font-semibold leading-tight truncate">{lead.name}</h2>
              {lead.company && <p className="text-xs text-white/70 flex items-center gap-1 mt-0.5 truncate"><Building2 className="w-3 h-3 shrink-0" />{lead.company}</p>}
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className={cn('px-2.5 py-0.5 text-xs rounded-full inline-flex items-center gap-1.5', meta.badgeClass)}>
                  <span className={cn('w-1.5 h-1.5 rounded-full', meta.dotColor)} />
                  {meta.label}
                </span>
                <PriorityTag lead={lead} />
                <DemoTag lead={lead} />
                <span className="text-xs text-white/70">{timeAgo(lead.created_at)}</span>
              </div>
            </div>
            <button onClick={onClose} className="text-white/70 hover:text-white cursor-pointer" aria-label="Cerrar">
              <X className="w-5 h-5" />
            </button>
          </div>

          {contact.length > 0 && (
            <div className={cn('grid gap-2 mt-4', contact.length === 3 ? 'grid-cols-3' : contact.length === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
              {contact.map((c) => (
                <a key={c.label} href={c.href} {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="pn-btn px-2!">
                  <c.icon className={cn('w-4 h-4', c.tone)} /> {c.label}
                </a>
              ))}
            </div>
          )}
          <div className="mt-2"><LeadPdfButton lead={{ ...lead, notes }} /></div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            {lead.email && <div className="rounded-xl border border-white/10 p-3 min-w-0"><dt className="text-[13px] text-white/70">Email</dt><dd className="truncate">{lead.email}</dd></div>}
            {lead.phone && <div className="rounded-xl border border-white/10 p-3"><dt className="text-[13px] text-white/70">Teléfono</dt><dd>{lead.phone}</dd></div>}
          </dl>

          {lead.questionnaire ? (
            <LeadAnalysis lead={lead} canEdit={canEdit} saving={saving} onSave={updateLead} />
          ) : (
            <section>
              <div className="pn-title mb-2">Mensaje</div>
              <p className="text-sm text-white/80 whitespace-pre-wrap rounded-2xl border border-white/10 bg-white/[0.03] p-4">{lead.message}</p>
            </section>
          )}

          <section>
            <div className="pn-title mb-2">Estado</div>
            <div className="flex flex-wrap gap-1.5">
              {statusOptions().map((opt) => (
                <button key={opt.value} onClick={() => updateLead({ status: opt.value })} disabled={!canEdit || saving} aria-pressed={lead.status === opt.value} className="pn-chip">
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          <section>
            <label htmlFor="lead-notes" className="pn-title mb-2 block">Notas internas</label>
            <textarea
              id="lead-notes"
              readOnly={!canEdit}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => notes !== (lead.notes || '') && updateLead({ notes })}
              rows={4}
              placeholder="Solo las ves tú y tu equipo"
              className="w-full pn-field resize-y"
            />
            {saving && <span className="text-[13px] text-white/70 inline-flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Guardando…</span>}
          </section>

          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

          {canEdit && <div className="flex justify-end pt-1">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-white/70">¿Eliminar esta solicitud?</span>
                <button onClick={() => setConfirmDelete(false)} className="px-3 h-8 rounded-full text-xs text-white/70 hover:text-white cursor-pointer">No</button>
                <button onClick={handleDelete} disabled={deleting} className="px-3 h-8 rounded-full text-xs bg-red-500/15 text-red-400 border border-red-500/30 cursor-pointer disabled:opacity-50">
                  {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Sí, eliminar'}
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1 text-xs text-white/70 hover:text-red-400 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" /> Eliminar
              </button>
            )}
          </div>}
        </div>
      </div>
    </div>
  );
}
