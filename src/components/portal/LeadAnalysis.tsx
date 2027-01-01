'use client';

import { useEffect, useState } from 'react';
import type { Lead } from '@/app/portal/leads/context';
import { answerRows } from '@/lib/analisis/questions';
import { parseWebsite } from '@/lib/analisis/contactFields';
import { callLabel, dayParts, madrid } from '@/lib/analisis/calls';
import { PRIORITY_LABEL, priorityOf } from '@/lib/analisis/scoring';
import { reportRows } from '@/lib/demo/report';
import { cn } from '@/lib/utils';

/** Puntuación vigente: la corregida por el equipo manda sobre la automática. */
export const leadScore = (l: Lead): number | null => l.score_manual ?? l.score ?? null;

const TONE = { alta: 'bg-[#d3ff3c] text-[#0c1208]', media: 'bg-[#d3ff3c]/15 text-[#d3ff3c]', baja: 'bg-white/[0.08] text-white/80' };

export function PriorityTag({ lead }: { lead: Lead }) {
  const score = leadScore(lead);
  if (score === null) return null;
  const p = priorityOf(score, lead.score_detail?.levels);
  return <span className={cn('pn-tag shrink-0', TONE[p])}>{PRIORITY_LABEL[p]}<span className="tabular-nums opacity-80">{score}</span></span>;
}

export function DemoTag({ lead }: { lead: Lead }) {
  return lead.questionnaire?.demo ? <span className="pn-tag shrink-0 border border-[var(--signal)]/50 text-[var(--signal)]">Ha probado la demo</span> : null;
}

/** Hora de llamada pedida en /analisis. Solo mientras está por delante. */
export function CallTag({ lead }: { lead: Lead }) {
  const call = lead.questionnaire?.call;
  if (!call || `${call.date} ${call.time}` < madrid(new Date())) return null;
  const p = dayParts(call.date);
  return <span className="pn-tag shrink-0 border border-[var(--signal)]/50 text-[var(--signal)]">Llamada {p.short} {p.day} {p.month.slice(0, 3)}, {call.time}</span>;
}

const ORIGIN: Record<string, string> = { utm_campaign: 'Campaña', utm_source: 'Fuente', utm_medium: 'Medio', utm_content: 'Anuncio', utm_term: 'Término', referrer: 'Llegó desde' };

function Rows({ rows }: { rows: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="rounded-2xl border border-white/10 divide-y divide-white/10 text-sm">
      {rows.map((r) => (
        <div key={r.label} className="px-4 py-3 sm:grid sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-4">
          <dt className="text-white/70">{r.label}</dt>
          <dd className="mt-0.5 sm:mt-0 break-words">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Lo contestado en /analisis, de dónde vino y su puntuación, dentro de la ficha de la solicitud. */
export default function LeadAnalysis({ lead, canEdit, saving, onSave }: { lead: Lead; canEdit: boolean; saving: boolean; onSave: (updates: Record<string, unknown>) => void }) {
  const [draft, setDraft] = useState('');
  useEffect(() => setDraft(String(leadScore(lead) ?? '')), [lead]);

  const q = lead.questionnaire;
  if (!q) return null;
  const site = lead.website ? parseWebsite(lead.website) : null;
  const value = Number(draft);
  const valid = draft.trim() !== '' && Number.isInteger(value) && value >= 0 && value <= 100;
  const origin = Object.entries(ORIGIN).filter(([k]) => lead.attribution?.[k]).map(([k, label]) => ({ label, value: lead.attribution![k] }));

  return (
    <>
      {q.demo && (
        <section>
          <h3 className="pn-title mb-2">Lo que ha probado en la demo</h3>
          <Rows rows={reportRows(q.demo)} />
          <p className="mt-2 text-[13px] text-white/70">El contacto y la cita de la demo son ficticios. No se guarda lo que escribió al asistente.</p>
        </section>
      )}
      {q.call !== undefined && (
        <section>
          <h3 className="pn-title mb-2">Llamada</h3>
          <Rows rows={[{ label: 'Hora pedida', value: q.call ? <><span className="inline-block first-letter:uppercase">{callLabel(q.call)}</span> (hora peninsular)</> : 'Sin hora: prefiere que le llaméis vosotros' }]} />
          {q.call && <p className="mt-2 text-[13px] text-white/70">Confírmasela: la web le dice que le escribiréis. Si descartas la solicitud, esa hora vuelve a quedar libre.</p>}
        </section>
      )}
      <section>
        <h3 className="pn-title mb-2">Respuestas</h3>
        <Rows rows={[
          ...answerRows(q.answers),
          ...(lead.website ? [{ label: 'Web o Instagram', value: site ? <a href={site.href} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">{site.text}</a> : lead.website }] : []),
          ...(q.comments ? [{ label: 'Comentarios', value: <span className="whitespace-pre-wrap">{q.comments}</span> }] : []),
        ]} />
      </section>

      {q.recommendations?.length > 0 && (
        <section>
          <h3 className="pn-title mb-2">Lo que le recomendamos</h3>
          <ol className="list-decimal pl-5 space-y-1 text-sm text-white/80">{q.recommendations.map((r) => <li key={r.id}>{r.title}</li>)}</ol>
        </section>
      )}

      {leadScore(lead) !== null && (
        <section>
          <div className="flex items-center justify-between gap-3 mb-2"><h3 className="pn-title">Puntuación</h3><PriorityTag lead={lead} /></div>
          <div className="rounded-2xl border border-white/10 p-4">
            {lead.score_detail && (
              <ul className="space-y-3 text-sm">
                {lead.score_detail.parts.map((p) => (
                  <li key={p.label}>
                    <div className="flex justify-between gap-3"><span>{p.label} <span className="text-white/70">· {p.reason}</span></span><span className="tabular-nums shrink-0">{p.points} de {p.max}</span></div>
                    <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[var(--signal)]" style={{ width: `${(p.points / p.max) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[13px] text-white/70">
              Es orientativa y solo la ve tu equipo.
              {lead.score_manual !== null && lead.score_manual !== undefined && ` La automática era ${lead.score}.`}
            </p>
            {canEdit && (
              <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ score_manual: value }); }}>
                <label htmlFor="lead-score" className="text-sm">Corregir</label>
                <input id="lead-score" type="number" min={0} max={100} step={1} inputMode="numeric" value={draft} onChange={(e) => setDraft(e.target.value)} className="pn-field w-24!" />
                <button type="submit" className="pn-btn" disabled={saving || !valid || value === leadScore(lead)}>Guardar</button>
                {lead.score_manual !== null && lead.score_manual !== undefined && <button type="button" className="pn-btn" disabled={saving} onClick={() => onSave({ score_manual: null })}>Volver a la automática</button>}
              </form>
            )}
          </div>
        </section>
      )}

      <section>
        <h3 className="pn-title mb-2">Origen y permisos</h3>
        <Rows rows={[
          { label: 'Formulario', value: q.demo ? 'Demo interactiva (/demo)' : 'Landing de análisis (/analisis)' },
          ...origin,
          { label: 'Comunicaciones', value: lead.consents?.commercial?.granted ? 'Acepta recibir novedades y ofertas' : 'No acepta recibir novedades ni ofertas' },
          { label: 'Recibida', value: new Date(lead.created_at).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' }) },
        ]} />
      </section>
    </>
  );
}
